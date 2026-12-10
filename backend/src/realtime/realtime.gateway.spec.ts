import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { User } from '@prisma/client';
import { Server, Socket } from 'socket.io';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from './realtime.gateway';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const activeUser = { id: USER_ID, status: 'ACTIVE', deletedAt: null } as unknown as User;

describe('RealtimeGateway – xác thực socket trước sự kiện connect (BUG-TRK-003)', () => {
  let gateway: RealtimeGateway;
  let jwt: { verifyAsync: jest.Mock };
  let prisma: { user: { findUnique: jest.Mock } };
  let middleware: (client: any, next: (err?: Error) => void) => void;

  const runMiddleware = (token: unknown) =>
    new Promise<{ err?: Error; client: any }>((resolve) => {
      const client = { handshake: { auth: { token } }, data: {} as Record<string, unknown> };
      middleware(client, (err?: Error) => resolve({ err, client }));
    });

  beforeEach(() => {
    jwt = { verifyAsync: jest.fn() };
    prisma = { user: { findUnique: jest.fn() } };
    const config = { getOrThrow: jest.fn().mockReturnValue('secret') };
    gateway = new RealtimeGateway(
      jwt as unknown as JwtService,
      config as unknown as ConfigService,
      prisma as unknown as PrismaService,
    );
    const server = { use: jest.fn((fn) => { middleware = fn; }) };
    gateway.afterInit(server as unknown as Server);
    expect(server.use).toHaveBeenCalledTimes(1);
  });

  it('token hợp lệ: gắn user vào socket rồi mới cho kết nối', async () => {
    jwt.verifyAsync.mockResolvedValue({ sub: USER_ID, type: 'access' });
    prisma.user.findUnique.mockResolvedValue(activeUser);

    const { err, client } = await runMiddleware('valid.jwt.token');

    expect(err).toBeUndefined();
    expect(client.data.user).toBe(activeUser);
  });

  it.each([
    ['không có token', undefined],
    ['token rỗng', '   '],
  ])('%s: từ chối kết nối', async (_name, token) => {
    const { err, client } = await runMiddleware(token);

    expect(err?.message).toBe('UNAUTHENTICATED');
    expect(client.data.user).toBeUndefined();
    expect(jwt.verifyAsync).not.toHaveBeenCalled();
  });

  it('token sai chữ ký: từ chối kết nối', async () => {
    jwt.verifyAsync.mockRejectedValue(new Error('invalid signature'));

    const { err } = await runMiddleware('bad.jwt.token');

    expect(err?.message).toBe('UNAUTHENTICATED');
  });

  it('refresh token (type khác access): từ chối kết nối', async () => {
    jwt.verifyAsync.mockResolvedValue({ sub: USER_ID, type: 'refresh' });

    const { err } = await runMiddleware('refresh.jwt.token');

    expect(err?.message).toBe('UNAUTHENTICATED');
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it('tài khoản bị khóa: từ chối kết nối', async () => {
    jwt.verifyAsync.mockResolvedValue({ sub: USER_ID, type: 'access' });
    prisma.user.findUnique.mockResolvedValue({ ...activeUser, status: 'LOCKED' });

    const { err } = await runMiddleware('valid.jwt.token');

    expect(err?.message).toBe('UNAUTHENTICATED');
  });

  it('handleConnection: socket đã xác thực vào room của chính user', async () => {
    const client = { data: { user: activeUser }, join: jest.fn(), disconnect: jest.fn() };

    await gateway.handleConnection(client as unknown as Socket);

    expect(client.join).toHaveBeenCalledWith(`user:${USER_ID}`);
    expect(client.disconnect).not.toHaveBeenCalled();
  });

  it('room:join ngay sau khi kết nối thành công (không còn UNAUTHENTICATED)', async () => {
    jwt.verifyAsync.mockResolvedValue({ sub: USER_ID, type: 'access' });
    prisma.user.findUnique.mockResolvedValue({ ...activeUser, role: 'MANAGER' } as unknown as User);
    const { client } = await runMiddleware('valid.jwt.token');
    client.join = jest.fn();
    (prisma as any).order = { findUnique: jest.fn().mockResolvedValue({ id: 'o1', customerId: USER_ID }) };

    const ack = await gateway.joinRoom(client as unknown as Socket, { resourceType: 'order', resourceId: '99999999-9999-4999-8999-999999999999' });

    expect(ack).toEqual({ ok: true });
  });
});
