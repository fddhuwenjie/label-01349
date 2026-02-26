import { Router } from 'express';
import { findUserByPhone, findCoupleByUserId } from '../services/userService';
import { success, error, serverError, ErrorCode } from '../utils/response';

const router = Router();

// 用户登录（通过手机号）
router.post('/login', async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone) {
      return error(res, ErrorCode.PARAM_ERROR, '请输入手机号');
    }
    
    const user = await findUserByPhone(phone);
    if (!user) {
      return error(res, ErrorCode.USER_NOT_FOUND, '用户不存在，请检查手机号');
    }
    
    const couple = await findCoupleByUserId(user.id);
    if (!couple) {
      return error(res, ErrorCode.COUPLE_NOT_FOUND);
    }
    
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
