import mysql from 'mysql2/promise';
import { logger } from '../utils/logger';

const dbConfig = {
  host: process.env.MYSQL_HOST || 'localhost',
  port: parseInt(process.env.MYSQL_PORT || '3306'),
  user: process.env.MYSQL_USER || 'couple',
  password: process.env.MYSQL_PASSWORD || 'couple123',
  database: process.env.MYSQL_DATABASE || 'couple_order',
};

let pool: mysql.Pool;

export async function initDb(): Promise<void> {
  try {
    pool = mysql.createPool({
      ...dbConfig,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });
    const conn = await pool.getConnection();
    conn.release();
    logger.info('DATABASE', '数据库连接成功', { host: dbConfig.host, database: dbConfig.database });
  } catch (err: any) {
    logger.error('DATABASE', '数据库连接失败', { error: err.message });
    setTimeout(initDb, 3000);
  }
}

export function getPool(): mysql.Pool {
  return pool;
}
