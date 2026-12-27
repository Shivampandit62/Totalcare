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
  Delete,
} from '@nestjs/common';
import { IsDateString, IsNumber, IsOptional, IsString, Length } from 'class-validator';
import { Type } from 'class-transformer';
import { PrismaService } from '../prisma/prisma.service';
import { CurrentUser } from '../auth/current-user.decorator';

class CreateEventDto {
  @IsString()
  @Length(3, 200)
  title!: string;

  @IsOptional()
  @IsString()
  @Length(0, 5000)
  description?: string;

  @IsOptional()
  @IsString()
  eventType?: string;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  budget?: number;
}

class UpdateEventDto {
  @IsOptional()
  @IsString()
  @Length(3, 200)
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  budget?: number;

  @IsOptional()
  @IsString()
  status?: string;
}

class CreateTaskDto {
  @IsString()
  @Length(2, 300)
  title!: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}

class UpdateTaskDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @IsOptional()
  sortOrder?: number;
}

class CreateVendorDto {
  @IsString()
  @Length(2, 200)
  providerName!: string;

  @IsOptional()
  @IsString()
  contact?: string;

  @IsOptional()
  @IsString()
  role?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  quotedAmount?: number;

  @IsOptional()
  @IsString()
  serviceId?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

class UpdateVendorDto {
  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  quotedAmount?: number;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  contact?: string;
}

const EVENT_STATUSES = ['DRAFT', 'PLANNING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'BLOCKED', 'DONE'];
const VENDOR_STATUSES = ['PROSPECT', 'QUOTED', 'BOOKED', 'CANCELLED'];

function canManage(roles: string[]) {
  return roles.includes('SUPER_ADMIN') || roles.includes('ORG_ADMIN');
}

@Controller('events')
export class EventsController {
  constructor(private readonly prisma: PrismaService) {}

  private async owned(id: string, userId: string, roles: string[]) {
    const event = await this.prisma.event.findUnique({ where: { id } });
    if (!event) throw new NotFoundException('Event not found');
    if (event.ownerId !== userId && !canManage(roles)) throw new ForbiddenException();
    return event;
  }

  @Get()
  async findAll(@Query() query: Record<string, string>, @CurrentUser('id') userId: string, @CurrentUser('roles') roles: string[]) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
    const where = {
      ...(canManage(roles) ? {} : { ownerId: userId }),
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.search
        ? { title: { contains: query.search, mode: 'insensitive' as const } }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { startDate: 'asc' },
        include: {
          _count: { select: { tasks: true, vendors: true } },
          owner: { select: { id: true, name: true } },
        },
      }),
      this.prisma.event.count({ where }),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @CurrentUser('id') userId: string, @CurrentUser('roles') roles: string[]) {
    const event = await this.owned(id, userId, roles);
    const full = await this.prisma.event.findUnique({
      where: { id },
      include: {
        tasks: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
        vendors: { orderBy: { createdAt: 'asc' } },
        owner: { select: { id: true, name: true, email: true } },
      },
    });
    const spent = (full?.vendors || [])
      .filter((v) => v.status === 'BOOKED' && v.quotedAmount)
      .reduce((sum, v) => sum + Number(v.quotedAmount), 0);
    return { ...full, spent, remainingBudget: full?.budget != null ? Number(full.budget) - spent : null };
  }

