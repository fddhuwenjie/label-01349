// app.js
App({
  globalData: {
    apiBase: 'http://localhost:3001',
    // 支付模式: 'mock' 模拟支付, 'production' 真实微信支付
    paymentMode: 'mock',
    // 登录模式: 'mock' 模拟登录(测试账号), 'production' 真实微信登录
    loginMode: 'mock',
    // 用户信息
    userInfo: null,
    coupleId: null,
  },
  onLaunch() {
    // 读取本地存储的登录信息
    const userInfo = wx.getStorageSync('userInfo')
    const coupleId = wx.getStorageSync('coupleId')
    if (userInfo && coupleId) {
      this.globalData.userInfo = userInfo
      this.globalData.coupleId = coupleId
    }
  },
  // 检查登录状态
  checkLogin() {
    if (!this.globalData.userInfo || !this.globalData.coupleId) {
      wx.redirectTo({ url: '/pages/login/login' })
      return false
    }
    return true
  },
})
