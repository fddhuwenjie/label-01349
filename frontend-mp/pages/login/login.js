// pages/login/login.js
const api = require('../../utils/api')
const app = getApp()
const config = require('../../config')

Page({
  data: {
    phone: '',
    code: '',
    loading: false,
    codeSent: false,
    countdown: 0,
  },

  countdownTimer: null,

  onUnload() {
    if (this.countdownTimer) clearInterval(this.countdownTimer)
  },

  onPhoneInput(e) {
    this.setData({ phone: e.detail.value })
  },

  onCodeInput(e) {
    this.setData({ code: e.detail.value })
  },

  clearPhone() {
    this.setData({ phone: '', codeSent: false, code: '' })
  },

  async sendCode() {
    const { phone } = this.data
    if (!phone || phone.length < 11) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none' })
      return
    }
    if (this.data.countdown > 0) return

    try {
      const res = await api.sendCode(phone)
      if (res.code === 0) {
        this.setData({ codeSent: true, countdown: 60 })
        wx.showToast({ title: `验证码: ${res.data.mock_code}`, icon: 'none', duration: 4000 })

        this.countdownTimer = setInterval(() => {
          const c = this.data.countdown - 1
          if (c <= 0) {
            clearInterval(this.countdownTimer)
            this.countdownTimer = null
            this.setData({ countdown: 0 })
          } else {
            this.setData({ countdown: c })
          }
        }, 1000)
      } else {
        wx.showToast({ title: res.message || '发送失败', icon: 'none' })
      }
    } catch (e) {
      wx.showToast({ title: '网络错误', icon: 'none' })
    }
  },

  async login() {
    const { phone, code } = this.data
    if (!phone || phone.length < 11) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none' })
      return
    }
    if (!code) {
      wx.showToast({ title: '请输入验证码', icon: 'none' })
      return
    }

    if (this.data.loading) return
    this.setData({ loading: true })

    try {
      const res = await api.login(phone, code)
      if (res.code === 0) {
        this._saveLogin(res.data)
        const tip = res.data.is_new_user ? '注册成功，欢迎使用' : '登录成功'
        wx.showToast({ title: tip, icon: 'success' })
        setTimeout(() => {
          wx.switchTab({ url: '/pages/index/index' })
        }, 1500)
      } else {
        wx.showToast({ title: res.message || '登录失败', icon: 'none' })
      }
    } catch (e) {
      if (e.statusCode !== 401) {
        wx.showToast({ title: '网络错误', icon: 'none' })
      }
    }
    this.setData({ loading: false })
  },

  async wxLogin() {
    if (this.data.loading) return
    this.setData({ loading: true })

    try {
      const res = await api.quickLogin(config.mockUser.phone)
      if (res.code === 0) {
        this._saveLogin(res.data)
        wx.showToast({ title: '登录成功', icon: 'success' })
        setTimeout(() => {
          wx.switchTab({ url: '/pages/index/index' })
        }, 1500)
      } else {
        wx.showToast({ title: res.message || '登录失败', icon: 'none' })
      }
    } catch (e) {
      wx.showToast({ title: '网络错误', icon: 'none' })
    }
    this.setData({ loading: false })
  },

  _saveLogin(data) {
    const userData = { ...data.user, invite_code: data.invite_code }
    app.globalData.token = data.token
    app.globalData.userInfo = userData
    app.globalData.coupleId = data.couple_id
    wx.setStorageSync('token', data.token)
    wx.setStorageSync('userInfo', userData)
    wx.setStorageSync('coupleId', data.couple_id)
    wx.setStorageSync('inviteCode', data.invite_code)
  },
})
