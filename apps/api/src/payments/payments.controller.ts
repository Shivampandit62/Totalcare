import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { IsNumber, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { PrismaService } from '../prisma/prisma.service';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';

class CreatePaymentDto {
  @IsString()
  bookingId!: string;
}

class RefundDto {
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  amount?: number;

  @IsOptional()
  @IsString()
  reason?: string;
}

function canSeeAll(roles: string[]) {
  return roles.includes('SUPER_ADMIN') || roles.includes('ORG_ADMIN') || roles.includes('STAFF');
}

function randomId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

@Controller('payments')
export class PaymentsController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  async create(@Body() dto: CreatePaymentDto, @CurrentUser('id') userId: string, @CurrentUser('roles') roles: string[]) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: dto.bookingId },
      include: { payment: true },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.customerId !== userId && !canSeeAll(roles)) throw new ForbiddenException();
    if (booking.payment) throw new BadRequestException('Payment already exists for this booking');
    if (!booking.quotedTotal) throw new BadRequestException('No quoted total on booking yet');

    return this.prisma.payment.create({
      data: {
        bookingId: booking.id,
        amount: booking.quotedTotal,
        currency: booking.currency,
        status: 'PENDING',
      },
    });
  }

  @Get()
  async findAll(@Query() query: Record<string, string>, @CurrentUser('id') userId: string, @CurrentUser('roles') roles: string[]) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
    const where = {
      ...(canSeeAll(roles) ? {} : { booking: { customerId: userId } }),
      ...(query.status ? { status: query.status as never } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          booking: {
            include: {
              service: { select: { id: true, title: true } },
              customer: { select: { id: true, name: true, email: true } },
            },
          },
          refunds: true,
        },
      }),
      this.prisma.payment.count({ where }),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @CurrentUser('id') userId: string, @CurrentUser('roles') roles: string[]) {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      include: {
        refunds: true,
        booking: {
          include: {
            service: true,
            customer: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });
    if (!payment) throw new NotFoundException('Payment not found');
    if (payment.booking.customerId !== userId && !canSeeAll(roles)) throw new ForbiddenException();
    return payment;
  }

  @Post(':id/capture')
  @Roles('SUPER_ADMIN', 'ORG_ADMIN')
  async capture(@Param('id') id: string) {
    const payment = await this.prisma.payment.findUnique({ where: { id } });
    if (!payment) throw new NotFoundException('Payment not found');
    if (payment.status !== 'PENDING' && payment.status !== 'AUTHORIZED') {
      throw new BadRequestException(`Cannot capture payment in status ${payment.status}`);
    }

    const updated = await this.prisma.payment.update({
      where: { id },
      data: {
        status: 'CAPTURED',
        capturedAt: new Date(),
        transactionId: randomId('sim'),
        method: payment.method || 'simulated',
      },
    });

    await this.prisma.booking.update({
      where: { id: payment.bookingId },
      data: { status: 'CONFIRMED' },
    });
    await this.prisma.bookingHistory.create({
      data: {
        bookingId: payment.bookingId,
        status: 'CONFIRMED',
        note: `Payment ${id} captured (simulated)`,
      },
    });

    return { ...updated, simulated: true, note: 'No real charge — simulation only' };
  }

  @Post(':id/refund')
  @Roles('SUPER_ADMIN', 'ORG_ADMIN')
  async refund(@Param('id') id: string, @Body() dto: RefundDto) {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      include: { refunds: true },
    });
    if (!payment) throw new NotFoundException('Payment not found');
    if (payment.status !== 'CAPTURED' && payment.status !== 'PARTIALLY_REFUNDED') {
      throw new BadRequestException(`Cannot refund payment in status ${payment.status}`);
    }

    const alreadyRefunded = payment.refunds
      .filter((r) => r.status === 'PROCESSED')
      .reduce((sum, r) => sum + Number(r.amount), 0);
    const remaining = Number(payment.amount) - alreadyRefunded;
    const refundAmount = dto.amount !== undefined ? Number(dto.amount) : remaining;

    if (refundAmount <= 0) throw new BadRequestException('Nothing left to refund');
    if (refundAmount > remaining) throw new BadRequestException('Refund exceeds remaining amount');

    const full = refundAmount >= remaining;

    return this.prisma.$transaction(async (tx) => {
      const refund = await tx.refund.create({
        data: {
          paymentId: id,
          amount: refundAmount,
          status: 'PROCESSED',
          reason: dto.reason,
          processedAt: new Date(),
        },
      });
      const updatedPayment = await tx.payment.update({
        where: { id },
        data: { status: full ? 'REFUNDED' : 'PARTIALLY_REFUNDED' },
      });
      if (full) {
        await tx.booking.update({
          where: { id: payment.bookingId },
          data: { status: 'REFUNDED' },
        });
        await tx.bookingHistory.create({
          data: {
            bookingId: payment.bookingId,
            status: 'REFUNDED',
            note: `Payment ${id} fully refunded (simulated)`,
          },
        });
      }
      return { payment: updatedPayment, refundAmount, full, simulated: true };
    });
  }
}
