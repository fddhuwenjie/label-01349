import { Response } from 'express';

// 业务错误码定义
export enum ErrorCode {
  SUCCESS = 0,
  PARAM_ERROR = 1001,
  USER_NOT_FOUND = 1002,
  COUPLE_NOT_FOUND = 1003,
  ORDER_NOT_FOUND = 1004,
  RESTAURANT_NOT_FOUND = 1005,
  AUTH_FAILED = 2001,
  SERVER_ERROR = 5000,
}

// 错误信息映射
const ErrorMessages: Record<ErrorCode, string> = {
  [ErrorCode.SUCCESS]: '成功',
  [ErrorCode.PARAM_ERROR]: '参数错误',
  [ErrorCode.USER_NOT_FOUND]: '用户不存在',
  [ErrorCode.COUPLE_NOT_FOUND]: '未绑定情侣关系',
  [ErrorCode.ORDER_NOT_FOUND]: '订单不存在',
  [ErrorCode.RESTAURANT_NOT_FOUND]: '餐厅不存在',
  [ErrorCode.AUTH_FAILED]: '认证失败',
  [ErrorCode.SERVER_ERROR]: '服务器错误',
};

export function success(res: Response, data: any = null, message = '成功') {
  res.json({ code: ErrorCode.SUCCESS, data, message });
}

export function error(res: Response, code: ErrorCode, message?: string) {
  res.json({ code, message: message || ErrorMessages[code] });
}

export function serverError(res: Response, err: Error, context: string) {
  console.error(`[${context}] 错误:`, err.message, err.stack);
  res.status(500).json({ 
    code: ErrorCode.SERVER_ERROR, 
    message: '服务器内部错误，请稍后重试' 
  });
}
