import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Permission } from './permission.entity';

@Injectable()
export class PermissionsService {
  constructor(
    @InjectRepository(Permission)
    private readonly permRepo: Repository<Permission>,
  ) {}

  findAll() {
    return this.permRepo.find({ order: { name: 'ASC' } });
  }

  async create(name: string, description?: string) {
    const exists = await this.permRepo.findOne({ where: { name } });
    if (exists) throw new ConflictException('Permission already exists');
    return this.permRepo.save(this.permRepo.create({ name, description }));
  }
}
