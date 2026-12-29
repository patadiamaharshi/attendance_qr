import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Department } from './department.entity';

@Injectable()
export class DepartmentsService {
  constructor(
    @InjectRepository(Department)
    private readonly deptRepo: Repository<Department>,
  ) {}

  findAll() {
    return this.deptRepo.find({ order: { departmentName: 'ASC' } });
  }

  async findOne(id: number) {
    const dept = await this.deptRepo.findOne(id);
    if (!dept) throw new NotFoundException('Department not found');
    return dept;
  }

  async create(departmentName: string, description?: string) {
    const existing = await this.deptRepo.findOne({ where: { departmentName } });
    if (existing) throw new ConflictException('Department already exists');
    return this.deptRepo.save(this.deptRepo.create({ departmentName, description }));
  }

  async update(id: number, departmentName?: string, description?: string) {
    const dept = await this.findOne(id);
    if (departmentName) dept.departmentName = departmentName;
    if (description !== undefined) dept.description = description;
    return this.deptRepo.save(dept);
  }

  async remove(id: number) {
    const dept = await this.findOne(id);
    await this.deptRepo.remove(dept);
    return { deleted: true, id };
  }
}
