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
import { IsBoolean, IsOptional, IsString, Length } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { CurrentUser } from '../auth/current-user.decorator';

class CreateTicketDto {
  @IsString()
  @Length(3, 200)
  subject!: string;

  @IsString()
  @Length(3, 5000)
  body!: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  priority?: string;
}

class CreateMessageDto {
  @IsString()
  @Length(1, 5000)
  body!: string;

  @IsOptional()
  @IsBoolean()
  isInternal?: boolean;
}

class UpdateTicketDto {
  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  priority?: string;

  @IsOptional()
  @IsString()
  assigneeId?: string;
}

const STATUSES = ['OPEN', 'IN_PROGRESS', 'WAITING_ON_CUSTOMER', 'RESOLVED', 'CLOSED'];
const PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'];

function isStaff(roles: string[]) {
  return roles.includes('SUPER_ADMIN') || roles.includes('ORG_ADMIN') || roles.includes('STAFF');
}

@Controller('tickets')
export class TicketsController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  async create(@Body() dto: CreateTicketDto, @CurrentUser('id') userId: string) {
    const priority = PRIORITIES.includes(dto.priority || '') ? dto.priority : 'NORMAL';
    return this.prisma.$transaction(async (tx) => {
      const ticketNumber = `TC-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
      const ticket = await tx.ticket.create({
        data: {
          customerId: userId,
          ticketNumber,
          subject: dto.subject,
          category: dto.category,
          priority: priority as never,
          status: 'OPEN',
          messages: { create: { authorId: userId, body: dto.body } },
          events: { create: { action: 'CREATED', note: 'Ticket opened' } },
        },
        include: { messages: true },
      });
      return ticket;
    });
  }

  @Get()
  async findAll(@Query() query: Record<string, string>, @CurrentUser('id') userId: string, @CurrentUser('roles') roles: string[]) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
    const where = {
      ...(isStaff(roles) ? {} : { customerId: userId }),
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.priority ? { priority: query.priority as never } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.ticket.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          customer: { select: { id: true, name: true, email: true } },
          _count: { select: { messages: true } },
        },
      }),
      this.prisma.ticket.count({ where }),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @CurrentUser('id') userId: string, @CurrentUser('roles') roles: string[]) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id },
      include: {
        customer: { select: { id: true, name: true, email: true } },
        messages: { orderBy: { createdAt: 'asc' }, include: { } },
        events: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!ticket) throw new NotFoundException('Ticket not found');
    if (ticket.customerId !== userId && !isStaff(roles)) throw new ForbiddenException();
    const messages = ticket.messages
      .filter((m) => isStaff(roles) || !m.isInternal)
      .map((m) => ({
        ...m,
      }));
    return { ...ticket, messages };
  }

  @Post(':id/messages')
  async addMessage(
    @Param('id') id: string,
    @Body() dto: CreateMessageDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('roles') roles: string[],
  ) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });
    if (!ticket) throw new NotFoundException('Ticket not found');
    const staff = isStaff(roles);
    if (ticket.customerId !== userId && !staff) throw new ForbiddenException();
    if (dto.isInternal && !staff) throw new ForbiddenException('Internal notes are staff-only');

    const wasClosed = ticket.status === 'CLOSED';
    const message = await this.prisma.$transaction(async (tx) => {
      const m = await tx.ticketMessage.create({
        data: { ticketId: id, authorId: userId, body: dto.body, isInternal: dto.isInternal ?? false },
      });
      if (!staff && wasClosed) {
        await tx.ticket.update({ where: { id }, data: { status: 'OPEN' } });
        await tx.ticketEvent.create({
          data: { ticketId: id, action: 'REOPENED', note: 'Customer replied' },
        });
      } else if (!staff && ticket.status === 'WAITING_ON_CUSTOMER') {
        await tx.ticket.update({ where: { id }, data: { status: 'IN_PROGRESS' } });
      }
      if (staff) {
        await tx.notification.create({
          data: {
            userId: ticket.customerId,
            title: 'Support replied',
            body: `New reply on ticket "${ticket.subject}".`,
            data: { ticketId: id },
          },
        });
      }
      return m;
    });
    return message;
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateTicketDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('roles') roles: string[],
  ) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });
    if (!ticket) throw new NotFoundException('Ticket not found');
    const staff = isStaff(roles);
    if (ticket.customerId !== userId && !staff) throw new ForbiddenException();

    if (!staff) {
      throw new ForbiddenException('Only staff can update ticket fields');
    }
    if (dto.status && !STATUSES.includes(dto.status)) throw new BadRequestException('Invalid status');
    if (dto.priority && !PRIORITIES.includes(dto.priority)) throw new BadRequestException('Invalid priority');

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.ticket.update({
        where: { id },
        data: {
          ...(dto.status !== undefined && { status: dto.status as never }),
          ...(dto.priority !== undefined && { priority: dto.priority as never }),
          ...(dto.assigneeId !== undefined && { assigneeId: dto.assigneeId }),
        },
        include: { customer: { select: { id: true, name: true, email: true } } },
      });
      if (dto.status && dto.status !== ticket.status) {
        await tx.ticketEvent.create({
          data: { ticketId: id, action: `STATUS_${dto.status}`, note: `Changed by staff`, },
        });
        await tx.notification.create({
          data: {
            userId: ticket.customerId,
            title: `Ticket ${dto.status.toLowerCase().replace('_', ' ')}`,
            body: `Your ticket "${ticket.subject}" is now ${dto.status}.`,
            data: { ticketId: id },
          },
        });
      }
      return updated;
    });
  }
}
