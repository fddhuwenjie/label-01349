import { body, param, query, validationResult } from 'express-validator';
import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export function handleValidation(req: Request, res: Response, next: NextFunction) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const details = errors.array().map(e => e.msg);
    logger.warn('VALIDATION', '参数校验失败', { url: req.originalUrl, errors: details });
    return res.json({ code: 1001, message: details[0] });
  }
  next();
}

export const validateLogin = [
  body('phone')
    .notEmpty().withMessage('手机号不能为空')
    .isMobilePhone('zh-CN').withMessage('手机号格式不正确'),
  handleValidation,
];

export const validateAdminLogin = [
  body('username')
    .notEmpty().withMessage('用户名不能为空')
    .isLength({ min: 2, max: 50 }).withMessage('用户名长度需在2-50之间'),
  body('password')
    .notEmpty().withMessage('密码不能为空')
    .isLength({ min: 4, max: 100 }).withMessage('密码长度需在4-100之间'),
  handleValidation,
];

export const validateCreateOrder = [
  body('couple_id')
    .notEmpty().withMessage('缺少couple_id')
    .isInt({ min: 1 }).withMessage('couple_id必须为正整数'),
  body('restaurant_id')
    .notEmpty().withMessage('缺少restaurant_id')
    .isInt({ min: 1 }).withMessage('restaurant_id必须为正整数'),
  body('items')
    .isArray({ min: 1 }).withMessage('菜品列表不能为空'),
  body('items.*.dish_id')
    .isInt({ min: 1 }).withMessage('菜品ID必须为正整数'),
  body('items.*.quantity')
    .isInt({ min: 1 }).withMessage('菜品数量必须为正整数'),
  body('items.*.user_id')
    .isInt({ min: 1 }).withMessage('用户ID必须为正整数'),
  body('table_number')
    .optional()
    .isString().withMessage('桌号必须为字符串')
    .isLength({ max: 10 }).withMessage('桌号长度不能超过10'),
  body('note')
    .optional()
    .isString().withMessage('备注必须为字符串')
    .isLength({ max: 500 }).withMessage('备注长度不能超过500'),
  handleValidation,
];

export const validateIdParam = [
  param('id')
    .isInt({ min: 1 }).withMessage('ID参数必须为正整数'),
  handleValidation,
];

export const validateCoupleIdQuery = [
  query('couple_id')
    .notEmpty().withMessage('缺少couple_id参数')
    .isInt({ min: 1 }).withMessage('couple_id必须为正整数'),
  handleValidation,
];

export const validateAddRestaurant = [
  body('name')
    .notEmpty().withMessage('餐厅名称不能为空')
    .isLength({ min: 1, max: 100 }).withMessage('餐厅名称长度需在1-100之间'),
  body('description')
    .optional()
    .isLength({ max: 500 }).withMessage('描述长度不能超过500'),
  body('address')
    .optional()
    .isLength({ max: 255 }).withMessage('地址长度不能超过255'),
  body('rating')
    .optional()
    .isFloat({ min: 0, max: 5 }).withMessage('评分范围为0-5'),
  handleValidation,
];
