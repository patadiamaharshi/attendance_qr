import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Employee } from './employee.entity';
import { UsersService } from '../users/users.service';
import { CreateEmployeeDto, UpdateEmployeeDto, UpdateMyProfileDto } from './employee.dto';
import { EmployeeStatus, RoleName } from '../common/enums';

@Injectable()
export class EmployeesService {
  constructor(
    @InjectRepository(Employee)
    private readonly employeeRepo: Repository<Employee>,
    private readonly usersService: UsersService,
  ) {}

  async findAll(params?: { departmentId?: number; search?: string; status?: string }) {
    const qb = this.employeeRepo
      .createQueryBuilder('emp')
      .leftJoinAndSelect('emp.user', 'user')
      .leftJoinAndSelect('user.role', 'role')
      .leftJoinAndSelect('emp.department', 'department')
      .leftJoinAndSelect('emp.shift', 'shift')
      .orderBy('emp.id', 'ASC');

    if (params?.departmentId) {
      qb.andWhere('emp.departmentId = :departmentId', { departmentId: params.departmentId });
    }
    if (params?.status) {
      qb.andWhere('emp.employeeStatus = :status', { status: params.status });
    }
    if (params?.search) {
      qb.andWhere(
        '(emp.firstName LIKE :q OR emp.lastName LIKE :q OR user.employeeId LIKE :q OR user.email LIKE :q)',
        { q: `%${params.search}%` },
      );
    }

    return qb.getMany();
  }

  async findOne(id: number) {
    const emp = await this.employeeRepo.findOne(id, {
      relations: ['user', 'user.role', 'department', 'shift'],
    });
    if (!emp) throw new NotFoundException('Employee not found');
    return emp;
  }

  async findByUserId(userId: number) {
    const emp = await this.employeeRepo.findOne({
      where: { userId },
      relations: ['user', 'user.role', 'department', 'shift'],
    });
    if (!emp) throw new NotFoundException('Employee profile not found');
    return emp;
  }

  async create(dto: CreateEmployeeDto, roleName: RoleName = RoleName.EMPLOYEE) {
    const user = await this.usersService.createUser({
      employeeId: dto.employeeId,
      email: dto.email,
      password: dto.password,
      roleName,
      isActive: true,
    });

    const emp = this.employeeRepo.create({
      userId: user.id,
      firstName: dto.firstName,
      lastName: dto.lastName,
      phone: dto.phone,
      departmentId: dto.departmentId || null,
      shiftId: dto.shiftId || null,
      designation: dto.designation,
      joiningDate: dto.joiningDate,
      employeeStatus: EmployeeStatus.ACTIVE,
    });
    const saved = await this.employeeRepo.save(emp);
    return this.findOne(saved.id);
  }

  async update(id: number, dto: UpdateEmployeeDto) {
    const emp = await this.findOne(id);
    Object.assign(emp, dto);
    await this.employeeRepo.save(emp);
    if (dto.employeeStatus === EmployeeStatus.INACTIVE || dto.employeeStatus === EmployeeStatus.TERMINATED) {
      await this.usersService.setActiveStatus(emp.userId, false);
    } else if (dto.employeeStatus === EmployeeStatus.ACTIVE) {
      await this.usersService.setActiveStatus(emp.userId, true);
    }
    return this.findOne(id);
  }

  async updateMyProfile(userId: number, dto: UpdateMyProfileDto) {
    const emp = await this.findByUserId(userId);
    if (dto.firstName !== undefined) emp.firstName = dto.firstName;
    if (dto.lastName !== undefined) emp.lastName = dto.lastName;
    if (dto.phone !== undefined) emp.phone = dto.phone;
    await this.employeeRepo.save(emp);
    return this.findByUserId(userId);
  }

  async deactivate(id: number) {
    const emp = await this.findOne(id);
    emp.employeeStatus = EmployeeStatus.INACTIVE;
    await this.employeeRepo.save(emp);
    await this.usersService.setActiveStatus(emp.userId, false);
    return { deactivated: true, id };
  }
}
