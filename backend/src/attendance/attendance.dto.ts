import { IsString, IsOptional, IsNumber, IsEnum, IsDateString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AttendanceStatus } from '../common/enums';

export class ScanAttendanceDto {
  @ApiProperty({ description: 'Signed QR token read from camera scanner' })
  @IsString()
  qrToken: string;

  @ApiPropertyOptional({ example: 'Chrome 120 / Android 14' })
  @IsOptional()
  @IsString()
  deviceInfo?: string;

  @ApiPropertyOptional({ example: 12.9716 })
  @IsOptional()
  @IsNumber()
  latitude?: number;

  @ApiPropertyOptional({ example: 77.5946 })
  @IsOptional()
  @IsNumber()
  longitude?: number;
}

export class CorrectAttendanceDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  checkInTime?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  checkOutTime?: string;

  @ApiPropertyOptional({ enum: AttendanceStatus })
  @IsOptional()
  @IsEnum(AttendanceStatus)
  attendanceStatus?: AttendanceStatus;

  @ApiProperty({ description: 'Mandatory reason for attendance correction' })
  @IsString()
  reason: string;
}
