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
import { IsArray, IsOptional, IsString, Length } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { CurrentUser } from '../auth/current-user.decorator';

class CreateConversationDto {
  @IsArray()
  @IsString({ each: true })
  participantIds!: string[];

  @IsOptional()
  @IsString()
  @Length(1, 5000)
  firstMessage?: string;
}

class SendMessageDto {
  @IsString()
  @Length(1, 5000)
  body!: string;
}

@Controller('conversations')
export class MessagingController {
  constructor(private readonly prisma: PrismaService) {}

  private async requireParticipant(conversationId: string, userId: string) {
    const p = await this.prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId } },
    });
    if (!p) throw new ForbiddenException('Not a participant');
    return p;
  }

  @Get()
  async findAll(@Query() query: Record<string, string>, @CurrentUser('id') userId: string) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(query.limit || 20)));
    const where = { participants: { some: { userId } } };
    const [items, total] = await Promise.all([
      this.prisma.conversation.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { lastMessageAt: 'desc' },
        include: {
          participants: {
            include: { user: { select: { id: true, name: true, avatarUrl: true } } },
          },
          messages: { orderBy: { createdAt: 'desc' }, take: 1 },
        },
      }),
      this.prisma.conversation.count({ where }),
    ]);
    const mapped = items.map((c) => ({
      ...c,
      participants: c.participants
        .filter((p) => p.userId !== userId)
        .map((p) => p.user),
      lastMessage: c.messages[0] ?? null,
      messages: undefined,
    }));
    return { items: mapped, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  @Post()
  async create(@Body() dto: CreateConversationDto, @CurrentUser('id') userId: string) {
    const ids = [...new Set([userId, ...dto.participantIds])].filter((id) => id !== userId);
    if (ids.length === 0) throw new BadRequestException('At least one other participant required');

    const users = await this.prisma.user.findMany({ where: { id: { in: ids } } });
    if (users.length !== ids.length) throw new BadRequestException('Unknown participant');

    return this.prisma.$transaction(async (tx) => {
      const convo = await tx.conversation.create({
        data: {
          participants: {
            create: [userId, ...ids].map((id) => ({ userId: id })),
          },
          ...(dto.firstMessage
            ? { messages: { create: { senderId: userId, body: dto.firstMessage } } }
            : {}),
          lastMessageAt: dto.firstMessage ? new Date() : null,
        },
        include: {
          participants: { include: { user: { select: { id: true, name: true } } } },
          messages: { take: 1 },
        },
      });
      return convo;
    });
  }

  @Get(':id/messages')
  async messages(
    @Param('id') id: string,
    @Query() query: Record<string, string>,
    @CurrentUser('id') userId: string,
  ) {
    await this.requireParticipant(id, userId);
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 50)));
    const where = { conversationId: id };
    const [items, total] = await Promise.all([
      this.prisma.message.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { sender: { select: { id: true, name: true, avatarUrl: true } } },
      }),
      this.prisma.message.count({ where }),
    ]);
    return { items: items.reverse(), total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  @Post(':id/messages')
  async send(@Param('id') id: string, @Body() dto: SendMessageDto, @CurrentUser('id') userId: string) {
    await this.requireParticipant(id, userId);
    const message = await this.prisma.$transaction(async (tx) => {
      const m = await tx.message.create({
        data: { conversationId: id, senderId: userId, body: dto.body },
        include: { sender: { select: { id: true, name: true } } },
      });
      await tx.conversation.update({
        where: { id },
        data: { lastMessageAt: new Date() },
      });
      const others = await tx.conversationParticipant.findMany({
        where: { conversationId: id, userId: { not: userId } },
      });
      for (const other of others) {
        await tx.notification.create({
          data: {
            userId: other.userId,
            title: 'New message',
            body: dto.body.slice(0, 120),
            data: { conversationId: id },
          },
        });
      }
      return m;
    });
    return message;
  }

  @Post(':id/read')
  async markRead(@Param('id') id: string, @CurrentUser('id') userId: string) {
    await this.requireParticipant(id, userId);
    await this.prisma.conversationParticipant.update({
      where: { conversationId_userId: { conversationId: id, userId } },
      data: { lastReadAt: new Date() },
    });
    return { ok: true };
  }
}
