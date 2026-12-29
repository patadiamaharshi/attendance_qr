import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Setting } from './setting.entity';

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(Setting)
    private readonly settingRepo: Repository<Setting>,
  ) {}

  findAll() {
    return this.settingRepo.find({ order: { settingKey: 'ASC' } });
  }

  async getValue(key: string, defaultValue = ''): Promise<string> {
    const found = await this.settingRepo.findOne({ where: { settingKey: key } });
    return found ? found.settingValue : defaultValue;
  }

  async getNumberValue(key: string, defaultValue: number): Promise<number> {
    const raw = await this.getValue(key, String(defaultValue));
    const parsed = Number(raw);
    return Number.isNaN(parsed) ? defaultValue : parsed;
  }

  async upsert(settingKey: string, settingValue: string, description?: string) {
    let setting = await this.settingRepo.findOne({ where: { settingKey } });
    if (!setting) {
      setting = this.settingRepo.create({ settingKey, settingValue, description });
    } else {
      setting.settingValue = settingValue;
      if (description !== undefined) setting.description = description;
    }
    return this.settingRepo.save(setting);
  }
}
