import { getPool } from '../config/database';

export interface User {
  id: number;
  nickname: string;
  avatar: string;
  phone: string;
}

export interface Couple {
  id: number;
  user1_id: number;
  user2_id: number;
  invite_code: string;
}

export async function findUserByPhone(phone: string): Promise<User | null> {
  const pool = getPool();
  const [rows] = await pool.execute('SELECT * FROM users WHERE phone = ?', [phone]);
  const users = rows as User[];
  return users[0] || null;
}

export async function findCoupleByUserId(userId: number): Promise<Couple | null> {
  const pool = getPool();
  const [rows] = await pool.execute(
    'SELECT * FROM couples WHERE user1_id = ? OR user2_id = ?',
    [userId, userId]
  );
  const couples = rows as Couple[];
  return couples[0] || null;
}
