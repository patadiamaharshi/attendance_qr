import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsString, IsOptional, IsDateString } from 'class-validator';
import { HolidaysService } from './holidays.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/guards/rbac.guard';
import { Roles } from '../common/decorators';
import { RoleName } from '../common/enums';

class HolidayDto {
  @IsString()
  holidayName: string;

  @IsDateString()
  holidayDate: string;

  @IsOptional()
  @IsString()
  description?: string;
}

@ApiTags('Holidays')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('holidays')
export class HolidaysController {
  constructor(private readonly service: HolidaysService) {}

  @Get()
  findAll(@Query('year') year?: string) {
    return this.service.findAll(year ? Number(year) : undefined);
  }

  @Post()
  @Roles(RoleName.ADMIN)
  create(@Body() dto: HolidayDto) {
    return this.service.create(dto.holidayName, dto.holidayDate, dto.description);
  }

  @Put(':id')
  @Roles(RoleName.ADMIN)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: Partial<HolidayDto>) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @Roles(RoleName.ADMIN)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
