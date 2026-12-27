import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { IsDefined, IsOptional } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { Roles } from '../auth/roles.decorator';

class UpsertSettingDto {
  @IsDefined()
  value!: unknown;

  @IsOptional()
  group?: string;
}

@Controller('admin')
export class AdminController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('stats')
  @Roles('SUPER_ADMIN', 'ORG_ADMIN')
  async stats() {
    const [
      users,
      services,
      spaces,
      bookingsTotal,
      bookingsByStatus,
      revenueAgg,
      openTickets,
      activeEvents,
      orders,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.service.count({
        where: {
          isActive: true,
          OR: [
            { categoryId: null },
            {
              category: {
                isActive: true,
                OR: [{ parentId: null }, { parent: { isActive: true } }],
              },
            },
          ],
        },
      }),
      this.prisma.space.count({ where: { isActive: true } }),
      this.prisma.booking.count(),
      this.prisma.booking.groupBy({ by: ['status'], _count: true }),
      this.prisma.payment.aggregate({
        where: { status: 'CAPTURED' },
        _sum: { amount: true },
      }),
      this.prisma.ticket.count({
        where: { status: { in: ['OPEN', 'IN_PROGRESS', 'WAITING_ON_CUSTOMER'] } },
      }),
      this.prisma.event.count({
        where: { status: { in: ['DRAFT', 'PLANNING', 'CONFIRMED', 'IN_PROGRESS'] } },
      }),
      this.prisma.order.count(),
    ]);

    return {
      users,
      services,
      spaces,
      orders,
      bookingsTotal,
      bookingsByStatus: Object.fromEntries(
        bookingsByStatus.map((b) => [b.status, b._count]),
      ),
      capturedRevenue: Number(revenueAgg._sum.amount || 0),
      openTickets,
      activeEvents,
    };
  }

  @Get('audit-logs')
  @Roles('SUPER_ADMIN', 'ORG_ADMIN')
  async auditLogs(@Query() query: Record<string, string>) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
    const where = {
      ...(query.action ? { action: query.action } : {}),
      ...(query.entity ? { entity: query.entity } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { actor: { select: { id: true, name: true, email: true } } },
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  @Post('audit-logs')
  @Roles('SUPER_ADMIN', 'ORG_ADMIN')
  async createAuditLog(
    @Body() body: { action: string; entity: string; entityId?: string; metadata?: Record<string, unknown> },
  ) {
    return this.prisma.auditLog.create({
      data: {
        action: body.action,
        entity: body.entity,
        entityId: body.entityId,
        metadata: body.metadata as never,
      },
    });
  }

  @Get('settings')
  @Roles('SUPER_ADMIN', 'ORG_ADMIN')
  async settings() {
    const items = await this.prisma.setting.findMany({ orderBy: [{ group: 'asc' }, { key: 'asc' }] });
    return { items };
  }

  @Patch('settings/:key')
  @Roles('SUPER_ADMIN', 'ORG_ADMIN')
  async upsertSetting(@Param('key') key: string, @Body() dto: UpsertSettingDto) {
    return this.prisma.setting.upsert({
      where: { key },
      update: { value: dto.value as never, ...(dto.group ? { group: dto.group } : {}) },
      create: {
        key,
        value: dto.value as never,
        group: dto.group || 'general',
      },
    });
  }

  @Get('jobs')
  @Roles('SUPER_ADMIN', 'ORG_ADMIN')
  async jobs(@Query() query: Record<string, string>) {
    const limit = Math.min(100, Math.max(1, Number(query.limit || 50)));
    const items = await this.prisma.jobRun.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      ...(query.status ? { where: { status: query.status as never } } : {}),
    });
    return { items };
  }
}
