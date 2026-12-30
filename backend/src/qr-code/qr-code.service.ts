import {
  Injectable,
  NotFoundException,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import * as QRCodeLib from 'qrcode';
import { v4 as uuidv4 } from 'uuid';
import { QRCode } from './qr-code.entity';
import { GenerateQRDto } from './qr-code.dto';
import { SettingsService } from '../settings/settings.service';

export interface SignedQRPayload {
  nonce: string;
  loc: string;
  iat: number;
  exp: number;
}

@Injectable()
export class QRCodeService {
  constructor(
    @InjectRepository(QRCode)
    private readonly qrRepo: Repository<QRCode>,
    private readonly configService: ConfigService,
    private readonly settingsService: SettingsService,
  ) {}

  private getSigningSecret(): string {
    return this.configService.get<string>('QR_SIGNING_SECRET', 'dev_qr_signing_secret_change_me');
  }

  private signPayload(payload: SignedQRPayload): string {
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64');
    const sig = crypto
      .createHmac('sha256', this.getSigningSecret())
      .update(encoded)
      .digest('hex');
    return `${encoded}.${sig}`;
  }

  hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  verifySignedToken(token: string, ignorePayloadExp = false): SignedQRPayload {
    const parts = (token || '').split('.');
    if (parts.length !== 2) {
      throw new BadRequestException('Invalid QR token format');
    }
    const [encoded, signature] = parts;
    const secrets = [this.getSigningSecret()];
    if (!secrets.includes('dev_qr_signing_secret_change_me')) {
      secrets.push('dev_qr_signing_secret_change_me');
    }

    const sigBuf = Buffer.from(signature, 'utf8');
    const isValidSig = secrets.some((sec) => {
      const expectedSig = crypto.createHmac('sha256', sec).update(encoded).digest('hex');
      const expBuf = Buffer.from(expectedSig, 'utf8');
      return sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);
    });
    if (!isValidSig) {
      throw new UnauthorizedException('Invalid QR signature');
    }

    let payload: SignedQRPayload;
    try {
      payload = JSON.parse(Buffer.from(encoded, 'base64').toString('utf8'));
    } catch {
      throw new BadRequestException('Malformed QR payload');
    }

    if (!ignorePayloadExp && (!payload.exp || Date.now() > payload.exp)) {
      throw new UnauthorizedException('QR code has expired. Please ask admin to refresh it.');
    }

    return payload;
  }

  async generate(dto: GenerateQRDto, createdByUserId: number) {
    const defaultExpiry = await this.settingsService.getNumberValue(
      'qr_default_expiry_minutes',
      Number(this.configService.get('QR_DEFAULT_EXPIRY_MINUTES', 15)),
    );
    const expiryMinutes = dto.expiryMinutes || defaultExpiry;
    const now = new Date();
    const validUntil = new Date(now.getTime() + expiryMinutes * 60 * 1000);

    const payload: SignedQRPayload = {
      nonce: uuidv4(),
      loc: dto.locationName,
      iat: now.getTime(),
      exp: validUntil.getTime(),
    };

    const token = this.signPayload(payload);
    const tokenHash = this.hashToken(token);

    const qrEntity = this.qrRepo.create({
      tokenHash,
      locationName: dto.locationName,
      latitude: dto.latitude || null,
      longitude: dto.longitude || null,
      geofenceRadiusMeters: dto.geofenceRadiusMeters || 200,
      validFrom: now,
      validUntil,
      isActive: true,
      createdBy: createdByUserId,
    });
    const saved = await this.qrRepo.save(qrEntity);
    const qrDataUrl = await QRCodeLib.toDataURL(token, {
      errorCorrectionLevel: 'M',
      width: 320,
      margin: 2,
    });

    return {
      id: saved.id,
      locationName: saved.locationName,
      validFrom: saved.validFrom,
      validUntil: saved.validUntil,
      isActive: saved.isActive,
      geofenceRadiusMeters: saved.geofenceRadiusMeters,
      token,
      qrDataUrl,
    };
  }

  async getActive() {
    const now = new Date();
    return this.qrRepo.find({
      where: { isActive: true, validUntil: MoreThan(now) },
      order: { createdAt: 'DESC' },
    });
  }

  async getAll() {
    return this.qrRepo.find({ order: { createdAt: 'DESC' }, take: 50 });
  }

  async validateTokenAgainstDb(token: string) {
    // Verify HMAC signature first; allow DB validUntil (e.g. year 2099) to control fixed permanent QR expiry
    const payload = this.verifySignedToken(token, true);
    const tokenHash = this.hashToken(token);
    const qr = await this.qrRepo.findOne({ where: { tokenHash } });
    if (!qr) {
      throw new UnauthorizedException('QR code is not recognized by this system');
    }
    if (!qr.isActive) {
      throw new UnauthorizedException('QR code has been deactivated');
    }
    const now = Date.now();
    if (now < new Date(qr.validFrom).getTime() || now > new Date(qr.validUntil).getTime()) {
      throw new UnauthorizedException('QR code is outside its validity window');
    }
    return { qr, payload };
  }

  async setActive(id: number, isActive: boolean) {
    const qr = await this.qrRepo.findOne(id);
    if (!qr) throw new NotFoundException('QR code not found');
    qr.isActive = isActive;
    return this.qrRepo.save(qr);
  }
}
