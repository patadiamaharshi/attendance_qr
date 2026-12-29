import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QRCode } from './qr-code.entity';
import { QRCodeService } from './qr-code.service';
import { QRCodeController } from './qr-code.controller';

@Module({
  imports: [TypeOrmModule.forFeature([QRCode])],
  providers: [QRCodeService],
  controllers: [QRCodeController],
  exports: [QRCodeService, TypeOrmModule],
})
export class QRCodeModule {}
