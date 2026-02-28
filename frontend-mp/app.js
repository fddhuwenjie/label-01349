// app.js
const config = require('./config')

App({
  globalData: {
    apiBase: config.apiBase,
    paymentMode: config.paymentMode,
    loginMode: config.loginMode,
    userInfo: null,
    coupleId: null,
  },
  onLaunch() {
    const userInfo = wx.getStorageSync('userInfo')
    const coupleId = wx.getStorageSync('coupleId')
    if (userInfo && coupleId) {
      this.globalData.userInfo = userInfo
      this.globalData.coupleId = coupleId
    }
  },
  checkLogin() {
    if (!this.globalData.userInfo || !this.globalData.coupleId) {
      wx.redirectTo({ url: '/pages/login/login' })
      return false
    }
    return true
  },
  getMockUser() {
    return config.mockUser
  },
})
