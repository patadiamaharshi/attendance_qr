import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Role } from './role.entity';
import { Permission } from '../permissions/permission.entity';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    @InjectRepository(Permission)
    private readonly permRepo: Repository<Permission>,
  ) {}

  findAll() {
    return this.roleRepo.find({ relations: ['permissions'], order: { id: 'ASC' } });
  }

  async findOne(id: number) {
    const role = await this.roleRepo.findOne(id, { relations: ['permissions'] });
    if (!role) throw new NotFoundException('Role not found');
    return role;
  }

  async findByName(name: string) {
    return this.roleRepo.findOne({ where: { name }, relations: ['permissions'] });
  }

  async updatePermissions(roleId: number, permissionIds: number[]) {
    const role = await this.findOne(roleId);
    const perms = await this.permRepo.find({ where: { id: In(permissionIds) } });
    role.permissions = perms;
    return this.roleRepo.save(role);
  }
}
