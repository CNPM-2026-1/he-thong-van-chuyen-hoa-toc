import { ConfigService } from '@nestjs/config';
import { MediaPurpose } from '@prisma/client';
import { IdempotencyService } from '../common/idempotency.service';
import { PrismaService } from '../prisma/prisma.service';
import { MediaService } from './media.service';

const USER_ID = '77777777-7777-4777-8777-777777777777';
const IDEM_KEY = '11111111-2222-4333-8444-555555555555';

describe('MediaService', () => {
  let service: MediaService;
  let tx: any;
  let idempotency: { execute: jest.Mock };
  let env: Record<string, string | undefined>;

  beforeEach(() => {
    env = {
      S3_ENDPOINT: 'http://localhost:9000',
      S3_BUCKET: 'hoatoc-media',
      S3_ACCESS_KEY_ID: 'minioadmin',
      S3_SECRET_ACCESS_KEY: 'minioadmin',
      S3_REGION: 'us-east-1',
    };
    tx = {
      mediaObject: { create: jest.fn().mockResolvedValue({}) },
    };
    idempotency = {
      execute: jest.fn(async (_a, _o, _k, _p, work) => work(tx)),
    };
    const config = {
      get: jest.fn((key: string, defaultValue?: string) => env[key] ?? defaultValue),
    };

    service = new MediaService(
      {} as PrismaService,
      idempotency as unknown as IdempotencyService,
      config as unknown as ConfigService,
    );
  });

  it('creates SigV4 presigned PUT URL and persists MediaObject for DELIVERY_PROOF', async () => {
    const res = await service.createPresignedUpload(
      { fileName: 'proof photo (1).jpg', contentType: 'image/jpeg', purpose: MediaPurpose.DELIVERY_PROOF },
      USER_ID,
      IDEM_KEY,
    );

    expect(res.objectKey).toMatch(/^delivery-proof\/\d{4}\/\d{2}\/[0-9a-f-]+\.jpg$/);
    expect(res.expiresInSeconds).toBe(300);
    expect(res.requiredHeaders).toEqual({ 'Content-Type': 'image/jpeg' });

    const parsed = new URL(res.uploadUrl);
    expect(parsed.origin).toBe('http://localhost:9000');
    expect(parsed.pathname).toBe(`/hoatoc-media/${res.objectKey}`);
    expect(parsed.searchParams.get('X-Amz-Algorithm')).toBe('AWS4-HMAC-SHA256');
    expect(parsed.searchParams.get('X-Amz-SignedHeaders')).toBe('content-type;host');
    expect(parsed.searchParams.get('X-Amz-Expires')).toBe('300');
    expect(parsed.searchParams.get('X-Amz-Signature')).toMatch(/^[0-9a-f]{64}$/);

    expect(tx.mediaObject.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          objectKey: res.objectKey,
          purpose: MediaPurpose.DELIVERY_PROOF,
          uploadedById: USER_ID,
        }),
      }),
    );
  });

  it('uses incident-evidence prefix and pdf extension for INCIDENT_EVIDENCE PDFs', async () => {
    const res = await service.createPresignedUpload(
      { fileName: 'bien-ban.pdf', contentType: 'application/pdf', purpose: MediaPurpose.INCIDENT_EVIDENCE },
      USER_ID,
      IDEM_KEY,
    );

    expect(res.objectKey).toMatch(/^incident-evidence\/\d{4}\/\d{2}\/[0-9a-f-]+\.pdf$/);
  });

  it('throws 503 OBJECT_STORAGE_NOT_CONFIGURED when S3 env vars are missing', async () => {
    delete env.S3_BUCKET;

    await expect(
      service.createPresignedUpload(
        { fileName: 'proof.png', contentType: 'image/png', purpose: MediaPurpose.DELIVERY_PROOF },
        USER_ID,
        IDEM_KEY,
      ),
    ).rejects.toMatchObject({ code: 'OBJECT_STORAGE_NOT_CONFIGURED' });
  });

  it('rejects S3_ENDPOINT containing query string or hash', async () => {
    env.S3_ENDPOINT = 'http://localhost:9000?foo=bar';

    await expect(
      service.createPresignedUpload(
        { fileName: 'proof.png', contentType: 'image/png', purpose: MediaPurpose.OTHER },
        USER_ID,
        IDEM_KEY,
      ),
    ).rejects.toMatchObject({ code: 'INVALID_STORAGE_ENDPOINT' });
  });
});
