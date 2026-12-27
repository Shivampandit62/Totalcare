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
import { IsArray, IsNumber, IsOptional, IsString, Length, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { PrismaService } from '../prisma/prisma.service';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';

class OrderItemDto {
  @IsString()
  @Length(1, 300)
  title!: string;

  @IsOptional()
  @IsString()
  serviceId?: string;

  @IsNumber()
  @Type(() => Number)
  unitPrice!: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  quantity?: number;
}

class CreateOrderDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items!: OrderItemDto[];
}

class UpdateStatusDto {
  @IsString()
  status!: string;
}

const TRANSITIONS: Record<string, string[]> = {
  DRAFT: ['PLACED'],
  PLACED: ['PAID', 'CANCELLED'],
  PAID: ['FULFILLING', 'REFUNDED'],
  FULFILLING: ['COMPLETED', 'REFUNDED'],
  COMPLETED: ['REFUNDED'],
  CANCELLED: [],
  REFUNDED: [],
};

function canSeeAll(roles: string[]) {
  return roles.includes('SUPER_ADMIN') || roles.includes('ORG_ADMIN') || roles.includes('STAFF');
}

function orderNumber(): string {
  return `TC-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
}

@Controller('orders')
export class OrdersController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  async create(@Body() dto: CreateOrderDto, @CurrentUser('id') userId: string) {
    if (!dto.items?.length) throw new BadRequestException('At least one item required');

    const number = orderNumber();
    const totalAmount = dto.items.reduce(
      (sum, item) => sum + Number(item.unitPrice) * Math.max(1, Number(item.quantity || 1)),
      0,
    );

    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          customerId: userId,
          number,
          status: 'PLACED',
          totalAmount,
          placedAt: new Date(),
          items: {
            create: dto.items.map((item) => ({
              serviceId: item.serviceId ?? null,
              title: item.title,
              unitPrice: item.unitPrice,
              quantity: Math.max(1, Number(item.quantity || 1)),
              subtotal: Number(item.unitPrice) * Math.max(1, Number(item.quantity || 1)),
            })),
          },
        },
        include: { items: true },
      });

      await tx.invoice.create({
        data: {
          orderId: order.id,
          number: `INV-${number}`,
          status: 'SENT',
          dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          totalAmount,
        },
      });

      await tx.notification.create({
        data: {
          userId,
          title: 'Order placed',
          body: `Order ${number} for ${totalAmount} has been placed.`,
          data: { orderId: order.id },
        },
      });

      return order;
    });
  }

  @Get()
  async findAll(@Query() query: Record<string, string>, @CurrentUser('id') userId: string, @CurrentUser('roles') roles: string[]) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
    const where = {
      ...(canSeeAll(roles) ? {} : { customerId: userId }),
      ...(query.status ? { status: query.status as never } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          items: true,
          invoice: { select: { id: true, number: true, status: true } },
          customer: { select: { id: true, name: true, email: true } },
        },
      }),
      this.prisma.order.count({ where }),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @CurrentUser('id') userId: string, @CurrentUser('roles') roles: string[]) {
    const order = await this.prisma.order.findFirst({
      where: { OR: [{ id }, { number: id }] },
      include: {
        items: true,
        invoice: true,
        customer: { select: { id: true, name: true, email: true } },
      },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.customerId !== userId && !canSeeAll(roles)) throw new ForbiddenException();
    return order;
  }

  @Patch(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateStatusDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('roles') roles: string[],
  ) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('Order not found');

    const isAdmin = canSeeAll(roles);
    const isOwner = order.customerId === userId;
    if (!isOwner && !isAdmin) throw new ForbiddenException();

    const allowed = TRANSITIONS[order.status] || [];
    if (!allowed.includes(dto.status)) {
      throw new BadRequestException(`Cannot transition ${order.status} → ${dto.status}`);
    }
    if (isOwner && !isAdmin && !['CANCELLED'].includes(dto.status)) {
      throw new ForbiddenException('Customers can only cancel unfulfilled orders');
    }
    if (['REFUNDED', 'FULFILLING', 'COMPLETED'].includes(dto.status) && !isAdmin && !isOwner) {
      throw new ForbiddenException();
    }

    return this.prisma.order.update({
      where: { id },
      data: {
        status: dto.status as never,
        ...(dto.status === 'PAID' && { placedAt: order.placedAt ?? new Date() }),
      },
      include: { items: true, invoice: true },
    });
  }

  @Get(':id/invoice')
  async invoice(@Param('id') id: string, @CurrentUser('id') userId: string, @CurrentUser('roles') roles: string[]) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: { invoice: true, items: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.customerId !== userId && !canSeeAll(roles)) throw new ForbiddenException();
    if (!order.invoice) throw new NotFoundException('Invoice not found');
    return order.invoice;
  }
}
