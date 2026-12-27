import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';

describe('password hashing (bcryptjs)', () => {
  it('hashes and verifies a password', async () => {
    const hash = await bcrypt.hash('Admin123!', 10);
    expect(hash).not.toBe('Admin123!');
    expect(await bcrypt.compare('Admin123!', hash)).toBe(true);
    expect(await bcrypt.compare('WrongPass!', hash)).toBe(false);
  });

  it('produces unique salts per hash', async () => {
    const a = await bcrypt.hash('same', 10);
    const b = await bcrypt.hash('same', 10);
    expect(a).not.toBe(b);
  });
});

describe('JWT signing/verification', () => {
  const secret = 'test-secret';

  it('signs and verifies a payload', () => {
    const token = jwt.sign({ sub: 'user1', email: 'a@b.com' }, secret, {
      expiresIn: '15m',
    });
    const decoded = jwt.verify(token, secret) as jwt.JwtPayload;
    expect(decoded.sub).toBe('user1');
    expect(decoded.email).toBe('a@b.com');
  });

  it('rejects token signed with wrong secret', () => {
    const token = jwt.sign({ sub: 'user1' }, 'other-secret');
    expect(() => jwt.verify(token, secret)).toThrow();
  });

  it('rejects expired token', () => {
    const token = jwt.sign({ sub: 'user1' }, secret, { expiresIn: -10 });
    expect(() => jwt.verify(token, secret)).toThrow(/expired/i);
  });
});
