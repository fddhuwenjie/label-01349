import { Response } from 'express';
import { logger } from './logger';

export enum ErrorCode {
  SUCCESS = 0,
  PARAM_ERROR = 1001,
  USER_NOT_FOUND = 1002,
  COUPLE_NOT_FOUND = 1003,
  ORDER_NOT_FOUND = 1004,
  RESTAURANT_NOT_FOUND = 1005,
  AUTH_FAILED = 2001,
  FORBIDDEN = 2003,
  RATE_LIMITED = 2004,
  SERVER_ERROR = 5000,
  DB_NOT_READY = 5003,
}

const ErrorMessages: Record<ErrorCode, string> = {
  [ErrorCode.SUCCESS]: '成功',
  [ErrorCode.PARAM_ERROR]: '参数错误',
  [ErrorCode.USER_NOT_FOUND]: '用户不存在',
  [ErrorCode.COUPLE_NOT_FOUND]: '未绑定情侣关系',
  [ErrorCode.ORDER_NOT_FOUND]: '订单不存在',
  [ErrorCode.RESTAURANT_NOT_FOUND]: '餐厅不存在',
  [ErrorCode.AUTH_FAILED]: '认证失败',
  [ErrorCode.FORBIDDEN]: '无权限访问',
  [ErrorCode.RATE_LIMITED]: '请求过于频繁，请稍后再试',
  [ErrorCode.SERVER_ERROR]: '服务器错误',
  [ErrorCode.DB_NOT_READY]: '数据库未就绪',
};

export function success(res: Response, data: any = null, message = '成功') {
  res.json({ code: ErrorCode.SUCCESS, data, message });
}

export function error(res: Response, code: ErrorCode, message?: string) {
  const msg = message || ErrorMessages[code];
  logger.warn('BUSINESS', msg, { code });
  res.json({ code, message: msg, data: null });
}

export function serverError(res: Response, err: Error, context: string) {
  logger.error('SERVICE', `[${context}] ${err.message}`, { stack: err.stack });
  res.status(500).json({ 
    code: ErrorCode.SERVER_ERROR, 
    message: '服务器内部错误，请稍后重试',
    data: null,
  });
}
