import { Module, OnModuleInit } from '@nestjs/common';
import { TypeOrmModule, InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';
import { QRCode } from './qr-code.entity';
import { QRCodeService } from './qr-code.service';
import { QRCodeController } from './qr-code.controller';

@Module({
  imports: [TypeOrmModule.forFeature([QRCode])],
  providers: [QRCodeService],
  controllers: [QRCodeController],
  exports: [QRCodeService, TypeOrmModule],
})
export class QRCodeModule implements OnModuleInit {
  constructor(
    @InjectRepository(QRCode)
    private readonly qrRepo: Repository<QRCode>,
  ) {}

  /**
   * Ensures the fixed company QR code (exported-qr/attendance-qr-token.json)
   * is always present, active, and non-expiring (validUntil = 2099-12-31)
   * without ever changing its token or image.
   */
  async onModuleInit() {
    try {
      const jsonPath = path.resolve(process.cwd(), '..', 'exported-qr', 'attendance-qr-token.json');
      if (!fs.existsSync(jsonPath)) return;
      const fixed = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      if (!fixed?.tokenHash) return;

      const existing = await this.qrRepo.findOne({ where: { tokenHash: fixed.tokenHash } });
      if (!existing) {
        const entity = this.qrRepo.create({
          tokenHash: fixed.tokenHash,
          locationName: fixed.locationName || 'HQ Main Entrance',
          geofenceRadiusMeters: 200,
          validFrom: new Date(fixed.validFrom || '2026-01-01T00:00:00.000Z'),
          validUntil: new Date('2099-12-31T23:59:59.000Z'),
          isActive: true,
          createdBy: 1,
        });
        await this.qrRepo.save(entity);
      } else if (!existing.isActive || new Date(existing.validUntil).getFullYear() < 2090) {
        existing.isActive = true;
        existing.validUntil = new Date('2099-12-31T23:59:59.000Z');
        await this.qrRepo.save(existing);
      }
    } catch {
      // Non-fatal during initial empty schema bootstrap before migrations
    }
  }
}
