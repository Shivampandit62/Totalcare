import { z } from 'zod';
import { loginSchema, registerSchema } from '@totalcare/shared';

describe('auth schemas', () => {
  it('accepts valid register payload', () => {
    const result = registerSchema.safeParse({
      email: 'user@test.com',
      password: 'StrongPass1!',
      name: 'Test User',
    });
    expect(result.success).toBe(true);
  });

  it('rejects invalid email', () => {
    const result = registerSchema.safeParse({
      email: 'not-an-email',
      password: 'StrongPass1!',
      name: 'Test',
    });
    expect(result.success).toBe(false);
  });

  it('rejects weak password', () => {
    const result = registerSchema.safeParse({
      email: 'user@test.com',
      password: '123',
      name: 'Test',
    });
    expect(result.success).toBe(false);
  });

  it('accepts valid login payload', () => {
    const result = loginSchema.safeParse({
      email: 'user@test.com',
      password: 'StrongPass1!',
    });
    expect(result.success).toBe(true);
  });

  it('login requires password', () => {
    const result = loginSchema.safeParse({ email: 'user@test.com' });
    expect(result.success).toBe(false);
  });
});
