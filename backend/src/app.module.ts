import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { EmployeesModule } from './employees/employees.module';
import { RolesModule } from './roles/roles.module';
import { PermissionsModule } from './permissions/permissions.module';
import { AttendanceModule } from './attendance/attendance.module';
import { AttendanceLogsModule } from './attendance-logs/attendance-logs.module';
import { QRCodeModule } from './qr-code/qr-code.module';
import { DepartmentModule } from './departments/department.module';
import { ShiftModule } from './shifts/shift.module';
import { LeaveModule } from './leaves/leave.module';
import { HolidayModule } from './holidays/holiday.module';
import { ReportsModule } from './reports/reports.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { AuditLogsModule } from './audit-logs/audit-logs.module';
import { SettingsModule } from './settings/settings.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        ttl: Number(config.get('THROTTLE_TTL', 60)),
        limit: Number(config.get('THROTTLE_LIMIT', 100)),
      }),
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const dbType = (config.get<string>('DB_TYPE', 'mysql') || 'mysql').toLowerCase();
        if (dbType === 'sqljs') {
          return {
            type: 'sqljs' as const,
            location: config.get<string>('DB_SQLITE_PATH', 'data/smart_attend.sqlite'),
            autoSave: true,
            entities: [__dirname + '/**/*.entity{.ts,.js}'],
            synchronize: true,
            logging: config.get<string>('DB_LOGGING', 'false') === 'true',
          };
        }
        return {
          type: 'mysql' as const,
          host: config.get<string>('DB_HOST', 'localhost'),
          port: Number(config.get('DB_PORT', 3306)),
          username: config.get<string>('DB_USERNAME', 'root'),
          password: config.get<string>('DB_PASSWORD', ''),
          database: config.get<string>('DB_DATABASE', 'smart_attend'),
          entities: [__dirname + '/**/*.entity{.ts,.js}'],
          migrations: [__dirname + '/database/migrations/*{.ts,.js}'],
          synchronize: config.get<string>('DB_SYNCHRONIZE', 'false') === 'true',
          logging: config.get<string>('DB_LOGGING', 'false') === 'true',
          timezone: 'Z',
        };
      },
    }),
    AuditLogsModule,
    SettingsModule,
    PermissionsModule,
    RolesModule,
    UsersModule,
    AuthModule,
    DepartmentModule,
    ShiftModule,
    HolidayModule,
    EmployeesModule,
    QRCodeModule,
    AttendanceLogsModule,
    AttendanceModule,
    LeaveModule,
    ReportsModule,
    DashboardModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
