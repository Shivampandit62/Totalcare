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
import { IsBoolean, IsDateString, IsNumber, IsOptional, IsString, Length } from 'class-validator';
import { Type } from 'class-transformer';
import { PrismaService } from '../prisma/prisma.service';
import { Public } from '../auth/public.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';

class CreateSpaceDto {
  @IsString()
  @Length(3, 200)
  title!: string;

  @IsString()
  @Length(10, 5000)
  description!: string;

  @IsString()
  @Length(3, 400)
  address!: string;

  @IsString()
  @Length(2, 120)
  city!: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsNumber()
  @Type(() => Number)
  capacity!: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  hourlyRate?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  dailyRate?: number;
}

class UpdateSpaceDto {
  @IsOptional()
  @IsString()
  @Length(3, 200)
  title?: string;

  @IsOptional()
  @IsString()
  @Length(10, 5000)
  description?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  capacity?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  hourlyRate?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  dailyRate?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

class BookSpaceDto {
  @IsDateString()
  date!: string;

  @IsNumber()
  @Type(() => Number)
  startHour!: number;

  @IsNumber()
  @Type(() => Number)
  endHour!: number;

  @IsNumber()
  @Type(() => Number)
  guests!: number;

  @IsOptional()
  @IsString()
  @Length(0, 2000)
  notes?: string;
}

class SpaceBookingStatusDto {
  @IsString()
  status!: string;
}

function canSeeAll(roles: string[]) {
  return roles.includes('SUPER_ADMIN') || roles.includes('ORG_ADMIN') || roles.includes('STAFF');
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'space'
  );
}

