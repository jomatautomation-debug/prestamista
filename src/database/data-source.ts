import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { config as loadEnv } from 'dotenv';
import { join } from 'path';

loadEnv({ path: '.env' });

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USER ?? 'prestamos_user',
  password: process.env.DB_PASSWORD ?? process.env.DB_PASS ?? 'prestamos_pass',
  database: process.env.DB_NAME ?? 'prestamo_app',
  entities: [join(__dirname, '../**/*.entity.{ts,js}')],
  migrations: [join(__dirname, './migrations/*.{ts,js}')],
  synchronize: false,
  migrationsTableName: 'typeorm_migrations',
  logging: ['error', 'warn'],
});
