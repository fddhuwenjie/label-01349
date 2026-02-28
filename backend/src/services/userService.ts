import { getPool } from '../config/database';
import crypto from 'crypto';

export interface User {
  id: number;
  nickname: string;
  avatar: string;
  phone: string;
}

export interface Couple {
  id: number;
  user1_id: number;
  user2_id: number | null;
  invite_code: string;
  status: 'pending' | 'active';
}

export interface CoupleInfo {
  id: number;
  invite_code: string;
  status: string;
  partner: { id: number; nickname: string; avatar: string } | null;
  me: { id: number; nickname: string; avatar: string };
}

export async function findUserByPhone(phone: string): Promise<User | null> {
  const pool = getPool();
  const [rows] = await pool.execute('SELECT * FROM users WHERE phone = ?', [phone]);
  const users = rows as User[];
  return users[0] || null;
}

const RANDOM_NICKNAMES = [
  '甜蜜宝贝', '小可爱', '奶茶星人', '草莓味的',
  '柠檬少年', '芒果酱', '蜜桃苏打', '布丁猫',
  '棉花糖', '小太阳', '月亮糖', '抹茶控',
];

export async function findOrCreateUser(phone: string): Promise<{ user: User; isNew: boolean }> {
  const existing = await findUserByPhone(phone);
  if (existing) return { user: existing, isNew: false };

  const pool = getPool();
  const nickname = RANDOM_NICKNAMES[Math.floor(Math.random() * RANDOM_NICKNAMES.length)];
  // 不依赖外部头像服务，前端使用 CSS 渲染昵称首字作为头像
  const avatar = '';

  const [result] = await pool.execute(
    'INSERT INTO users (nickname, avatar, phone) VALUES (?, ?, ?)',
    [nickname, avatar, phone]
  );
  const insertId = (result as any).insertId;

  const user = await findUserById(insertId);
  return { user: user!, isNew: true };
}

export async function findUserById(userId: number): Promise<User | null> {
  const pool = getPool();
  const [rows] = await pool.execute('SELECT * FROM users WHERE id = ?', [userId]);
  const users = rows as User[];
  return users[0] || null;
}

export async function findCoupleByUserId(userId: number): Promise<Couple | null> {
  const pool = getPool();
  const [rows] = await pool.execute(
    'SELECT * FROM couples WHERE (user1_id = ? OR user2_id = ?) AND status = ?',
    [userId, userId, 'active']
  );
  const couples = rows as Couple[];
  return couples[0] || null;
}

export async function findAnyCoupleByUserId(userId: number): Promise<Couple | null> {
  const pool = getPool();
  const [rows] = await pool.execute(
    'SELECT * FROM couples WHERE user1_id = ? OR user2_id = ?',
    [userId, userId]
  );
  const couples = rows as Couple[];
  return couples[0] || null;
}

function generateCode(): string {
  return crypto.randomBytes(4).toString('hex').toUpperCase().slice(0, 8);
}

export async function createInviteCode(userId: number): Promise<{ invite_code: string; couple_id: number }> {
  const pool = getPool();
  const existing = await findAnyCoupleByUserId(userId);
  if (existing) {
    return { invite_code: existing.invite_code, couple_id: existing.id };
  }

  let code = generateCode();
  let attempts = 0;
  while (attempts < 10) {
    const [dup] = await pool.execute('SELECT id FROM couples WHERE invite_code = ?', [code]);
    if ((dup as any[]).length === 0) break;
    code = generateCode();
    attempts++;
  }

  const [result] = await pool.execute(
    'INSERT INTO couples (user1_id, invite_code, status) VALUES (?, ?, ?)',
    [userId, code, 'pending']
  );
  const coupleId = (result as any).insertId;
  return { invite_code: code, couple_id: coupleId };
}

export async function bindByInviteCode(userId: number, code: string): Promise<{ couple_id: number } | null> {
  const pool = getPool();
  const [rows] = await pool.execute('SELECT * FROM couples WHERE invite_code = ?', [code]);
  const couples = rows as Couple[];

  if (couples.length === 0) return null;
  const couple = couples[0];

  if (couple.status === 'active') return null;
  if (couple.user1_id === userId) return null;

  // 清理该用户之前创建的 pending 状态的情侣记录（避免悬空脏数据）
  await pool.execute(
    'DELETE FROM couples WHERE user1_id = ? AND status = ? AND id != ?',
    [userId, 'pending', couple.id]
  );

  await pool.execute(
    'UPDATE couples SET user2_id = ?, status = ? WHERE id = ?',
    [userId, 'active', couple.id]
  );
  return { couple_id: couple.id };
}

export async function getCoupleInfo(coupleId: number, meUserId: number): Promise<CoupleInfo | null> {
  const pool = getPool();
  const [rows] = await pool.execute('SELECT * FROM couples WHERE id = ?', [coupleId]);
  const couples = rows as Couple[];
  if (couples.length === 0) return null;

  const couple = couples[0];
  const me = await findUserById(meUserId);
  if (!me) return null;

  const partnerId = couple.user1_id === meUserId ? couple.user2_id : couple.user1_id;
  let partner = null;
  if (partnerId) {
    const p = await findUserById(partnerId);
    if (p) partner = { id: p.id, nickname: p.nickname, avatar: p.avatar };
  }

  return {
    id: couple.id,
    invite_code: couple.invite_code,
    status: couple.status,
    partner,
    me: { id: me.id, nickname: me.nickname, avatar: me.avatar },
  };
}

/**
 * 更新用户资料（昵称、头像）
 */
export async function updateUserProfile(
  userId: number,
  data: { nickname?: string; avatar?: string }
): Promise<User | null> {
  const pool = getPool();
  const updates: string[] = [];
  const values: any[] = [];

  if (data.nickname !== undefined && data.nickname.trim()) {
    updates.push('nickname = ?');
    values.push(data.nickname.trim().slice(0, 20)); // 限制昵称长度
  }
  if (data.avatar !== undefined) {
    updates.push('avatar = ?');
    values.push(data.avatar);
  }

  if (updates.length === 0) {
    return findUserById(userId);
  }

  values.push(userId);
  await pool.execute(
    `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
    values
  );

  return findUserById(userId);
}
