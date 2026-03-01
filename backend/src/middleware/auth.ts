import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { findCoupleByUserId } from '../services/userService';
import { logger } from '../utils/logger';
import { ErrorCode } from '../utils/response';

const isProduction = process.env.NODE_ENV === 'production';
const JWT_SECRET = process.env.JWT_SECRET || (isProduction ? '' : 'couple-order-jwt-secret-dev');
const JWT_EXPIRES_IN_SEC = parseExpiry(process.env.JWT_EXPIRES_IN || '7d');

if (isProduction && !process.env.JWT_SECRET) {
  throw new Error('生产环境必须通过环境变量 JWT_SECRET 设置 JWT 密钥');
}

function parseExpiry(val: string): number {
  const match = val.match(/^(\d+)(s|m|h|d)$/);
  if (!match) return 7 * 24 * 3600;
  const num = parseInt(match[1], 10);
  const unit = match[2];
  switch (unit) {
    case 's': return num;
    case 'm': return num * 60;
    case 'h': return num * 3600;
    case 'd': return num * 86400;
    default: return 7 * 86400;
  }
}

export interface AuthPayload {
  userId: number;
  role?: 'user' | 'admin';
}

declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: number;
        coupleId: number | null;
        role?: 'user' | 'admin';
      };
    }
  }
}

export function signToken(userId: number): string {
  return jwt.sign({ userId, role: 'user' } as AuthPayload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN_SEC });
}

export function signAdminToken(adminId: number): string {
  return jwt.sign({ userId: adminId, role: 'admin' } as AuthPayload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN_SEC });
}

export function authRequired(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ code: ErrorCode.AUTH_FAILED, message: '未登录或 Token 已过期', data: null });
  }

  const token = header.slice(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthPayload;
    req.auth = { userId: decoded.userId, coupleId: null };
    next();
  } catch (err) {
    logger.warn('AUTH', 'Token 验证失败', { error: (err as Error).message });
    return res.status(401).json({ code: ErrorCode.AUTH_FAILED, message: 'Token 无效或已过期，请重新登录', data: null });
  }
}

export async function authWithCouple(req: Request, res: Response, next: NextFunction) {
  authRequired(req, res, async () => {
    if (!req.auth) return;
    try {
      const couple = await findCoupleByUserId(req.auth.userId);
      req.auth.coupleId = couple?.id || null;
    } catch (err) {
      logger.error('AUTH', '查询情侣关系失败', { userId: req.auth.userId });
    }
    next();
  });
}

export function adminRequired(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ code: ErrorCode.AUTH_FAILED, message: '未登录或 Token 已过期', data: null });
  }

  const token = header.slice(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthPayload;
    if (decoded.role !== 'admin') {
      logger.warn('AUTH', '非管理员尝试访问管理接口', { userId: decoded.userId, role: decoded.role });
      return res.status(403).json({ code: ErrorCode.FORBIDDEN, message: '无权限访问', data: null });
    }
    req.auth = { userId: decoded.userId, coupleId: null, role: 'admin' };
    next();
  } catch (err) {
    logger.warn('AUTH', '管理员 Token 验证失败', { error: (err as Error).message });
    return res.status(401).json({ code: ErrorCode.AUTH_FAILED, message: 'Token 无效或已过期，请重新登录', data: null });
  }
}