  @Post()
  async create(@Body() dto: CreateEventDto, @CurrentUser('id') userId: string) {
    const start = new Date(dto.startDate);
    const end = new Date(dto.endDate);
    if (end < start) throw new BadRequestException('endDate must be >= startDate');
    return this.prisma.event.create({
      data: {
        title: dto.title,
        description: dto.description,
        eventType: dto.eventType,
        startDate: start,
        endDate: end,
        budget: dto.budget !== undefined ? Number(dto.budget) : null,
        ownerId: userId,
        status: 'DRAFT',
      },
    });
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateEventDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('roles') roles: string[],
  ) {
    await this.owned(id, userId, roles);
    if (dto.status && !EVENT_STATUSES.includes(dto.status)) {
      throw new BadRequestException('Invalid status');
    }
    return this.prisma.event.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.startDate !== undefined && { startDate: new Date(dto.startDate) }),
        ...(dto.endDate !== undefined && { endDate: new Date(dto.endDate) }),
        ...(dto.budget !== undefined && { budget: Number(dto.budget) }),
        ...(dto.status !== undefined && { status: dto.status as never }),
      },
    });
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @CurrentUser('id') userId: string, @CurrentUser('roles') roles: string[]) {
    await this.owned(id, userId, roles);
    await this.prisma.event.delete({ where: { id } });
    return { ok: true };
  }

  @Post(':id/tasks')
  async addTask(
    @Param('id') id: string,
    @Body() dto: CreateTaskDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('roles') roles: string[],
  ) {
    await this.owned(id, userId, roles);
    return this.prisma.eventTask.create({
      data: {
        eventId: id,
        title: dto.title,
        notes: dto.notes,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
      },
    });
  }

  @Patch('tasks/:taskId')
  async updateTask(
    @Param('taskId') taskId: string,
    @Body() dto: UpdateTaskDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('roles') roles: string[],
  ) {
    const task = await this.prisma.eventTask.findUnique({ where: { id: taskId } });
    if (!task) throw new NotFoundException('Task not found');
    await this.owned(task.eventId, userId, roles);
    if (dto.status && !TASK_STATUSES.includes(dto.status)) {
      throw new BadRequestException('Invalid task status');
    }
    return this.prisma.eventTask.update({
      where: { id: taskId },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.notes !== undefined && { notes: dto.notes }),
        ...(dto.status !== undefined && { status: dto.status as never }),
        ...(dto.dueDate !== undefined && { dueDate: dto.dueDate ? new Date(dto.dueDate) : null }),
        ...(dto.sortOrder !== undefined && { sortOrder: Number(dto.sortOrder) }),
      },
    });
  }

  @Delete('tasks/:taskId')
  async removeTask(
    @Param('taskId') taskId: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('roles') roles: string[],
  ) {
    const task = await this.prisma.eventTask.findUnique({ where: { id: taskId } });
    if (!task) throw new NotFoundException('Task not found');
    await this.owned(task.eventId, userId, roles);
    await this.prisma.eventTask.delete({ where: { id: taskId } });
    return { ok: true };
  }

  @Post(':id/vendors')
  async addVendor(
    @Param('id') id: string,
    @Body() dto: CreateVendorDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('roles') roles: string[],
  ) {
    await this.owned(id, userId, roles);
    return this.prisma.eventVendor.create({
      data: {
        eventId: id,
        providerName: dto.providerName,
        contact: dto.contact,
        role: dto.role,
        quotedAmount: dto.quotedAmount !== undefined ? Number(dto.quotedAmount) : null,
        serviceId: dto.serviceId,
        notes: dto.notes,
      },
    });
  }

  @Patch('vendors/:vendorId')
  async updateVendor(
    @Param('vendorId') vendorId: string,
    @Body() dto: UpdateVendorDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('roles') roles: string[],
  ) {
    const vendor = await this.prisma.eventVendor.findUnique({ where: { id: vendorId } });
    if (!vendor) throw new NotFoundException('Vendor not found');
    await this.owned(vendor.eventId, userId, roles);
    if (dto.status && !VENDOR_STATUSES.includes(dto.status)) {
      throw new BadRequestException('Invalid vendor status');
    }
    return this.prisma.eventVendor.update({
      where: { id: vendorId },
      data: {
        ...(dto.status !== undefined && { status: dto.status }),
        ...(dto.quotedAmount !== undefined && { quotedAmount: Number(dto.quotedAmount) }),
        ...(dto.notes !== undefined && { notes: dto.notes }),
        ...(dto.contact !== undefined && { contact: dto.contact }),
      },
    });
  }

  @Delete('vendors/:vendorId')
  async removeVendor(
    @Param('vendorId') vendorId: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('roles') roles: string[],
  ) {
    const vendor = await this.prisma.eventVendor.findUnique({ where: { id: vendorId } });
    if (!vendor) throw new NotFoundException('Vendor not found');
    await this.owned(vendor.eventId, userId, roles);
    await this.prisma.eventVendor.delete({ where: { id: vendorId } });
    return { ok: true };
  }
}
