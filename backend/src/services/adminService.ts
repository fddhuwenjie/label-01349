import { getPool } from '../config/database';
import { verifyPassword } from '../utils/crypto';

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
  // 兼容明文密码（旧数据）和哈希密码
  const isValid = admin.password.includes(':') 
    ? verifyPassword(password, admin.password)
    : admin.password === password;
    
  if (!isValid) return null;
  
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
