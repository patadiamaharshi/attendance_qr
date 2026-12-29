import { IsString, IsOptional, IsInt, IsNumber, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class GenerateQRDto {
  @ApiProperty({ example: 'HQ Main Entrance' })
  @IsString()
  locationName: string;

  @ApiPropertyOptional({ example: 15, description: 'Expiry in minutes' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1440)
  expiryMinutes?: number;

  @ApiPropertyOptional({ example: 12.9716 })
  @IsOptional()
  @IsNumber()
  latitude?: number;

  @ApiPropertyOptional({ example: 77.5946 })
  @IsOptional()
  @IsNumber()
  longitude?: number;

  @ApiPropertyOptional({ example: 200 })
  @IsOptional()
  @IsInt()
  @Min(10)
  geofenceRadiusMeters?: number;
}

export class ValidateQRDto {
  @ApiProperty()
  @IsString()
  token: string;
}
