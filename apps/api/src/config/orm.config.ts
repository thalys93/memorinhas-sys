import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { join } from 'path';

export const buildTypeOrmConfig = (
  configService: ConfigService,
): TypeOrmModuleOptions => {
  const nodeEnv = configService.get<string>('NODE_ENV', 'development');
  const isProductionOrTest = nodeEnv === 'production' || nodeEnv === 'test';

  return {
    type: 'postgres',
    username: configService.get<string>('DB_USERNAME', 'postgres'),
    password: configService.get<string>('DB_PASSWORD', 'postgres'),
    port: parseInt(configService.get<string>('DB_PORT', '5432'), 10),
    host: configService.get<string>('DB_HOST', 'localhost'),
    database: configService.get<string>('DB_NAME', 'memorinhas_db'),
    synchronize: false,
    migrationsTransactionMode: 'each',
    autoLoadEntities: true,
    entities: [join(__dirname, '../**/*.entity.{ts,js}')],
    migrations: [join(__dirname, '../database/migrations/*.{ts,js}')],
    migrationsRun: isProductionOrTest,
    ssl:
      configService.get<string>('DB_SSL') === 'true'
        ? { rejectUnauthorized: false }
        : false,
  };
};
