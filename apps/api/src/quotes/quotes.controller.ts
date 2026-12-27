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
import { IsArray, IsDateString, IsNumber, IsOptional, IsString, Length, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { PrismaService } from '../prisma/prisma.service';
import { CurrentUser } from '../auth/current-user.decorator';

class QuoteItemDto {
  @IsString()
  @Length(1, 400)
  description!: string;

  @IsNumber()
  @Type(() => Number)
  amount!: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  quantity?: number;
}

class CreateQuoteDto {
  @IsString()
  bookingId!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuoteItemDto)
  items!: QuoteItemDto[];

  @IsDateString()
  @IsOptional()
  validUntil?: string;
}

class RespondDto {
  @IsString()
  action!: string;
}

function canSeeAll(roles: string[]) {
  return roles.includes('SUPER_ADMIN') || roles.includes('ORG_ADMIN') || roles.includes('STAFF');
}

@Controller('quotes')
export class QuotesController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  async create(@Body() dto: CreateQuoteDto, @CurrentUser('id') userId: string, @CurrentUser('roles') roles: string[]) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: dto.bookingId },
      include: { service: { include: { providerProfile: true } } },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (!['PENDING', 'CONFIRMED'].includes(booking.status)) {
      throw new BadRequestException('Booking not open for quotes');
    }

    const isProvider = booking.service.providerProfile?.userId === userId;
    const isAdmin = canSeeAll(roles);
    if (!isProvider && !isAdmin) throw new ForbiddenException('Only the provider can quote');

    if (!dto.items?.length) throw new BadRequestException('At least one item required');

    const totalAmount = dto.items.reduce(
      (sum, item) => sum + Number(item.amount) * Math.max(1, Number(item.quantity || 1)),
      0,
    );

    const quote = await this.prisma.$transaction(async (tx) => {
      const created = await tx.quote.create({
        data: {
          bookingId: dto.bookingId,
          sentById: userId,
          status: 'SENT',
          totalAmount,
          validUntil: dto.validUntil ? new Date(dto.validUntil) : null,
          items: {
            create: dto.items.map((item) => ({
              description: item.description,
              amount: item.amount,
              quantity: Math.max(1, Number(item.quantity || 1)),
            })),
          },
        },
        include: { items: true },
      });
      await tx.booking.update({
        where: { id: dto.bookingId },
        data: { quotedTotal: totalAmount },
      });
      await tx.notification.create({
        data: {
          userId: booking.customerId,
          title: 'New quote received',
          body: `A quote of ${totalAmount} ${booking.currency} is ready for your booking.`,
          data: { quoteId: created.id, bookingId: booking.id },
        },
      });
      return created;
    });

    return quote;
  }

  @Get()
  async findAll(@Query() query: Record<string, string>, @CurrentUser('id') userId: string, @CurrentUser('roles') roles: string[]) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));

    let where: Record<string, unknown> = {};
    if (canSeeAll(roles)) {
      if (query.bookingId) where.bookingId = query.bookingId;
    } else {
      where = {
        OR: [
          { sentById: userId },
          { booking: { customerId: userId } },
          { booking: { service: { providerProfile: { userId } } } },
        ],
      };
      if (query.bookingId) where.bookingId = query.bookingId;
    }
    if (query.status) where.status = query.status;

    const [items, total] = await Promise.all([
      this.prisma.quote.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          items: true,
          booking: {
            include: {
              service: { select: { id: true, title: true } },
              customer: { select: { id: true, name: true, email: true } },
            },
          },
        },
      }),
      this.prisma.quote.count({ where }),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @CurrentUser('id') userId: string, @CurrentUser('roles') roles: string[]) {
    const quote = await this.prisma.quote.findUnique({
      where: { id },
      include: {
        items: true,
        booking: {
          include: {
            service: { include: { providerProfile: true } },
            customer: { select: { id: true, name: true, email: true } },
          },
        },
        sentBy: { select: { id: true, name: true } },
      },
    });
    if (!quote) throw new NotFoundException('Quote not found');
    const isParticipant =
      quote.sentById === userId ||
      quote.booking.customerId === userId ||
      quote.booking.service.providerProfile?.userId === userId;
    if (!isParticipant && !canSeeAll(roles)) throw new ForbiddenException();
    return quote;
  }

  @Post(':id/send')
  async send(@Param('id') id: string, @CurrentUser('id') userId: string) {
    const quote = await this.prisma.quote.findUnique({ where: { id }, include: { booking: true } });
    if (!quote) throw new NotFoundException('Quote not found');
    if (quote.sentById !== userId) throw new ForbiddenException();
    if (quote.status !== 'DRAFT') throw new BadRequestException('Quote already sent');
    return this.prisma.quote.update({ where: { id }, data: { status: 'SENT' }, include: { items: true } });
  }

  @Post(':id/respond')
  async respond(@Param('id') id: string, @Body() dto: RespondDto, @CurrentUser('id') userId: string) {
    if (!['accept', 'reject'].includes(dto.action)) {
      throw new BadRequestException("action must be 'accept' or 'reject'");
    }
    const quote = await this.prisma.quote.findUnique({
      where: { id },
      include: {
        booking: {
          include: {
            customer: true,
            service: { include: { providerProfile: true } },
          },
        },
      },
    });
    if (!quote) throw new NotFoundException('Quote not found');
    if (quote.booking.customerId !== userId) throw new ForbiddenException('Only the customer can respond');
    if (quote.status !== 'SENT') throw new BadRequestException(`Quote is ${quote.status}`);

    const accepted = dto.action === 'accept';

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.quote.update({
        where: { id },
        data: accepted
          ? { status: 'ACCEPTED', acceptedAt: new Date() }
          : { status: 'REJECTED', rejectedAt: new Date() },
        include: { items: true },
      });

      await tx.booking.update({
        where: { id: quote.bookingId },
        data: { quotedTotal: quote.totalAmount, status: 'CONFIRMED' },
      });
      await tx.bookingHistory.create({
        data: {
          bookingId: quote.bookingId,
          status: 'CONFIRMED',
          note: accepted ? `Quote ${id} accepted` : `Quote ${id} rejected`,
          changedBy: userId,
        },
      });

      let payment = null;
      if (accepted) {
        const existing = await tx.payment.findUnique({ where: { bookingId: quote.bookingId } });
        if (!existing) {
          payment = await tx.payment.create({
            data: {
              bookingId: quote.bookingId,
              amount: quote.totalAmount,
              currency: quote.currency,
              status: 'PENDING',
            },
          });
        }
      }

      await tx.notification.create({
        data: {
          userId: quote.booking.service.providerProfile?.userId || quote.sentById || quote.booking.customerId,
          title: accepted ? 'Quote accepted' : 'Quote rejected',
          body: accepted
            ? `Quote of ${quote.totalAmount} accepted — payment pending.`
            : 'Quote was rejected by the customer.',
          data: { quoteId: id },
        },
      });

      return { quote: updated, payment };
    });
  }
}
