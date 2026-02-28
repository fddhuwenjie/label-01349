/**
 * 小程序全局配置
 *
 * 部署到生产环境时，只需将 ENV 改为 'production' 并填写对应配置即可。
 * 所有环境差异均通过此文件集中管理，无需修改业务代码。
 * 
 * 端口说明：
 * - Docker 启动：后端映射到 3001 端口（docker-compose.yml 配置）
 * - 本地开发：后端默认 3000 端口（npm run dev）
 * - 如需修改端口，请同步修改此文件的 apiBase
 */
const ENV = 'development' // 'development' | 'production'

const envConfig = {
  development: {
    // 本地开发默认使用 3000 端口（npm run dev）
    // 如果使用 Docker 启动，请改为 3001
    // 或者启动后端时指定端口：PORT=3001 npm run dev
    apiBase: 'http://localhost:3000',
    paymentMode: 'mock',
    loginMode: 'mock',
  },
  production: {
    apiBase: 'https://your-domain.com',    // TODO: 替换为真实后端域名（必须为 HTTPS）
    paymentMode: 'production',
    loginMode: 'production',
  },
}

const current = envConfig[ENV] || envConfig.development

module.exports = {
  env: ENV,
  isDev: ENV === 'development',
  apiBase: current.apiBase,
  paymentMode: current.paymentMode,
  loginMode: current.loginMode,
  // 测试账号仅在 development 环境下生效
  mockUser: ENV === 'development' ? {
    phone: '13800138001',
    nickname: '小情侣',
    coupleCode: 'LOVE2024',
    coupleId: 1,
    userId: 1,
  } : null,
}
