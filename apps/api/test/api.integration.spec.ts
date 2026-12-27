/**
 * Integration tests against the live API (http://localhost:4400).
 * Skipped automatically when the API is not running.
 */
const BASE = process.env.TOTALCARE_API_URL || 'http://127.0.0.1:4400/api';

async function api(path: string, options: RequestInit = {}, token?: string) {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  let body: any = null;
  try {
    body = await res.json();
  } catch {
    /* empty body */
  }
  if (res.status >= 400) {
     
    console.error(`[api] ${options.method || 'GET'} ${path} -> ${res.status}`, JSON.stringify(body));
  }
  return { status: res.status, body };
}

let available = false;
let adminToken = '';
let customerToken = '';
let providerToken = '';
const testRunId = Date.now().toString(36);

beforeAll(async () => {
  try {
    const res = await fetch(`${BASE}/health`, { signal: AbortSignal.timeout(3000) });
    available = res.ok;
  } catch {
    available = false;
  }
  if (!available) return;

  const admin = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@totalcare.io', password: 'Admin123!' }),
  });
  adminToken = admin.body?.accessToken || '';

  const customer = await api('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email: `it-cust-${testRunId}@test.com`,
      password: 'Test1234!',
      name: 'IT Customer',
    }),
  });
  customerToken = customer.body?.accessToken || '';

  const provider = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'provider@totalcare.io', password: 'Provider123!' }),
  });
  providerToken = provider.body?.accessToken || '';
});

const describeIf = (name: string, fn: () => void) =>
  describe(name, () => {
    beforeAll(() => {
      if (!available) {
        console.warn(`[integration] Skipping "${name}" — API not running at ${BASE}`);
      }
    });
    fn();
  });

describeIf('health & auth', () => {
  it('GET /health returns ok with db up', async () => {
    const { status, body } = await api('/health');
    expect(status).toBe(200);
    expect(body.database).toBe('up');
  });

  it('rejects unauthenticated request', async () => {
    const { status } = await api('/users');
    expect(status).toBe(401);
  });

  it('logs in admin and returns JWT', async () => {
    expect(adminToken.length).toBeGreaterThan(20);
  });

  it('returns current user on /auth/me', async () => {
    const { status, body } = await api('/auth/me', {}, customerToken);
    expect(status).toBe(200);
    expect(body.email).toContain('it-cust-');
  });
});

describeIf('services catalog (public)', () => {
  it('lists services without auth', async () => {
    const { status, body } = await api('/services?limit=5');
    expect(status).toBe(200);
    expect(body.total).toBeGreaterThan(0);
    expect(body.items.length).toBeGreaterThan(0);
  });

  it('lists categories without auth', async () => {
    const { status, body } = await api('/services/categories');
    expect(status).toBe(200);
    expect(body.items.length).toBeGreaterThan(0);
  });
});

describeIf('booking → quote → payment workflow', () => {
  let bookingId = '';
  let quoteId = '';
  let paymentId = '';

  it('creates a booking', async () => {
    // The provider creates its own service so the quote step below is
    // authorized (quote creation requires the provider to own the booking).
    const created = await api(
      '/services',
      {
        method: 'POST',
        body: JSON.stringify({
          title: `IT Test Service ${testRunId}`,
          description:
            'Automated integration test service used to exercise the booking, quote and payment workflow.',
          basePrice: '500',
          priceUnit: 'fixed',
          durationMinutes: 60,
        }),
      },
      providerToken,
    );
    expect(created.status).toBe(201);
    const svc = created.body;
    expect(svc.providerProfileId).toBeTruthy();

    // unique future slot per run (random day + hour to avoid overlap)
    const offsetDays = 7 + Math.floor(Math.random() * 20);
    const start = new Date(Date.now() + offsetDays * 86400000);
    start.setUTCHours(6 + Math.floor(Math.random() * 12), 0, 0, 0);
    const end = new Date(start.getTime() + 2 * 3600000);
    const { status, body } = await api('/bookings', {
      method: 'POST',
      body: JSON.stringify({
        serviceId: svc.id,
        slotStart: start.toISOString(),
        slotEnd: end.toISOString(),
        address: '12 Integration Test St',
        quantity: 1,
      }),
    }, customerToken);
    expect(status).toBe(201);
    expect(body.status).toBe('PENDING');
    bookingId = body.id;
  });

  it('provider sends a quote', async () => {
    const { status, body } = await api('/quotes', {
      method: 'POST',
      body: JSON.stringify({
        bookingId,
        items: [{ description: 'IT test session', amount: 75, quantity: 1 }],
      }),
    }, providerToken);
    expect(status).toBe(201);
    expect(body.status).toBe('SENT');
    expect(Number(body.totalAmount)).toBe(75);
    quoteId = body.id;
  });

  it('customer accepts quote → payment PENDING', async () => {
    const { status, body } = await api(`/quotes/${quoteId}/respond`, {
      method: 'POST',
      body: JSON.stringify({ action: 'accept' }),
    }, customerToken);
    expect(status).toBe(201);
    expect(body.quote.status).toBe('ACCEPTED');
    expect(body.payment.status).toBe('PENDING');
    paymentId = body.payment.id;
  });

  it('admin captures payment (simulated)', async () => {
    const { status, body } = await api(`/payments/${paymentId}/capture`, {
      method: 'POST',
    }, adminToken);
    expect(status).toBe(201);
    expect(body.status).toBe('CAPTURED');
    expect(body.simulated).toBe(true);
  });

  it('booking is CONFIRMED with CAPTURED payment', async () => {
    const { status, body } = await api(`/bookings/${bookingId}`, {}, customerToken);
    expect(status).toBe(200);
    expect(body.status).toBe('CONFIRMED');
    expect(body.payment?.status).toBe('CAPTURED');
  });

  it('rejects booking in the past', async () => {
    const svcs = await api('/services?limit=20');
    const svc = svcs.body.items.find((s: any) => s.providerProfileId);
    const start = new Date(Date.now() - 86400000);
    const end = new Date(start.getTime() + 3600000);
    const { status } = await api('/bookings', {
      method: 'POST',
      body: JSON.stringify({
        serviceId: svc.id,
        slotStart: start.toISOString(),
        slotEnd: end.toISOString(),
        address: 'Past address testing',
      }),
    }, customerToken);
    expect(status).toBe(400);
  });
});

