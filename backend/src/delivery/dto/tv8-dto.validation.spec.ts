import { MediaPurpose, IncidentSeverity, IncidentType } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateIncidentDto } from '../../incidents/dto/incident.dto';
import { PresignedUploadDto } from '../../media/dto/presigned-upload.dto';
import { ListNotificationsQueryDto } from '../../notifications/dto/notification.dto';
import { DateRangeQueryDto } from '../../statistics/dto/statistics.dto';
import { CompleteReturnDto, DeliveryConfirmDto, StartReturnDto } from './delivery.dto';

describe('TV8 DTO validation', () => {
  it('rejects empty or whitespace-only StartReturnDto.reason and CompleteReturnDto.confirmationNote', async () => {
    const startBlank = plainToInstance(StartReturnDto, { reason: '   ' });
    expect((await validate(startBlank)).length).toBeGreaterThan(0);

    const startValid = plainToInstance(StartReturnDto, { reason: '  Khach tu choi nhan  ' });
    expect(await validate(startValid)).toHaveLength(0);
    expect(startValid.reason).toBe('Khach tu choi nhan');

    const completeBlank = plainToInstance(CompleteReturnDto, { confirmationNote: '' });
    expect((await validate(completeBlank)).length).toBeGreaterThan(0);
  });

  it('validates DeliveryConfirmDto without OTP (counter staff confirms hand-over)', async () => {
    const negativeCod = plainToInstance(DeliveryConfirmDto, { codCollectedVnd: -1 });
    expect((await validate(negativeCod)).length).toBeGreaterThan(0);

    const valid = plainToInstance(DeliveryConfirmDto, { codCollectedVnd: 500000, recipientName: 'Tran Thi D' });
    expect(await validate(valid)).toHaveLength(0);
  });

  it('rejects blank CreateIncidentDto.description and PresignedUploadDto.fileName', async () => {
    const badIncident = plainToInstance(CreateIncidentDto, {
      type: IncidentType.DELAY,
      severity: IncidentSeverity.LOW,
      description: '   ',
    });
    expect((await validate(badIncident)).length).toBeGreaterThan(0);

    const badUpload = plainToInstance(PresignedUploadDto, {
      fileName: '   ',
      contentType: 'image/jpeg',
      purpose: MediaPurpose.DELIVERY_PROOF,
    });
    expect((await validate(badUpload)).length).toBeGreaterThan(0);
  });

  it('rejects invalid unreadOnly values on ListNotificationsQueryDto', async () => {
    const bad = plainToInstance(ListNotificationsQueryDto, { unreadOnly: 'yes' });
    expect((await validate(bad)).length).toBeGreaterThan(0);

    const good = plainToInstance(ListNotificationsQueryDto, { unreadOnly: 'true' });
    expect(await validate(good)).toHaveLength(0);
  });

  it('enforces strict YYYY-MM-DD on DateRangeQueryDto', async () => {
    const timestamp = plainToInstance(DateRangeQueryDto, {
      from: '2026-11-01T00:00:00Z',
      to: '2026-11-30',
    });
    expect((await validate(timestamp)).length).toBeGreaterThan(0);

    const valid = plainToInstance(DateRangeQueryDto, {
      from: '2026-11-01',
      to: '2026-11-30',
    });
    expect(await validate(valid)).toHaveLength(0);
  });
});
