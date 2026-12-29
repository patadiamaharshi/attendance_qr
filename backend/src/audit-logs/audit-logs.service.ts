import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from './audit-log.entity';

@Injectable()
export class AuditLogsService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly auditRepo: Repository<AuditLog>,
  ) {}

  async log(
    userId: number | null,
    action: string,
    description: string,
    ipAddress?: string,
  ): Promise<AuditLog> {
    const entry = this.auditRepo.create({
      userId,
      action,
      description,
      ipAddress: ipAddress || null,
    });
    return this.auditRepo.save(entry);
  }

  async findAll(page = 1, limit = 50, action?: string) {
    const qb = this.auditRepo
      .createQueryBuilder('log')
      .leftJoinAndSelect('log.user', 'user')
      .orderBy('log.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (action) {
      qb.andWhere('log.action = :action', { action });
    }

    const [items, total] = await qb.getManyAndCount();
    return {
      items: items.map((i) => ({
        id: i.id,
        action: i.action,
        description: i.description,
        ipAddress: i.ipAddress,
        createdAt: i.createdAt,
        user: i.user
          ? { id: i.user.id, employeeId: i.user.employeeId, email: i.user.email }
          : null,
      })),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) || 1 },
    };
  }
}
