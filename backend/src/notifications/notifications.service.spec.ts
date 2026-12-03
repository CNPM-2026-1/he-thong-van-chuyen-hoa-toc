import { NotificationType, Role, User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { NotificationsService } from './notifications.service';

const user = { id: '11111111-1111-4111-8111-111111111111', role: Role.CUSTOMER } as User;

describe('NotificationsService', () => {
  let service: NotificationsService;
  let prisma: any;
  let realtime: { emitToUser: jest.Mock };

  beforeEach(() => {
    prisma = {
      notification: {
        create: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
      },
      user: { findMany: jest.fn() },
      $transaction: jest.fn(async (queries: any[]) => Promise.all(queries)),
    };
    realtime = { emitToUser: jest.fn() };
    service = new NotificationsService(
      prisma as unknown as PrismaService,
      realtime as unknown as RealtimeGateway,
    );
  });

  it('creates notification and emits notification:new to user room', async () => {
    const created = {
      id: 'notif-1',
      userId: user.id,
      type: NotificationType.DELIVERY,
      title: 'Test',
      body: 'Body',
      orderId: 'order-1',
      resourceType: 'order',
      resourceId: 'order-1',
      createdAt: new Date(),
    };
    prisma.notification.create.mockResolvedValue(created);

    const res = await service.createForUser({
      userId: user.id,
      type: NotificationType.DELIVERY,
      title: 'Test',
      body: 'Body',
      orderId: 'order-1',
      resourceType: 'order',
      resourceId: 'order-1',
    });

    expect(res).toEqual(created);
    expect(realtime.emitToUser).toHaveBeenCalledWith(
      user.id,
      'notification:new',
      expect.objectContaining({ notificationId: 'notif-1', title: 'Test' }),
    );
  });

  it('notifies all active managers and admins', async () => {
    prisma.user.findMany.mockResolvedValue([{ id: 'm1' }, { id: 'a1' }]);
    prisma.notification.create.mockImplementation(async ({ data }: any) => ({
      id: `n-${data.userId}`,
      ...data,
      createdAt: new Date(),
    }));

    await service.notifyManagers({
      type: NotificationType.INCIDENT,
      title: 'Su co moi',
      body: 'Bao bi rach',
    });

    expect(prisma.notification.create).toHaveBeenCalledTimes(2);
    expect(realtime.emitToUser).toHaveBeenCalledTimes(2);
  });

  it('lists notifications scoped to user and filters unreadOnly=true', async () => {
    prisma.notification.findMany.mockResolvedValue([]);
    prisma.notification.count.mockResolvedValue(0);

    const res = await service.list({ page: 1, pageSize: 10, unreadOnly: 'true' }, user);

    expect(res).toEqual({ items: [], page: 1, total: 0 });
    expect(prisma.notification.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: user.id, readAt: null },
      }),
    );
  });

  it('marks unread notification as read, is idempotent if already read, and 404s when missing', async () => {
    prisma.notification.findFirst.mockResolvedValueOnce(null);
    await expect(service.markRead('missing', user)).rejects.toMatchObject({ code: 'NOT_FOUND' });

    const alreadyRead = { id: 'n1', userId: user.id, readAt: new Date('2026-11-11T08:00:00Z') };
    prisma.notification.findFirst.mockResolvedValueOnce(alreadyRead);
    expect(await service.markRead('n1', user)).toBe(alreadyRead);
    expect(prisma.notification.update).not.toHaveBeenCalled();

    const unread = { id: 'n2', userId: user.id, readAt: null };
    prisma.notification.findFirst.mockResolvedValueOnce(unread);
    prisma.notification.update.mockResolvedValue({ ...unread, readAt: new Date() });
    const updated = await service.markRead('n2', user);
    expect(updated.readAt).toBeInstanceOf(Date);
  });
});
