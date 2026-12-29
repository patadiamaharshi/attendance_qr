import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Shift } from './shift.entity';

@Injectable()
export class ShiftsService {
  constructor(
    @InjectRepository(Shift)
    private readonly shiftRepo: Repository<Shift>,
  ) {}

  findAll() {
    return this.shiftRepo.find({ order: { id: 'ASC' } });
  }

  async findOne(id: number) {
    const shift = await this.shiftRepo.findOne(id);
    if (!shift) throw new NotFoundException('Shift not found');
    return shift;
  }

  async create(payload: Partial<Shift>) {
    const existing = await this.shiftRepo.findOne({ where: { shiftName: payload.shiftName } });
    if (existing) throw new ConflictException('Shift name already exists');
    return this.shiftRepo.save(this.shiftRepo.create(payload));
  }

  async update(id: number, payload: Partial<Shift>) {
    const shift = await this.findOne(id);
    Object.assign(shift, payload);
    return this.shiftRepo.save(shift);
  }

  async remove(id: number) {
    const shift = await this.findOne(id);
    await this.shiftRepo.remove(shift);
    return { deleted: true, id };
  }
}
