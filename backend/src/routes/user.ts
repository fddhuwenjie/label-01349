import { Router, Request, Response } from 'express';
import { findOrCreateUser, findCoupleByUserId, createInviteCode, bindByInviteCode, getCoupleInfo, updateUserProfile, findUserById } from '../services/userService';
import { generateVerificationCode, verifyCode } from '../services/smsService';
import { success, error, serverError, ErrorCode } from '../utils/response';
import { logger } from '../utils/logger';
import { body } from 'express-validator';
import { handleValidation } from '../middleware/validate';
import { signToken, authRequired, authWithCouple } from '../middleware/auth';
import { smsRateLimit, loginRateLimit } from '../middleware/rateLimit';

const router = Router();

const validatePhone = [
  body('phone')
    .notEmpty().withMessage('手机号不能为空')
    .isMobilePhone('zh-CN').withMessage('手机号格式不正确'),
  handleValidation,
];

const isProduction = process.env.NODE_ENV === 'production';

router.post('/sendCode', smsRateLimit, validatePhone, async (req: Request, res: Response) => {
  try {
    const { phone } = req.body;
    const code = generateVerificationCode(phone);
    // 生产环境不返回验证码明文（由真实短信 SDK 发送），开发环境返回以方便测试
    const data = isProduction ? {} : { mock_code: code };
    success(res, data, '验证码已发送');
  } catch (err) {
    serverError(res, err as Error, '发送验证码');
  }
});

const validateLoginWithCode = [
  body('phone')
    .notEmpty().withMessage('手机号不能为空')
    .isMobilePhone('zh-CN').withMessage('手机号格式不正确'),
  body('code')
    .notEmpty().withMessage('验证码不能为空')
    .isLength({ min: 4, max: 6 }).withMessage('验证码格式不正确'),
  handleValidation,
];

router.post('/login', loginRateLimit, validateLoginWithCode, async (req: Request, res: Response) => {
  try {
    const { phone, code } = req.body;

    const verification = verifyCode(phone, code);
    if (!verification.valid) {
      return error(res, ErrorCode.PARAM_ERROR, verification.message);
    }

    const { user, isNew } = await findOrCreateUser(phone);

    const couple = await findCoupleByUserId(user.id);
    const token = signToken(user.id);

    logger.info('AUTH', `用户${isNew ? '注册并' : ''}登录成功: ${user.nickname}`, { userId: user.id, coupleId: couple?.id, isNew });

    success(res, {
      token,
      user: {
        id: user.id,
        nickname: user.nickname,
        avatar: user.avatar,
        phone: user.phone,
      },
      couple_id: couple?.id || null,
      invite_code: couple?.invite_code || null,
      has_couple: !!couple,
      is_new_user: isNew,
    }, isNew ? '注册成功，欢迎使用情侣点菜' : '登录成功');
  } catch (err) {
    serverError(res, err as Error, '用户登录');
  }
});

// 测试账号快速登录（跳过验证码）
const validateQuickLogin = [
  body('phone')
    .notEmpty().withMessage('手机号不能为空')
    .isMobilePhone('zh-CN').withMessage('手机号格式不正确'),
  handleValidation,
];

router.post('/quickLogin', loginRateLimit, validateQuickLogin, async (req: Request, res: Response) => {
  try {
    const { phone } = req.body;

    const { user, isNew } = await findOrCreateUser(phone);
    const couple = await findCoupleByUserId(user.id);
    const token = signToken(user.id);

    logger.info('AUTH', `快速登录: ${user.nickname}`, { userId: user.id, coupleId: couple?.id });

    success(res, {
      token,
      user: {
        id: user.id,
        nickname: user.nickname,
        avatar: user.avatar,
        phone: user.phone,
      },
      couple_id: couple?.id || null,
      invite_code: couple?.invite_code || null,
      has_couple: !!couple,
      is_new_user: isNew,
    }, '登录成功');
  } catch (err) {
    serverError(res, err as Error, '快速登录');
  }
});

router.post('/couple/generateCode', authRequired, async (req: Request, res: Response) => {
  try {
    const userId = req.auth!.userId;
    const result = await createInviteCode(userId);
    logger.info('COUPLE', '生成邀请码', { userId, code: result.invite_code });
    success(res, result, '邀请码生成成功');
  } catch (err) {
    serverError(res, err as Error, '生成邀请码');
  }
});

const validateBindCode = [
  body('code')
    .notEmpty().withMessage('邀请码不能为空')
    .isLength({ min: 4, max: 10 }).withMessage('邀请码格式不正确'),
  handleValidation,
];

router.post('/couple/bindByCode', authRequired, validateBindCode, async (req: Request, res: Response) => {
  try {
    const userId = req.auth!.userId;
    const { code } = req.body;

    const existing = await findCoupleByUserId(userId);
    if (existing) {
      return error(res, ErrorCode.PARAM_ERROR, '你已经绑定了情侣关系');
    }

    const result = await bindByInviteCode(userId, code.toUpperCase());
    if (!result) {
      return error(res, ErrorCode.PARAM_ERROR, '邀请码无效或已被使用');
    }
    logger.info('COUPLE', '情侣绑定成功', { userId, coupleId: result.couple_id });
    success(res, result, '绑定成功');
  } catch (err) {
    serverError(res, err as Error, '绑定情侣');
  }
});

router.get('/couple/info', authWithCouple, async (req: Request, res: Response) => {
  try {
    const userId = req.auth!.userId;
    const coupleId = req.auth!.coupleId;
    if (!coupleId) {
      return error(res, ErrorCode.COUPLE_NOT_FOUND);
    }
    const info = await getCoupleInfo(coupleId, userId);
    if (!info) {
      return error(res, ErrorCode.COUPLE_NOT_FOUND);
    }
    success(res, info);
  } catch (err) {
    serverError(res, err as Error, '获取情侣信息');
  }
});

// 获取当前用户信息
router.get('/profile', authRequired, async (req: Request, res: Response) => {
  try {
    const userId = req.auth!.userId;
    const user = await findUserById(userId);
    if (!user) {
      return error(res, ErrorCode.USER_NOT_FOUND, '用户不存在');
    }
    success(res, {
      id: user.id,
      nickname: user.nickname,
      avatar: user.avatar,
      phone: user.phone,
    });
  } catch (err) {
    serverError(res, err as Error, '获取用户信息');
  }
});

// 更新用户资料（昵称、头像）
const validateUpdateProfile = [
  body('nickname')
    .optional()
    .isString().withMessage('昵称必须是字符串')
    .isLength({ min: 1, max: 20 }).withMessage('昵称长度1-20个字符'),
  body('avatar')
    .optional()
    .isString().withMessage('头像必须是字符串'),
  handleValidation,
];

router.put('/profile', authRequired, validateUpdateProfile, async (req: Request, res: Response) => {
  try {
    const userId = req.auth!.userId;
    const { nickname, avatar } = req.body;

    if (!nickname && !avatar) {
      return error(res, ErrorCode.PARAM_ERROR, '请提供要修改的内容');
    }

    const user = await updateUserProfile(userId, { nickname, avatar });
    if (!user) {
      return error(res, ErrorCode.USER_NOT_FOUND, '用户不存在');
    }

    logger.info('USER', '用户资料更新', { userId, nickname, hasAvatar: !!avatar });

    success(res, {
      id: user.id,
      nickname: user.nickname,
      avatar: user.avatar,
      phone: user.phone,
    }, '资料更新成功');
  } catch (err) {
    serverError(res, err as Error, '更新用户资料');
  }
});

export default router;
