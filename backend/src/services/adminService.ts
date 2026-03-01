import { getPool } from '../config/database';
import { verifyPassword } from '../utils/crypto';
import { logger } from '../utils/logger';

export interface Admin {
  id: number;
  username: string;
  nickname: string;
}

export async function verifyAdmin(username: string, password: string): Promise<Admin | null> {
  const pool = getPool();
  const [rows] = await pool.execute(
    'SELECT id, username, nickname, password FROM admins WHERE username = ?',
    [username]
  );
  const admins = rows as (Admin & { password: string })[];
  
  if (admins.length === 0) return null;
  
  const admin = admins[0];

  if (!admin.password.includes(':')) {
    logger.error('SECURITY', '管理员密码未哈希，请迁移为 PBKDF2 格式', { username: admin.username });
    return null;
  }

  if (!verifyPassword(password, admin.password)) return null;
  
  return { id: admin.id, username: admin.username, nickname: admin.nickname };
}

export async function getStats(): Promise<{
  restaurants: number;
  dishes: number;
  orders: number;
  users: number;
}> {
  const pool = getPool();
  const [restRows] = await pool.execute('SELECT COUNT(*) as count FROM restaurants');
  const [dishRows] = await pool.execute('SELECT COUNT(*) as count FROM dishes');
  const [orderRows] = await pool.execute('SELECT COUNT(*) as count FROM orders');
  const [userRows] = await pool.execute('SELECT COUNT(*) as count FROM users');
  
  return {
    restaurants: (restRows as any[])[0]?.count ?? 0,
    dishes: (dishRows as any[])[0]?.count ?? 0,
    orders: (orderRows as any[])[0]?.count ?? 0,
    users: (userRows as any[])[0]?.count ?? 0,
  };
}
