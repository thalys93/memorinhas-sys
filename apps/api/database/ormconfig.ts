import { config } from 'dotenv';
import { join } from 'path';
import { DataSource } from 'typeorm';

config({ path: join(__dirname, '../.env') });

export default new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    username: process.env.DB_USERNAME ?? 'postgres',
    password: process.env.DB_PASSWORD ?? 'postgres',
    database: process.env.DB_NAME ?? 'memorinhas_db',
    synchronize: false,
    // `each`: commit por migration para permitir ALTER TYPE ... ADD VALUE antes de backfills.
    migrationsTransactionMode: 'each',
    entities: [join(__dirname, '../src/**/*.entity.{ts,js}')],
    migrations: [join(__dirname, '../src/database/migrations/*.{ts,js}')],
    ssl:
        process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});
