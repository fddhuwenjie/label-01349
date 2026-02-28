import { logger } from '../utils/logger';

interface CodeRecord {
  code: string;
  expiresAt: number;
}

const codeStore = new Map<string, CodeRecord>();
const CODE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const CODE_LENGTH = 4;

function cleanup() {
  const now = Date.now();
  for (const [phone, record] of codeStore) {
    if (record.expiresAt < now) {
      codeStore.delete(phone);
    }
  }
}

setInterval(cleanup, 60 * 1000);

const isProduction = process.env.NODE_ENV === 'production';

export function generateVerificationCode(phone: string): string {
  const code = String(Math.floor(10 ** (CODE_LENGTH - 1) + Math.random() * 9 * 10 ** (CODE_LENGTH - 1)));
  codeStore.set(phone, { code, expiresAt: Date.now() + CODE_TTL_MS });

  if (isProduction) {
    // 生产环境：仅记录操作事件，不输出验证码明文（应对接真实短信 SDK）
    logger.info('SMS', '验证码已生成', { phone: phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2') });
  } else {
    logger.info('SMS', `[模拟短信] 手机号 ${phone} 的验证码: ${code}（${CODE_TTL_MS / 1000}秒有效）`);
  }

  return code;
}

export function verifyCode(phone: string, code: string): { valid: boolean; message: string } {
  const record = codeStore.get(phone);
  if (!record) {
    return { valid: false, message: '请先获取验证码' };
  }
  if (Date.now() > record.expiresAt) {
    codeStore.delete(phone);
    return { valid: false, message: '验证码已过期，请重新获取' };
  }
  if (record.code !== code) {
    return { valid: false, message: '验证码错误' };
  }
  codeStore.delete(phone);
  return { valid: true, message: '' };
}
