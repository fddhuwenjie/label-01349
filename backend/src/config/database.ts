import mysql from 'mysql2/promise';
import { logger } from '../utils/logger';

const isProduction = process.env.NODE_ENV === 'production';

function requireEnv(key: string, fallback?: string): string {
  const value = process.env[key];
  if (value) return value;
  if (isProduction) {
    throw new Error(`环境变量 ${key} 未设置（生产环境必须通过环境变量注入数据库配置）`);
  }
  if (fallback !== undefined) {
    logger.warn('CONFIG', `${key} 未设置，使用开发默认值`, { fallback });
    return fallback;
  }
  throw new Error(`环境变量 ${key} 未设置`);
}

const dbConfig = {
  host: requireEnv('MYSQL_HOST', 'localhost'),
  port: parseInt(requireEnv('MYSQL_PORT', '3306')),
  user: requireEnv('MYSQL_USER', 'couple'),
  password: requireEnv('MYSQL_PASSWORD', 'couple123'),
  database: requireEnv('MYSQL_DATABASE', 'couple_order'),
};

let pool: mysql.Pool;
let dbReady = false;

const MAX_RETRIES = 30;
const RETRY_INTERVAL_MS = 3000;

export async function initDb(): Promise<void> {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      pool = mysql.createPool({
        ...dbConfig,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
      });
      const conn = await pool.getConnection();
      conn.release();
      dbReady = true;
      logger.info('DATABASE', '数据库连接成功', { host: dbConfig.host, database: dbConfig.database });
      return;
    } catch (err: any) {
      logger.warn('DATABASE', `数据库连接失败（第 ${attempt}/${MAX_RETRIES} 次）`, { error: err.message });
      if (attempt === MAX_RETRIES) {
        throw new Error(`数据库连接失败，已重试 ${MAX_RETRIES} 次: ${err.message}`);
      }
      await new Promise(resolve => setTimeout(resolve, RETRY_INTERVAL_MS));
    }
  }
}

export function isDbReady(): boolean {
  return dbReady;
}

export function getPool(): mysql.Pool {
  if (!dbReady) {
    throw new Error('数据库尚未就绪');
  }
  return pool;
}
