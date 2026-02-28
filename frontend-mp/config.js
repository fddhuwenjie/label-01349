module.exports = {
  apiBase: 'http://localhost:3001',
  paymentMode: 'mock',
  loginMode: 'mock',
  // 模拟登录使用的测试账号（loginMode 为 mock 时生效）
  mockUser: {
    phone: '13800138001',
    nickname: '小情侣',
    coupleCode: 'LOVE2024',
    coupleId: 1,
    userId: 1,
  },
}
