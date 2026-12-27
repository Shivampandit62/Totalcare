import {
  Body,
  Controller,
  Delete,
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
import { Public } from '../auth/public.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';

class CreateServiceDto {
  @IsString()
  @Length(3, 200)
  title!: string;

  @IsString()
  @Length(10, 5000)
  description!: string;

  @IsString()
  basePrice!: string;

  @IsOptional()
  @IsString()
  priceUnit?: string;

  @IsOptional()
  @IsString()
  categoryId?: string;

  @IsOptional()
  durationMinutes?: number;

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;
}

class UpdateServiceDto {
  @IsOptional()
  @IsString()
  @Length(3, 200)
  title?: string;

  @IsOptional()
  @IsString()
  @Length(10, 5000)
  description?: string;

  @IsOptional()
  basePrice?: string;

  @IsOptional()
  @IsString()
  priceUnit?: string;

  @IsOptional()
  @IsString()
  categoryId?: string;

  @IsOptional()
  durationMinutes?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'service'
  );
}

@Controller('services')
export class ServicesController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get('categories')
  async categories() {
    const items = await this.prisma.serviceCategory.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { services: true } } },
    });
    return { items };
  }

  @Public()
  @Get()
  async findAll(@Query() query: Record<string, string>) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
    const where = {
      isActive: true,
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.featured === 'true' ? { isFeatured: true } : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: 'insensitive' as const } },
              { description: { contains: query.search, mode: 'insensitive' as const } },
              { category: { name: { contains: query.search, mode: 'insensitive' as const } } },
              { category: { slug: { contains: query.search, mode: 'insensitive' as const } } },
            ],
          }
        : {}),
      ...(query.providerProfileId ? { providerProfileId: query.providerProfileId } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.service.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          category: true,
          providerProfile: {
            include: { user: { select: { name: true, avatarUrl: true } } },
          },
        },
      }),
      this.prisma.service.count({ where }),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  @Public()
  @Get(':id')
  async findOne(@Param('id') id: string) {
    const service = await this.prisma.service.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: {
        category: true,
        providerProfile: {
          include: { user: { select: { id: true, name: true, avatarUrl: true } } },
        },
        reviews: {
          where: { isApproved: true },
          include: { author: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });
    if (!service) throw new NotFoundException('Service not found');
    return service;
  }

  @Post()
  @Roles('PROVIDER', 'ORG_ADMIN', 'SUPER_ADMIN')
  async create(@Body() dto: CreateServiceDto, @CurrentUser('id') userId: string) {
    let profile = await this.prisma.providerProfile.findUnique({ where: { userId } });
    if (!profile) {
      const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
      profile = await this.prisma.providerProfile.create({
        data: { userId, displayName: user.name },
      });
    }

    const baseSlug = slugify(dto.title);
    let slug = baseSlug;
    let n = 2;
    while (await this.prisma.service.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${n++}`;
    }

    return this.prisma.service.create({
      data: {
        title: dto.title,
        slug,
        description: dto.description,
        basePrice: dto.basePrice,
        priceUnit: dto.priceUnit || 'fixed',
        durationMinutes: dto.durationMinutes ?? null,
        categoryId: dto.categoryId ?? null,
        isFeatured: dto.isFeatured ?? false,
        providerProfileId: profile.id,
      },
      include: { category: true },
    });
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateServiceDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('roles') roles: string[],
  ) {
    const service = await this.prisma.service.findUnique({ where: { id } });
    if (!service) throw new NotFoundException('Service not found');

    const isAdmin = roles.includes('SUPER_ADMIN') || roles.includes('ORG_ADMIN');
    if (!isAdmin) {
      const profile = await this.prisma.providerProfile.findUnique({ where: { userId } });
      if (!profile || service.providerProfileId !== profile.id) {
        throw new ForbiddenException('Not your service');
      }
    }

    return this.prisma.service.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.basePrice !== undefined && { basePrice: dto.basePrice }),
        ...(dto.priceUnit !== undefined && { priceUnit: dto.priceUnit }),
        ...(dto.categoryId !== undefined && { categoryId: dto.categoryId }),
        ...(dto.durationMinutes !== undefined && { durationMinutes: dto.durationMinutes }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        ...(dto.isFeatured !== undefined && { isFeatured: dto.isFeatured }),
      },
      include: { category: true },
    });
  }

  @Delete(':id')
  async remove(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('roles') roles: string[],
  ) {
    const service = await this.prisma.service.findUnique({ where: { id } });
    if (!service) throw new NotFoundException('Service not found');

    const isAdmin = roles.includes('SUPER_ADMIN') || roles.includes('ORG_ADMIN');
    if (!isAdmin) {
      const profile = await this.prisma.providerProfile.findUnique({ where: { userId } });
      if (!profile || service.providerProfileId !== profile.id) {
        throw new ForbiddenException('Not your service');
      }
    }

    const bookings = await this.prisma.booking.count({
      where: { serviceId: id, status: { notIn: ['CANCELLED', 'REFUNDED'] } },
    });
    if (bookings > 0) {
      await this.prisma.service.update({ where: { id }, data: { isActive: false } });
      return { ok: true, deactivated: true, reason: 'active bookings exist' };
    }

    await this.prisma.service.delete({ where: { id } });
    return { ok: true };
  }
}
