import { Router, Request, Response } from 'express';
import { findUserByPhone, findCoupleByUserId } from '../services/userService';
import { success, error, serverError, ErrorCode } from '../utils/response';
import { validateLogin } from '../middleware/validate';
import { logger } from '../utils/logger';

const router = Router();

router.post('/login', validateLogin, async (req: Request, res: Response) => {
  try {
    const { phone } = req.body;
    
    const user = await findUserByPhone(phone);
    if (!user) {
      return error(res, ErrorCode.USER_NOT_FOUND, '用户不存在，请检查手机号');
    }
    
    const couple = await findCoupleByUserId(user.id);
    if (!couple) {
      return error(res, ErrorCode.COUPLE_NOT_FOUND);
    }

    logger.info('AUTH', `用户登录成功: ${user.nickname}`, { userId: user.id, coupleId: couple.id });
    
    success(res, {
      user: {
        id: user.id,
        nickname: user.nickname,
        avatar: user.avatar,
        phone: user.phone,
      },
      couple_id: couple.id,
      invite_code: couple.invite_code,
    }, '登录成功');
  } catch (err) {
    serverError(res, err as Error, '用户登录');
  }
});

export default router;
