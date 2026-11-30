import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const users = { findByEmail: jest.fn(), create: jest.fn() };
  const jwt = { signAsync: jest.fn().mockResolvedValue('token') };
  const service = new AuthService(users as unknown as UsersService, jwt as unknown as JwtService);

  beforeEach(() => jest.clearAllMocks());

  it('register: 409 when the email is taken', async () => {
    users.findByEmail.mockResolvedValue({ id: 1 });
    await expect(service.register({ email: 'a@a.com', password: '12345678' })).rejects.toThrow(ConflictException);
    expect(users.create).not.toHaveBeenCalled();
  });

  it('register: hashes the password and returns user + token', async () => {
    users.findByEmail.mockResolvedValue(null);
    users.create.mockImplementation(async (email: string) => ({ id: 7, email }));
    const result = await service.register({ email: 'a@a.com', password: '12345678' });
    expect(result).toEqual({ user: { id: 7, email: 'a@a.com' }, token: 'token' });
    expect(users.create.mock.calls[0][1]).not.toBe('12345678');
  });

  it('login: 401 when the user does not exist', async () => {
    users.findByEmail.mockResolvedValue(null);
    await expect(service.login({ email: 'a@a.com', password: 'x' })).rejects.toThrow(UnauthorizedException);
  });

  it('login: 401 when the password is wrong', async () => {
    users.findByEmail.mockResolvedValue({ id: 1, email: 'a@a.com', passwordHash: await bcrypt.hash('right-pass', 4) });
    await expect(service.login({ email: 'a@a.com', password: 'wrong-pass' })).rejects.toThrow(UnauthorizedException);
  });

  it('login: succeeds with the right password', async () => {
    users.findByEmail.mockResolvedValue({ id: 1, email: 'a@a.com', passwordHash: await bcrypt.hash('right-pass', 4) });
    await expect(service.login({ email: 'a@a.com', password: 'right-pass' })).resolves.toMatchObject({ token: 'token' });
  });
});
