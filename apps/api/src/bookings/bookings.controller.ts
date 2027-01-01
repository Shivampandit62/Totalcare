import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { IsNumber, IsOptional, IsString, Length } from 'class-validator';
import { Type } from 'class-transformer';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { CurrentUser } from '../auth/current-user.decorator';
import type { Prisma } from '../generated/prisma/client';

class CreateBookingDto {
  @IsString()
  serviceId!: string;

  @IsString()
  slotStart!: string;

  @IsString()
  slotEnd!: string;

  @IsString()
  @Length(5, 400)
  address!: string;

  @IsOptional()
  @IsString()
  @Length(0, 2000)
  notes?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  quantity?: number;

  @IsOptional()
  @IsString()
  providerProfileId?: string;
}

class UpdateStatusDto {
  @IsString()
  status!: string;

  @IsOptional()
  @IsString()
  note?: string;
}

const STATUS_TRANSITIONS: Record<string, string[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
  COMPLETED: ['REFUNDED'],
};

function canSeeAll(roles: string[]) {
  return roles.includes('SUPER_ADMIN') || roles.includes('ORG_ADMIN') || roles.includes('STAFF');
}

@Controller('bookings')
export class BookingsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
  ) {}

  @Post()
  async create(@Body() dto: CreateBookingDto, @CurrentUser('id') userId: string) {
    const service = await this.prisma.service.findUnique({ where: { id: dto.serviceId } });
    if (!service || !service.isActive) throw new NotFoundException('Service not found');

    const slotStart = new Date(dto.slotStart);
    const slotEnd = new Date(dto.slotEnd);
    if (Number.isNaN(slotStart.getTime()) || Number.isNaN(slotEnd.getTime())) {
      throw new BadRequestException('Invalid slot dates');
    }
    if (slotEnd <= slotStart) throw new BadRequestException('slotEnd must be after slotStart');
    if (slotStart < new Date()) throw new BadRequestException('Cannot book in the past');

    const quantity = Math.max(1, Number(dto.quantity || 1));

    const overlap = await this.prisma.booking.findFirst({
      where: {
        serviceId: dto.serviceId,
        status: { notIn: ['CANCELLED', 'REFUNDED'] },
        slotStart: { lt: slotEnd },
        slotEnd: { gt: slotStart },
      },
    });
    if (overlap) throw new BadRequestException('Time slot already booked');

    const quotedTotal = Number(service.basePrice) * quantity;

    const booking = await this.prisma.$transaction(async (tx) => {
      const created = await tx.booking.create({
        data: {
          serviceId: dto.serviceId,
          customerId: userId,
          ...(dto.providerProfileId ? { providerProfileId: dto.providerProfileId } : {}),
          slotStart,
          slotEnd,
          address: dto.address,
          notes: dto.notes,
          quantity,
          quotedTotal,
          status: 'PENDING',
        },
        include: {
          service: {
            include: {
              providerProfile: {
                select: {
                  userId: true,
                  displayName: true,
                  user: { select: { email: true, name: true } },
                },
              },
            },
          },
          customer: { select: { id: true, name: true, email: true, phone: true } },
          providerProfile: {
            select: {
              userId: true,
              displayName: true,
              user: { select: { email: true, name: true } },
            },
          },
        },
      });
      await tx.bookingHistory.create({
        data: { bookingId: created.id, status: 'PENDING', note: 'Booking created', changedBy: userId },
      });
      await tx.notification.create({
        data: {
          userId,
          title: 'Booking requested',
          body: `Your booking for "${service.title}" is pending confirmation.`,
          data: { bookingId: created.id },
        },
      });
      if (created.providerProfile?.userId && created.providerProfile.userId !== userId) {
        await tx.notification.create({
          data: {
            userId: created.providerProfile.userId,
            title: 'New booking request',
            body: `You received a new booking request for "${service.title}".`,
            data: { bookingId: created.id },
          },
        });
      }
      return created;
    });

    const assignedProvider = booking.providerProfile ?? booking.service.providerProfile;
    const mailPayload = {
      bookingId: booking.id,
      status: booking.status,
      serviceTitle: service.title,
      slotStart,
      slotEnd,
      address: dto.address,
      quotedTotal: booking.quotedTotal?.toString() ?? quotedTotal,
      notes: dto.notes ?? null,
      customerName: booking.customer.name,
      customerEmail: booking.customer.email,
      customerPhone: booking.customer.phone,
      providerName: assignedProvider?.displayName ?? assignedProvider?.user?.name ?? null,
      providerEmail: assignedProvider?.user?.email ?? null,
    };
    void this.email.sendBookingCustomerEmail(mailPayload);
    if (assignedProvider?.userId && assignedProvider.userId !== userId) {
      void this.email.sendBookingProviderEmail(mailPayload);
    }

    return booking;
  }

  @Get()
  async findAll(@Query() query: Record<string, string>, @CurrentUser('id') userId: string, @CurrentUser('roles') roles: string[]) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
    const scope: Prisma.BookingWhereInput = canSeeAll(roles)
      ? {}
      : roles.includes('PROVIDER')
        ? {
            OR: [
              { customerId: userId },
              { providerProfile: { userId } },
              { service: { providerProfile: { userId } } },
            ],
          }
        : { customerId: userId };
    const where: Prisma.BookingWhereInput = {
      ...scope,
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.serviceId ? { serviceId: query.serviceId } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.booking.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          service: { select: { id: true, title: true, slug: true } },
          customer: { select: { id: true, name: true, email: true, phone: true } },
          providerProfile: { select: { id: true, displayName: true, city: true } },
          payment: { select: { id: true, status: true, amount: true } },
        },
      }),
      this.prisma.booking.count({ where }),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @CurrentUser('id') userId: string, @CurrentUser('roles') roles: string[]) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        service: { include: { category: true, providerProfile: { select: { userId: true } } } },
        providerProfile: { select: { userId: true } },
        customer: { select: { id: true, name: true, email: true, phone: true } },
        quotes: { include: { items: true }, orderBy: { createdAt: 'desc' } },
        payment: { include: { refunds: true } },
        statusHistory: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    const isAssignedProvider =
      booking.providerProfile?.userId === userId ||
      booking.service.providerProfile?.userId === userId;
    if (booking.customerId !== userId && !isAssignedProvider && !canSeeAll(roles)) {
      throw new ForbiddenException();
    }
    return booking;
  }

  @Get(':id/history')
  async history(@Param('id') id: string, @CurrentUser('id') userId: string, @CurrentUser('roles') roles: string[]) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        providerProfile: { select: { userId: true } },
        service: { include: { providerProfile: { select: { userId: true } } } },
      },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    const isAssignedProvider =
      booking.providerProfile?.userId === userId ||
      booking.service.providerProfile?.userId === userId;
    if (booking.customerId !== userId && !isAssignedProvider && !canSeeAll(roles)) {
      throw new ForbiddenException();
    }
    const items = await this.prisma.bookingHistory.findMany({
      where: { bookingId: id },
      orderBy: { createdAt: 'desc' },
    });
    return { items };
  }

  @Patch(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateStatusDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('roles') roles: string[],
  ) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        providerProfile: {
          include: { user: { select: { email: true, name: true } } },
        },
        service: {
          include: {
            providerProfile: {
              include: { user: { select: { email: true, name: true } } },
            },
          },
        },
      },
    });
    if (!booking) throw new NotFoundException('Booking not found');

    const isAdmin = canSeeAll(roles);
    const isOwner = booking.customerId === userId;
    const isProvider =
      booking.providerProfile?.userId === userId ||
      booking.service.providerProfile?.userId === userId;

    if (!isAdmin && !isOwner && !isProvider) throw new ForbiddenException();

    const allowed = STATUS_TRANSITIONS[booking.status] || [];
    if (!allowed.includes(dto.status)) {
      throw new BadRequestException(`Cannot transition from ${booking.status} to ${dto.status}`);
    }
    if (dto.status === 'REFUNDED' && !isAdmin) throw new ForbiddenException('Admin only');

    if (isOwner && !isAdmin && !['CANCELLED'].includes(dto.status)) {
      throw new ForbiddenException('Customers can only cancel');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const u = await tx.booking.update({
        where: { id },
        data: { status: dto.status as never },
        include: {
          service: true,
          customer: { select: { id: true, name: true, email: true, phone: true } },
        },
      });
      await tx.bookingHistory.create({
        data: { bookingId: id, status: dto.status as never, note: dto.note, changedBy: userId },
      });
      await tx.notification.create({
        data: {
          userId: booking.customerId,
          title: `Booking ${dto.status.toLowerCase()}`,
          body: `Your booking for "${booking.service.title}" is now ${dto.status}.`,
          data: { bookingId: id },
        },
      });
      const notifyProviderUserId =
        booking.providerProfile?.userId ?? booking.service.providerProfile?.userId;
      if (notifyProviderUserId && notifyProviderUserId !== booking.customerId) {
        await tx.notification.create({
          data: {
            userId: notifyProviderUserId,
            title: `Booking ${dto.status.toLowerCase()}`,
            body: `Booking for "${booking.service.title}" is now ${dto.status}.`,
            data: { bookingId: id },
          },
        });
      }
      return u;
    });

    const assignedProvider = booking.providerProfile ?? booking.service.providerProfile;
    const statusMail = {
      bookingId: updated.id,
      status: updated.status,
      serviceTitle: booking.service.title,
      slotStart: updated.slotStart,
      slotEnd: updated.slotEnd,
      address: updated.address,
      quotedTotal: updated.quotedTotal?.toString() ?? null,
      notes: updated.notes,
      customerName: updated.customer.name,
      customerEmail: updated.customer.email,
      customerPhone: updated.customer.phone,
      providerName: assignedProvider?.displayName ?? assignedProvider?.user?.name ?? null,
      providerEmail: assignedProvider?.user?.email ?? null,
      note: dto.note ?? null,
    };
    void this.email.sendBookingCustomerEmail(statusMail);
    if (dto.status === 'CANCELLED' && assignedProvider?.userId && assignedProvider.userId !== booking.customerId) {
      void this.email.sendBookingProviderEmail(statusMail);
    }

    return updated;
  }
}
