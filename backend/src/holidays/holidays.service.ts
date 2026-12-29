import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Holiday } from './holiday.entity';

@Injectable()
export class HolidaysService {
  constructor(
    @InjectRepository(Holiday)
    private readonly holidayRepo: Repository<Holiday>,
  ) {}

  findAll(year?: number) {
    if (year) {
      return this.holidayRepo
        .createQueryBuilder('h')
        .where('h.holidayDate BETWEEN :start AND :end', {
          start: `${year}-01-01`,
          end: `${year}-12-31`,
        })
        .orderBy('h.holidayDate', 'ASC')
        .getMany();
    }
    return this.holidayRepo.find({ order: { holidayDate: 'ASC' } });
  }

  async isHoliday(dateStr: string): Promise<boolean> {
    const found = await this.holidayRepo.findOne({ where: { holidayDate: dateStr } });
    return !!found;
  }

  async create(holidayName: string, holidayDate: string, description?: string) {
    const exists = await this.holidayRepo.findOne({ where: { holidayDate } });
    if (exists) throw new ConflictException('A holiday already exists on this date');
    return this.holidayRepo.save(this.holidayRepo.create({ holidayName, holidayDate, description }));
  }

  async update(id: number, data: Partial<Holiday>) {
    const h = await this.holidayRepo.findOne(id);
    if (!h) throw new NotFoundException('Holiday not found');
    Object.assign(h, data);
    return this.holidayRepo.save(h);
  }

  async remove(id: number) {
    const h = await this.holidayRepo.findOne(id);
    if (!h) throw new NotFoundException('Holiday not found');
    await this.holidayRepo.remove(h);
    return { deleted: true, id };
  }
}
