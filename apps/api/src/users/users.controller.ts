import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Query,
} from '@nestjs/common';
import { IsBoolean, IsOptional, IsString, Length } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { CurrentUser } from '../auth/current-user.decorator';

class UpdateUserDto {
  @IsOptional()
  @IsString()
  @Length(2, 120)
  name?: string;

  @IsOptional()
  @IsString()
  @Length(8, 20)
  phone?: string;

  @IsOptional()
  @IsString()
  avatarUrl?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

const USER_SELECT = {
  id: true,
  email: true,
  name: true,
  phone: true,
  avatarUrl: true,
  emailVerified: true,
  isActive: true,
  lastLoginAt: true,
  organizationId: true,
  createdAt: true,
  updatedAt: true,
  roles: { include: { role: true } },
} as const;

type UserWithRoles = {
  roles: { role: { name: string } }[];
};

function serialize(user: UserWithRoles) {
  const { roles, ...rest } = user as UserWithRoles & Record<string, unknown>;
  return { ...rest, roles: roles.map((r) => r.role.name) };
}

@Controller('users')
export class UsersController {
  constructor(private readonly prisma: PrismaService) {}

  private isAdmin(roles: string[]) {
    return roles.includes('SUPER_ADMIN') || roles.includes('ORG_ADMIN');
  }

  @Get()
  async findAll(
    @Query() query: Record<string, string>,
    @CurrentUser('roles') roles: string[],
  ) {
    if (!this.isAdmin(roles)) throw new ForbiddenException('Admin access required');
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
    const q = query.search?.trim();
    const where = q
      ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' as const } },
            { email: { contains: q, mode: 'insensitive' as const } },
          ],
        }
      : undefined;
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: USER_SELECT,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ]);
    return {
      items: items.map(serialize),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @CurrentUser('id') me: string, @CurrentUser('roles') roles: string[]) {
    if (id !== me && !this.isAdmin(roles)) throw new ForbiddenException();
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: USER_SELECT,
    });
    return user ? serialize(user) : null;
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser('id') me: string,
    @CurrentUser('roles') roles: string[],
  ) {
    if (id !== me && !this.isAdmin(roles)) throw new ForbiddenException();
    if (dto.isActive !== undefined && !this.isAdmin(roles)) {
      throw new ForbiddenException('Admin access required to change active status');
    }
    if (dto.isActive === false && id === me) {
      throw new ForbiddenException('You cannot suspend your own admin account');
    }
    const user = await this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.phone !== undefined && { phone: dto.phone }),
        ...(dto.avatarUrl !== undefined && { avatarUrl: dto.avatarUrl }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
      select: USER_SELECT,
    });
    return serialize(user);
  }

  @Delete(':id')
  async remove(
    @Param('id') id: string,
    @CurrentUser('roles') roles: string[],
  ) {
    if (!roles.includes('SUPER_ADMIN')) throw new ForbiddenException('Super admin only');
    await this.prisma.user.delete({ where: { id } });
    return { ok: true };
  }
}
