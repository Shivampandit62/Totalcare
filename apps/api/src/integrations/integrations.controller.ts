import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { IsBoolean, IsOptional, IsObject } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { Roles } from '../auth/roles.decorator';

class UpdateIntegrationDto {
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsObject()
  config?: Record<string, unknown>;
}

function mask(integration: {
  id: string;
  provider: string;
  label: string;
  isActive: boolean;
  lastSyncAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  credentials: unknown;
  config?: unknown;
}) {
  const hasCredentials = Boolean(
    integration.credentials && Object.keys(integration.credentials as object).length > 0,
  );
  return {
    id: integration.id,
    provider: integration.provider,
    label: integration.label,
    isActive: integration.isActive,
    lastSyncAt: integration.lastSyncAt,
    createdAt: integration.createdAt,
    updatedAt: integration.updatedAt,
    hasCredentials,
  };
}

@Controller('integrations')
export class IntegrationsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async findAll() {
    const items = await this.prisma.integration.findMany({ orderBy: { provider: 'asc' } });
    return { items: items.map((i) => mask(i)) };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const item = await this.prisma.integration.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('Integration not found');
    return mask(item);
  }

  @Patch(':id')
  @Roles('SUPER_ADMIN', 'ORG_ADMIN')
  async update(@Param('id') id: string, @Body() dto: UpdateIntegrationDto) {
    const item = await this.prisma.integration.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('Integration not found');
    const updated = await this.prisma.integration.update({
      where: { id },
      data: {
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        ...(dto.config !== undefined && { config: dto.config as never }),
      },
    });
    return mask(updated);
  }

  @Post(':id/test')
  @Roles('SUPER_ADMIN', 'ORG_ADMIN')
  async test(@Param('id') id: string) {
    const item = await this.prisma.integration.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('Integration not found');

    const hasCredentials = Boolean(
      item.credentials && Object.keys(item.credentials as object).length > 0,
    );
    if (!item.isActive) {
      return { ok: false, reason: 'Integration is disabled' };
    }
    if (!hasCredentials) {
      return { ok: false, reason: 'No credentials configured' };
    }
    // Honest fallback: no live provider calls without verified credentials.
    return {
      ok: false,
      reason: 'Provider credentials present but live connection not configured in this environment',
      provider: item.provider,
    };
  }
}
