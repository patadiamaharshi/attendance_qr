import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from './user.entity';
import { Role } from '../roles/role.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
  ) {}

  async findAll() {
    const users = await this.userRepo.find({
      relations: ['role', 'employee', 'employee.department'],
      order: { createdAt: 'DESC' },
    });
    return users;
  }

  async findById(id: number) {
    const user = await this.userRepo.findOne(id, {
      relations: ['role', 'role.permissions', 'employee'],
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async findByEmployeeIdWithPassword(employeeId: string) {
    return this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.password')
      .addSelect('user.refreshTokenHash')
      .leftJoinAndSelect('user.role', 'role')
      .leftJoinAndSelect('role.permissions', 'permissions')
      .leftJoinAndSelect('user.employee', 'employee')
      .where('user.employeeId = :employeeId OR user.email = :employeeId', { employeeId })
      .getOne();
  }

  async findByEmailWithReset(email: string) {
    return this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.resetTokenHash')
      .addSelect('user.resetTokenExpiresAt')
      .where('user.email = :email', { email })
      .getOne();
  }

  async findByIdWithSecrets(id: number) {
    return this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.password')
      .addSelect('user.refreshTokenHash')
      .leftJoinAndSelect('user.role', 'role')
      .leftJoinAndSelect('role.permissions', 'permissions')
      .leftJoinAndSelect('user.employee', 'employee')
      .where('user.id = :id', { id })
      .getOne();
  }

  async createUser(params: {
    employeeId: string;
    email: string;
    password: string;
    roleName: string;
    isActive?: boolean;
  }) {
    const exists = await this.userRepo.findOne({
      where: [{ employeeId: params.employeeId }, { email: params.email }],
    });
    if (exists) {
      throw new ConflictException('Employee ID or email already exists');
    }
    const role = await this.roleRepo.findOne({ where: { name: params.roleName } });
    if (!role) throw new NotFoundException(`Role ${params.roleName} not found`);

    const hashedPassword = await bcrypt.hash(params.password, 10);
    const user = this.userRepo.create({
      employeeId: params.employeeId,
      email: params.email.toLowerCase(),
      password: hashedPassword,
      roleId: role.id,
      role,
      isActive: params.isActive !== undefined ? params.isActive : true,
    });
    const saved = await this.userRepo.save(user);
    delete (saved as any).password;
    return saved;
  }

  async updateRefreshTokenHash(userId: number, hash: string | null) {
    await this.userRepo.update(userId, { refreshTokenHash: hash });
  }

  async updatePassword(userId: number, newPassword: string) {
    const hashed = await bcrypt.hash(newPassword, 10);
    await this.userRepo.update(userId, {
      password: hashed,
      refreshTokenHash: null,
      resetTokenHash: null,
      resetTokenExpiresAt: null,
    });
  }

  async setResetToken(userId: number, tokenHash: string, expiresAt: Date) {
    await this.userRepo.update(userId, {
      resetTokenHash: tokenHash,
      resetTokenExpiresAt: expiresAt,
    });
  }

  async updateRole(userId: number, roleId: number) {
    const user = await this.findById(userId);
    const role = await this.roleRepo.findOne(roleId);
    if (!role) throw new NotFoundException('Role not found');
    user.roleId = role.id;
    user.role = role;
    return this.userRepo.save(user);
  }

  async setActiveStatus(userId: number, isActive: boolean) {
    await this.findById(userId);
    await this.userRepo.update(userId, { isActive });
    return this.findById(userId);
  }
}
