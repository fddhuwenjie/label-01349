// app.js
const config = require('./config')

App({
  globalData: {
    apiBase: config.apiBase,
    paymentMode: config.paymentMode,
    loginMode: config.loginMode,
    userInfo: null,
    coupleId: null,
    token: null,
  },
  onLaunch() {
    const token = wx.getStorageSync('token')
    const userInfo = wx.getStorageSync('userInfo')
    const coupleId = wx.getStorageSync('coupleId')
    if (token && userInfo) {
      this.globalData.token = token
      this.globalData.userInfo = userInfo
      this.globalData.coupleId = coupleId
    }
  },
  isLoggedIn() {
    return !!(this.globalData.token && this.globalData.userInfo)
  },
  requireLogin() {
    if (!this.isLoggedIn()) {
      wx.redirectTo({ url: '/pages/login/login' })
      return false
    }
    return true
  },
  getUserId() {
    if (this.globalData.userInfo?.id) return this.globalData.userInfo.id
    if (config.isDev && config.mockUser) return config.mockUser.userId
    return null
  },
  getCoupleId() {
    if (this.globalData.coupleId) return this.globalData.coupleId
    if (config.isDev && config.mockUser) return config.mockUser.coupleId
    return null
  },
})