@Controller('spaces')
export class SpacesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('bookings')
  async myBookings(
    @Query() query: Record<string, string>,
    @CurrentUser('id') userId: string,
    @CurrentUser('roles') roles: string[],
  ) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
    const isAdmin = canSeeAll(roles || []);

    const where = {
      ...(isAdmin ? {} : { guestId: userId }),
      ...(query.status ? { status: query.status as never } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.spaceBooking.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          space: { select: { id: true, title: true, city: true, address: true } },
          guest: { select: { id: true, name: true, email: true } },
        },
      }),
      this.prisma.spaceBooking.count({ where }),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  @Public()
  @Get()
  async findAll(@Query() query: Record<string, string>) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
    const where = {
      isActive: true,
      ...(query.city ? { city: { contains: query.city, mode: 'insensitive' as const } } : {}),
      ...(query.featured === 'true' ? { isFeatured: true } : {}),
      ...(query.guests ? { capacity: { gte: Number(query.guests) } } : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: 'insensitive' as const } },
              { description: { contains: query.search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.space.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { amenities: true },
      }),
      this.prisma.space.count({ where }),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  @Public()
  @Get(':id')
  async findOne(@Param('id') id: string) {
    const space = await this.prisma.space.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: {
        amenities: true,
        availability: { orderBy: { weekday: 'asc' } },
        priceRules: { orderBy: { startDate: 'asc' } },
      },
    });
    if (!space) throw new NotFoundException('Space not found');
    return space;
  }

  @Public()
  @Get(':id/availability')
  async availability(@Param('id') id: string, @Query('date') date: string) {
    const space = await this.prisma.space.findFirst({ where: { OR: [{ id }, { slug: id }] } });
    if (!space) throw new NotFoundException('Space not found');
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new BadRequestException('date=YYYY-MM-DD required');
    }

    const dayStart = new Date(`${date}T00:00:00.000Z`);
    const dayEnd = new Date(`${date}T23:59:59.999Z`);
    const bookings = await this.prisma.spaceBooking.findMany({
      where: {
        spaceId: space.id,
        date: { gte: dayStart, lte: dayEnd },
        status: { in: ['REQUESTED', 'HELD', 'CONFIRMED'] },
      },
    });

    const slots = Array.from({ length: 24 }, (_, hour) => {
      const booked = bookings.some((b) => hour >= b.startHour && hour < b.endHour);
      return { hour, booked };
    });

    return { date, slots, timezone: 'UTC' };
  }

  @Post(':id/bookings')
  async book(
    @Param('id') id: string,
    @Body() dto: BookSpaceDto,
    @CurrentUser('id') userId: string,
  ) {
    const space = await this.prisma.space.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: { priceRules: true },
    });
    if (!space || !space.isActive) throw new NotFoundException('Space not found');

    const startHour = Number(dto.startHour);
    const endHour = Number(dto.endHour);
    const guests = Number(dto.guests);

    if (!Number.isInteger(startHour) || !Number.isInteger(endHour)) {
      throw new BadRequestException('startHour/endHour must be integers');
    }
    if (startHour < 0 || endHour > 24 || startHour >= endHour) {
      throw new BadRequestException('Invalid hour range (0-24, start < end)');
    }
    if (!guests || guests < 1) throw new BadRequestException('guests must be >= 1');
    if (guests > space.capacity) {
      throw new BadRequestException(`Capacity is ${space.capacity}`);
    }

    const dateObj = new Date(`${dto.date}T00:00:00.000Z`);
    const overlap = await this.prisma.spaceBooking.findFirst({
      where: {
        spaceId: space.id,
        date: dateObj,
        status: { in: ['REQUESTED', 'HELD', 'CONFIRMED'] },
        startHour: { lt: endHour },
        endHour: { gt: startHour },
      },
    });
    if (overlap) throw new BadRequestException('Selected hours overlap an existing booking');

    const dayStart = new Date(`${dto.date}T00:00:00.000Z`);
    const dayEnd = new Date(`${dto.date}T23:59:59.999Z`);
    const rule = space.priceRules.find(
      (r) => r.startDate <= dayEnd && r.endDate >= dayStart,
    );
    const rate = rule ? Number(rule.rate) : Number(space.hourlyRate || 0);
    const totalAmount = rate * (endHour - startHour);

    return this.prisma.spaceBooking.create({
      data: {
        spaceId: space.id,
        guestId: userId,
        date: dateObj,
        startHour,
        endHour,
        guests,
        notes: dto.notes,
        status: 'REQUESTED',
        totalAmount,
      },
      include: { space: { select: { id: true, title: true, city: true } } },
    });
  }

  @Patch('bookings/:id/status')
  async updateBookingStatus(
    @Param('id') id: string,
    @Body() dto: SpaceBookingStatusDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('roles') roles: string[],
  ) {
    const booking = await this.prisma.spaceBooking.findUnique({
      where: { id },
      include: { space: true, guest: { select: { id: true, name: true } } },
    });
    if (!booking) throw new NotFoundException('Booking not found');

    const isAdmin = canSeeAll(roles);
    const isHost = booking.space.hostId === userId;
    const isGuest = booking.guestId === userId;

    if (!isAdmin && !isHost && !isGuest) throw new ForbiddenException();

    const allowed: Record<string, string[]> = {
      REQUESTED: isAdmin || isHost ? ['HELD', 'CONFIRMED', 'CANCELLED'] : ['CANCELLED'],
      HELD: isAdmin || isHost ? ['CONFIRMED', 'CANCELLED'] : ['CANCELLED'],
      CONFIRMED: isAdmin || isHost ? ['COMPLETED', 'CANCELLED'] : [],
      CANCELLED: [],
      COMPLETED: [],
    };
    const next = allowed[booking.status] || [];
    if (!next.includes(dto.status)) {
      throw new BadRequestException(`Cannot transition ${booking.status} → ${dto.status}`);
    }

    return this.prisma.spaceBooking.update({
      where: { id },
      data: { status: dto.status as never },
      include: { space: { select: { id: true, title: true } } },
    });
  }

  @Post()
  @Roles('PROVIDER', 'ORG_ADMIN', 'SUPER_ADMIN')
  async create(@Body() dto: CreateSpaceDto, @CurrentUser('id') userId: string) {
    const baseSlug = slugify(dto.title);
    let slug = baseSlug;
    let n = 2;
    while (await this.prisma.space.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${n++}`;
    }

    return this.prisma.space.create({
      data: {
        title: dto.title,
        slug,
        description: dto.description,
        address: dto.address,
        city: dto.city,
        country: dto.country || 'US',
        capacity: Number(dto.capacity),
        hourlyRate: dto.hourlyRate !== undefined ? Number(dto.hourlyRate) : null,
        dailyRate: dto.dailyRate !== undefined ? Number(dto.dailyRate) : null,
        hostId: userId,
      },
      include: { amenities: true },
    });
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateSpaceDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('roles') roles: string[],
  ) {
    const space = await this.prisma.space.findUnique({ where: { id } });
    if (!space) throw new NotFoundException('Space not found');
    const isAdmin = canSeeAll(roles);
    if (!isAdmin && space.hostId !== userId) throw new ForbiddenException();

    return this.prisma.space.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.capacity !== undefined && { capacity: Number(dto.capacity) }),
        ...(dto.hourlyRate !== undefined && { hourlyRate: Number(dto.hourlyRate) }),
        ...(dto.dailyRate !== undefined && { dailyRate: Number(dto.dailyRate) }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
    });
  }
}