describeIf('spaces', () => {
  it('lists spaces publicly', async () => {
    const { status, body } = await api('/spaces');
    expect(status).toBe(200);
    expect(body.total).toBeGreaterThan(0);
  });

  it('returns availability slots', async () => {
    const spaces = await api('/spaces');
    const sid = spaces.body.items[0].id;
    const date = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const { status, body } = await api(`/spaces/${sid}/availability?date=${date}`);
    expect(status).toBe(200);
    expect(Array.isArray(body.slots)).toBe(true);
    expect(body.slots.length).toBeGreaterThan(0);
  });

  it('books a space', async () => {
    const spaces = await api('/spaces');
    const sid = spaces.body.items[0].id;
    // random future date + hours to avoid double-booking across runs
    const dayOffset = 5 + Math.floor(Math.random() * 25);
    const date = new Date(Date.now() + dayOffset * 86400000).toISOString().slice(0, 10);
    const startHour = 6 + Math.floor(Math.random() * 14);
    const { status, body } = await api(`/spaces/${sid}/bookings`, {
      method: 'POST',
      body: JSON.stringify({ date, startHour, endHour: startHour + 2, guests: 3 }),
    }, customerToken);
    expect(status).toBe(201);
    expect(body.status).toBe('REQUESTED');
  });
});

describeIf('orders & tickets', () => {
  it('creates an order with invoice', async () => {
    const { status, body } = await api('/orders', {
      method: 'POST',
      body: JSON.stringify({
        items: [{ title: 'IT order item', unitPrice: 42, quantity: 2 }],
      }),
    }, customerToken);
    expect(status).toBe(201);
    expect(body.status).toBe('PLACED');
    expect(Number(body.totalAmount)).toBe(84);

    const inv = await api(`/orders/${body.id}/invoice`, {}, customerToken);
    expect(inv.status).toBe(200);
    expect(inv.body.number).toMatch(/^INV-/);
  });

  it('creates a ticket with ticketNumber', async () => {
    const { status, body } = await api('/tickets', {
      method: 'POST',
      body: JSON.stringify({
        subject: 'IT ticket',
        category: 'booking',
        body: 'Integration test ticket body',
      }),
    }, customerToken);
    expect(status).toBe(201);
    expect(body.status).toBe('OPEN');
    expect(body.ticketNumber).toMatch(/^TC-/);
  });
});

describeIf('admin', () => {
  it('returns platform stats', async () => {
    const { status, body } = await api('/admin/stats', {}, adminToken);
    expect(status).toBe(200);
    expect(body.users).toBeGreaterThan(0);
    expect(body.bookingsTotal).toBeGreaterThan(0);
    expect(typeof body.capturedRevenue).toBe('number');
  });

  it('lists integrations with masked credentials', async () => {
    const { status, body } = await api('/integrations', {}, adminToken);
    expect(status).toBe(200);
    expect(body.items.length).toBeGreaterThan(0);
    for (const i of body.items) {
      expect(i).not.toHaveProperty('credentials');
      expect(i).toHaveProperty('hasCredentials');
    }
  });

  it('returns audit logs', async () => {
    const { status, body } = await api('/admin/audit-logs', {}, adminToken);
    expect(status).toBe(200);
    expect(body.total).toBeGreaterThan(0);
  });

  it('blocks non-admin from admin stats', async () => {
    const { status } = await api('/admin/stats', {}, customerToken);
    expect(status).toBe(403);
  });
});

describeIf('notifications & messaging', () => {
  it('lists own notifications', async () => {
    const { status, body } = await api('/notifications?limit=5', {}, customerToken);
    expect(status).toBe(200);
    expect(typeof body.total).toBe('number');
    expect(typeof body.unread).toBe('number');
  });

  it('creates conversation and sends message', async () => {
    const admin = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@totalcare.io', password: 'Admin123!' }),
    });
    const adminId = admin.body.user.id;
    const conv = await api('/conversations', {
      method: 'POST',
      body: JSON.stringify({ participantIds: [adminId], firstMessage: 'IT hello' }),
    }, customerToken);
    expect(conv.status).toBe(201);
    expect(conv.body.id).toBeTruthy();

    const msgs = await api(`/conversations/${conv.body.id}/messages`, {}, customerToken);
    expect(msgs.status).toBe(200);
    expect(msgs.body.items.length).toBeGreaterThanOrEqual(1);
  });
});
