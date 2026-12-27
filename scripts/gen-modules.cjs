const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', 'apps', 'api', 'src');

const modules = [
  { name: 'Auth', route: 'auth', model: 'user', routes: ['GET /auth/me'] },
  { name: 'Users', route: 'users', model: 'user', routes: ['GET /users', 'GET /users/:id', 'PATCH /users/:id', 'DELETE /users/:id'] },
  { name: 'Services', route: 'services', model: 'service', routes: ['GET /services', 'GET /services/:id', 'POST /services', 'PATCH /services/:id', 'DELETE /services/:id'] },
  { name: 'Bookings', route: 'bookings', model: 'booking', routes: ['GET /bookings', 'GET /bookings/:id', 'POST /bookings', 'PATCH /bookings/:id', 'DELETE /bookings/:id'] },
  { name: 'Quotes', route: 'quotes', model: 'quote', routes: ['GET /quotes', 'GET /quotes/:id', 'POST /quotes', 'PATCH /quotes/:id', 'DELETE /quotes/:id'] },
  { name: 'Payments', route: 'payments', model: 'payment', routes: ['GET /payments', 'GET /payments/:id', 'PATCH /payments/:id'] },
  { name: 'Spaces', route: 'spaces', model: 'space', routes: ['GET /spaces', 'GET /spaces/:id', 'POST /spaces', 'PATCH /spaces/:id', 'DELETE /spaces/:id'] },
  { name: 'Events', route: 'events', model: 'event', routes: ['GET /events', 'GET /events/:id', 'POST /events', 'PATCH /events/:id', 'DELETE /events/:id'] },
  { name: 'Orders', route: 'orders', model: 'order', routes: ['GET /orders', 'GET /orders/:id', 'POST /orders', 'PATCH /orders/:id', 'DELETE /orders/:id'] },
  { name: 'Tickets', route: 'tickets', model: 'ticket', routes: ['GET /tickets', 'GET /tickets/:id', 'POST /tickets', 'PATCH /tickets/:id', 'DELETE /tickets/:id'] },
  { name: 'Messaging', route: 'conversations', model: 'conversation', routes: ['GET /conversations', 'GET /conversations/:id', 'POST /conversations', 'PATCH /conversations/:id', 'DELETE /conversations/:id'] },
  { name: 'Notifications', route: 'notifications', model: 'notification', routes: ['GET /notifications', 'GET /notifications/:id', 'PATCH /notifications/:id', 'DELETE /notifications/:id'] },
  { name: 'Integrations', route: 'integrations', model: 'integration', routes: ['GET /integrations', 'GET /integrations/:id', 'POST /integrations', 'PATCH /integrations/:id', 'DELETE /integrations/:id'] },
  { name: 'Admin', route: 'admin', model: 'auditLog', routes: ['GET /admin/audit-logs', 'GET /admin/audit-logs/:id', 'POST /admin/audit-logs', 'PATCH /admin/audit-logs/:id', 'DELETE /admin/audit-logs/:id'] },
];

const snake = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

for (const m of modules) {
  const dir = path.join(root, snake(m.name));
  fs.mkdirSync(dir, { recursive: true });

  const methodFor = (verb, route) => {
    const isId = route.endsWith(':id');
    if (verb === 'GET' && !isId) return 'findAll';
    if (verb === 'GET' && isId) return 'findOne';
    if (verb === 'POST') return 'create';
    if (verb === 'PATCH') return 'update';
    if (verb === 'DELETE') return 'remove';
    return null;
  };

  const methods = m.routes
    .map((r) => {
      const [verb, route] = r.split(' ');
      const method = methodFor(verb, route);
      if (!method) return '';
      if (method === 'findAll') {
        return `
  @Get()
  async findAll(@Query() query: Record<string, string>) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
    const [items, total] = await Promise.all([
      this.prisma.${m.model}.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.${m.model}.count(),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }`;
      }
      if (method === 'findOne') {
        return `
  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.prisma.${m.model}.findUnique({ where: { id } });
  }`;
      }
      if (method === 'create') {
        return `
  @Post()
  async create(@Body() body: Record<string, unknown>) {
    return this.prisma.${m.model}.create({ data: body as never });
  }`;
      }
      if (method === 'update') {
        return `
  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: Record<string, unknown>) {
    return this.prisma.${m.model}.update({ where: { id }, data: body as never });
  }`;
      }
      if (method === 'remove') {
        return `
  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.prisma.${m.model}.delete({ where: { id } });
  }`;
      }
      return '';
    })
    .join('\n');

  const controller = `import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('${m.route}')
export class ${m.name}Controller {
  constructor(private readonly prisma: PrismaService) {}
${methods}
}
`;

  const moduleFile = `import { Module } from '@nestjs/common';
import { ${m.name}Controller } from './${snake(m.name)}.controller';

@Module({
  controllers: [${m.name}Controller],
})
export class ${m.name}Module {}
`;
  fs.writeFileSync(path.join(dir, `${snake(m.name)}.controller.ts`), controller);
  fs.writeFileSync(path.join(dir, `${snake(m.name)}.module.ts`), moduleFile);
  console.log('created', snake(m.name));
}
console.log('done');
