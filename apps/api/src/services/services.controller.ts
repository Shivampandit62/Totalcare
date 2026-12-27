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
import { IsArray, IsBoolean, IsInt, IsNumber, IsOptional, IsString, Length, Max, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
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

class UpdateProviderProfileDto {
  @IsOptional()
  @IsString()
  @Length(2, 120)
  displayName?: string;

  @IsOptional()
  @IsString()
  @Length(0, 160)
  headline?: string;

  @IsOptional()
  @IsString()
  @Length(0, 2000)
  bio?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(60)
  @Type(() => Number)
  yearsExp?: number;

  @IsOptional()
  @IsString()
  @Length(0, 120)
  city?: string;

  @IsOptional()
  @IsString()
  @Length(0, 300)
  address?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  lat?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  lng?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  categoryIds?: string[];
}

class AvailabilitySlotDto {
  @IsInt()
  @Min(0)
  @Max(6)
  @Type(() => Number)
  weekday!: number;

  @IsString()
  startTime!: string;

  @IsString()
  endTime!: string;
}

class UpdateAvailabilityDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AvailabilitySlotDto)
  slots!: AvailabilitySlotDto[];
}

class ReplyReviewDto {
  @IsString()
  @Length(2, 1000)
  reply!: string;
}

class UpdateCategoryDto {
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  @Length(2, 120)
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;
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

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

@Controller('services')
export class ServicesController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get('categories')
  async categories() {
    const items = await this.prisma.serviceCategory.findMany({
      where: {
        isActive: true,
        OR: [{ parentId: null }, { parent: { isActive: true } }],
      },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        parent: { select: { id: true, name: true, slug: true } },
        _count: {
          select: {
            services: { where: { isActive: true } },
            children: { where: { isActive: true } },
          },
        },
      },
    });
    return { items };
  }

  @Get('categories/admin')
  @Roles('SUPER_ADMIN', 'ORG_ADMIN')
  async adminCategories() {
    const items = await this.prisma.serviceCategory.findMany({
      where: { parentId: null },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        _count: { select: { services: true } },
        children: {
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
          include: { _count: { select: { services: true } } },
        },
      },
    });
    return { items };
  }

  @Patch('categories/:id')
  @Roles('SUPER_ADMIN', 'ORG_ADMIN')
  async updateCategory(
    @Param('id') id: string,
    @Body() dto: UpdateCategoryDto,
    @CurrentUser('id') actorId: string,
  ) {
    const cat = await this.prisma.serviceCategory.findUnique({ where: { id } });
    if (!cat) throw new NotFoundException('Category not found');

    const updated = await this.prisma.serviceCategory.update({
      where: { id },
      data: {
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
      },
      include: {
        _count: { select: { services: true } },
        children: {
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
          include: { _count: { select: { services: true } } },
        },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId,
        action: dto.isActive === undefined ? 'CATEGORY_UPDATED' : dto.isActive ? 'CATEGORY_SHOWN' : 'CATEGORY_HIDDEN',
        entity: 'ServiceCategory',
        entityId: id,
        metadata: { name: cat.name, isActive: updated.isActive },
      },
    });

    return updated;
  }

  @Public()
  @Get()
  async findAll(@Query() query: Record<string, string>) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
    const andConditions: Record<string, unknown>[] = [
      {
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
    ];
    if (query.categoryId) {
      andConditions.push({
        OR: [
          { categoryId: query.categoryId },
          { category: { parentId: query.categoryId, isActive: true } },
        ],
      });
    }
    if (query.search) {
      andConditions.push({
        OR: [
          { title: { contains: query.search, mode: 'insensitive' as const } },
          { description: { contains: query.search, mode: 'insensitive' as const } },
          { category: { name: { contains: query.search, mode: 'insensitive' as const } } },
          { category: { slug: { contains: query.search, mode: 'insensitive' as const } } },
        ],
      });
    }
    const where = {
      isActive: true,
      AND: andConditions,
      ...(query.featured === 'true' ? { isFeatured: true } : {}),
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

  @Get('provider/me')
  @Roles('PROVIDER', 'STAFF', 'ORG_ADMIN', 'SUPER_ADMIN')
  async getMyProviderProfile(@CurrentUser('id') userId: string) {
    let profile = await this.prisma.providerProfile.findUnique({
      where: { userId },
      include: {
        availability: { orderBy: [{ weekday: 'asc' }, { startTime: 'asc' }] },
        _count: { select: { bookings: true, services: true } },
      },
    });
    if (!profile) {
      const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
      profile = await this.prisma.providerProfile.create({
        data: { userId, displayName: user.name },
        include: {
          availability: { orderBy: [{ weekday: 'asc' }, { startTime: 'asc' }] },
          _count: { select: { bookings: true, services: true } },
        },
      });
    }
    return profile;
  }

  @Patch('provider/me')
  @Roles('PROVIDER', 'STAFF', 'ORG_ADMIN', 'SUPER_ADMIN')
  async updateMyProviderProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateProviderProfileDto,
  ) {
    let profile = await this.prisma.providerProfile.findUnique({ where: { userId } });
    if (!profile) {
      const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
      profile = await this.prisma.providerProfile.create({
        data: { userId, displayName: dto.displayName?.trim() || user.name },
      });
    }
    return this.prisma.providerProfile.update({
      where: { id: profile.id },
      data: {
        ...(dto.displayName !== undefined && { displayName: dto.displayName.trim() }),
        ...(dto.headline !== undefined && { headline: dto.headline.trim() || null }),
        ...(dto.bio !== undefined && { bio: dto.bio.trim() || null }),
        ...(dto.yearsExp !== undefined && { yearsExp: dto.yearsExp }),
        ...(dto.city !== undefined && { city: dto.city.trim() || null }),
        ...(dto.address !== undefined && { address: dto.address.trim() || null }),
        ...(dto.lat !== undefined && { lat: dto.lat }),
        ...(dto.lng !== undefined && { lng: dto.lng }),
        ...(dto.categoryIds !== undefined && {
          categoryIds: [...new Set(dto.categoryIds.map((id) => id.trim()).filter(Boolean))],
        }),
      },
      include: {
        availability: { orderBy: [{ weekday: 'asc' }, { startTime: 'asc' }] },
        _count: { select: { bookings: true, services: true } },
      },
    });
  }

  @Patch('provider/me/availability')
  @Roles('PROVIDER', 'STAFF', 'ORG_ADMIN', 'SUPER_ADMIN')
  async updateMyAvailability(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateAvailabilityDto,
  ) {
    let profile = await this.prisma.providerProfile.findUnique({ where: { userId } });
    if (!profile) {
      const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
      profile = await this.prisma.providerProfile.create({
        data: { userId, displayName: user.name },
      });
    }
    const cleanSlots = (dto.slots || [])
      .filter((s) => /^\d{2}:\d{2}$/.test(s.startTime) && /^\d{2}:\d{2}$/.test(s.endTime) && s.endTime > s.startTime)
      .slice(0, 14);

    await this.prisma.$transaction(async (tx) => {
      await tx.providerAvailability.deleteMany({ where: { providerProfileId: profile.id } });
      if (cleanSlots.length > 0) {
        await tx.providerAvailability.createMany({
          data: cleanSlots.map((s) => ({
            providerProfileId: profile.id,
            weekday: s.weekday,
            startTime: s.startTime,
            endTime: s.endTime,
          })),
        });
      }
    });

    const items = await this.prisma.providerAvailability.findMany({
      where: { providerProfileId: profile.id },
      orderBy: [{ weekday: 'asc' }, { startTime: 'asc' }],
    });
    return { items };
  }

  @Get('provider/me/reviews')
  @Roles('PROVIDER', 'STAFF', 'ORG_ADMIN', 'SUPER_ADMIN')
  async getMyProviderReviews(@CurrentUser('id') userId: string) {
    const profile = await this.prisma.providerProfile.findUnique({ where: { userId } });
    if (!profile) {
      return { items: [], ratingAvg: 0, ratingCount: 0 };
    }
    const items = await this.prisma.review.findMany({
      where: {
        service: { providerProfileId: profile.id },
      },
      orderBy: { createdAt: 'desc' },
      include: {
        author: { select: { id: true, name: true } },
        service: { select: { id: true, title: true, slug: true } },
      },
    });
    return {
      items,
      ratingAvg: profile.ratingAvg,
      ratingCount: profile.ratingCount,
    };
  }

  @Patch('provider/me/reviews/:reviewId/reply')
  @Roles('PROVIDER', 'STAFF', 'ORG_ADMIN', 'SUPER_ADMIN')
  async replyToReview(
    @Param('reviewId') reviewId: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('roles') roles: string[],
    @Body() dto: ReplyReviewDto,
  ) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
      include: { service: { include: { providerProfile: true } } },
    });
    if (!review) throw new NotFoundException('Review not found');
    const isAdmin = roles.includes('SUPER_ADMIN') || roles.includes('ORG_ADMIN');
    if (!isAdmin && review.service?.providerProfile?.userId !== userId) {
      throw new ForbiddenException('Not your review');
    }
    return this.prisma.review.update({
      where: { id: reviewId },
      data: { reply: dto.reply.trim() },
      include: {
        author: { select: { id: true, name: true } },
        service: { select: { id: true, title: true, slug: true } },
      },
    });
  }

  @Get('mine')
  @Roles('PROVIDER', 'ORG_ADMIN', 'SUPER_ADMIN')
  async mine(@CurrentUser('id') userId: string) {
    const profile = await this.prisma.providerProfile.findUnique({ where: { userId } });
    if (!profile) {
      return { items: [], total: 0, page: 1, limit: 100, totalPages: 0 };
    }
    const items = await this.prisma.service.findMany({
      where: { providerProfileId: profile.id },
      orderBy: { createdAt: 'desc' },
      include: {
        category: true,
        providerProfile: {
          include: { user: { select: { id: true, name: true, avatarUrl: true } } },
        },
      },
    });
    return { items, total: items.length, page: 1, limit: 100, totalPages: 1 };
  }

  @Public()
  @Get(':id/providers')
  async nearbyProviders(
    @Param('id') id: string,
    @Query('lat') latParam?: string,
    @Query('lng') lngParam?: string,
  ) {
    const service = await this.prisma.service.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
            parentId: true,
            parent: { select: { id: true, name: true, slug: true } },
          },
        },
        reviews: {
          where: { isApproved: true },
          include: { author: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });
    if (!service) throw new NotFoundException('Service not found');

    const radiusSetting = await this.prisma.setting.findUnique({
      where: { key: 'booking.searchRadiusKm' },
    });
    const rawRadius = Number(radiusSetting?.value);
    const radiusKm = Number.isFinite(rawRadius) && rawRadius > 0 ? rawRadius : 10;

    // Default customer coordinates: Andheri, Mumbai
    const customerLat = Number.isFinite(Number(latParam)) && latParam ? Number(latParam) : 19.1136;
    const customerLng = Number.isFinite(Number(lngParam)) && lngParam ? Number(lngParam) : 72.8697;

    // STRICT category matching: only show providers whose selected categoryIds
    // (or own service category) match this service's category or parent category.
    const matchCategoryIds = [
      service.categoryId,
      service.category?.parentId,
    ].filter((x): x is string => Boolean(x));

    const profiles = await this.prisma.providerProfile.findMany({
      where: {
        user: { isActive: true },
        ...(matchCategoryIds.length > 0
          ? {
              OR: [
                { categoryIds: { hasSome: matchCategoryIds } },
                {
                  AND: [
                    { categoryIds: { isEmpty: true } },
                    {
                      services: {
                        some: {
                          isActive: true,
                          OR: [
                            { categoryId: { in: matchCategoryIds } },
                            { category: { parentId: { in: matchCategoryIds } } },
                          ],
                        },
                      },
                    },
                  ],
                },
              ],
            }
          : {}),
      },
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
        _count: { select: { bookings: true, services: true } },
        services: {
          take: 3,
          include: {
            reviews: {
              where: { isApproved: true },
              include: { author: { select: { id: true, name: true } } },
              orderBy: { createdAt: 'desc' },
              take: 4,
            },
          },
        },
      },
    });

    const allAssignedCatIds = [...new Set(profiles.flatMap((p) => p.categoryIds || []))];
    const catLookup =
      allAssignedCatIds.length > 0
        ? await this.prisma.serviceCategory.findMany({
            where: { id: { in: allAssignedCatIds } },
            select: { id: true, name: true, slug: true },
          })
        : [];
    const catMap = new Map(catLookup.map((c) => [c.id, c]));

    const providers = profiles
      .map((p) => {
        const hasCoords = typeof p.lat === 'number' && typeof p.lng === 'number';
        const distanceKm = hasCoords
          ? haversineKm(customerLat, customerLng, p.lat as number, p.lng as number)
          : 2.5;
        const providerReviews = p.services.flatMap((s) => s.reviews).slice(0, 5);
        const reviews =
          providerReviews.length > 0 ? providerReviews : service.reviews.slice(0, 4);

        return {
          id: p.id,
          displayName: p.displayName,
          headline: p.headline,
          bio: p.bio,
          yearsExp: p.yearsExp,
          verified: !!p.verifiedAt,
          city: p.city,
          address: p.address,
          ratingAvg: p.ratingAvg,
          ratingCount: p.ratingCount,
          completedJobs: p._count.bookings,
          servicesCount: p._count.services,
          avatarUrl: p.user?.avatarUrl ?? null,
          distanceKm,
          categories: (p.categoryIds || [])
            .map((cid) => catMap.get(cid))
            .filter((c): c is { id: string; name: string; slug: string } => Boolean(c)),
          reviews: reviews.map((r) => ({
            id: r.id,
            rating: r.rating,
            comment: r.comment,
            reply: r.reply,
            createdAt: r.createdAt,
            authorName: r.author?.name || 'Verified Customer',
          })),
        };
      })
      .filter((p) => p.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm || b.ratingAvg - a.ratingAvg);

    return {
      radiusKm,
      center: { lat: customerLat, lng: customerLng },
      category: service.category
        ? {
            id: service.category.id,
            name: service.category.parent?.name || service.category.name,
            slug: service.category.parent?.slug || service.category.slug,
          }
        : null,
      providers,
    };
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
