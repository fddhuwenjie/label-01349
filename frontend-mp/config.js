/**
 * 小程序全局配置
 *
 * 默认 apiBase 为 http://localhost:3001，与 Docker 映射端口一致，
 * 克隆项目后 docker compose up --build -d 即可联调，无需改此文件。
 *
 * 如需临时切换后端地址（如端口冲突），在微信开发者工具 Console 中执行：
 *   wx.setStorageSync('API_BASE_OVERRIDE', 'http://localhost:3002')
 * 清除覆盖：
 *   wx.removeStorageSync('API_BASE_OVERRIDE')
 */
const ENV = 'development' // 'development' | 'production'

const envConfig = {
  development: {
    apiBase: 'http://localhost:3001',
    paymentMode: 'mock',
    loginMode: 'mock',
  },
  production: {
    apiBase: 'https://your-domain.com',
    paymentMode: 'production',
    loginMode: 'production',
  },
}

const current = envConfig[ENV] || envConfig.development

function getApiBase() {
  try {
    const override = wx.getStorageSync('API_BASE_OVERRIDE')
    if (override) return override
  } catch (e) { /* 非小程序环境忽略 */ }
  return current.apiBase
}

module.exports = {
  env: ENV,
  isDev: ENV === 'development',
  apiBase: getApiBase(),
  paymentMode: current.paymentMode,
  loginMode: current.loginMode,
  mockUser: ENV === 'development' ? {
    phone: '13800138001',
    nickname: '小情侣',
    coupleCode: 'LOVE2024',
    coupleId: 1,
    userId: 1,
  } : null,
}
