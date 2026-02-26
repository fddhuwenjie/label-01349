// pages/login/login.js
const api = require('../../utils/api')
const app = getApp()

Page({
  data: {
    phone: '',
    loading: false,
    loginMode: 'mock', // mock 或 production
  },

  onLoad() {
    // 从全局配置读取登录模式
    this.setData({ loginMode: app.globalData.loginMode || 'mock' })
  },

  onPhoneInput(e) {
    this.setData({ phone: e.detail.value })
  },

  clearPhone() {
    this.setData({ phone: '' })
  },

  async login() {
    const { phone } = this.data
    if (!phone || phone.length < 11) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none' })
      return
    }

    if (this.data.loading) return
    this.setData({ loading: true })

    try {
      const res = await api.login(phone)
      if (res.code === 0) {
        // 保存用户信息
        app.globalData.userInfo = res.data.user
        app.globalData.coupleId = res.data.couple_id
        wx.setStorageSync('userInfo', res.data.user)
        wx.setStorageSync('coupleId', res.data.couple_id)
        wx.setStorageSync('inviteCode', res.data.invite_code)
        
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

  // 微信登录 - 根据 loginMode 区分模拟/真实登录
  async wxLogin() {
    if (this.data.loading) return
    this.setData({ loading: true })

    const loginMode = app.globalData.loginMode || 'mock'

    if (loginMode === 'mock') {
      // 模拟登录：使用测试账号
      try {
        const res = await api.login('13800138001')
        if (res.code === 0) {
          this.handleLoginSuccess(res.data)
        } else {
          wx.showToast({ title: res.message || '登录失败', icon: 'none' })
        }
      } catch (e) {
        wx.showToast({ title: '网络错误', icon: 'none' })
      }
    } else {
      // 真实微信登录：获取手机号
      // 需要使用 button 的 open-type="getPhoneNumber"
      // 此处仅作为备用入口，实际需要用户点击带 open-type 的按钮
      wx.showToast({ title: '请使用手机号登录', icon: 'none' })
    }
    
    this.setData({ loading: false })
  },

  // 真实微信手机号登录回调
  async onGetPhoneNumber(e) {
    if (e.detail.errMsg !== 'getPhoneNumber:ok') {
      wx.showToast({ title: '取消授权', icon: 'none' })
      return
    }

    this.setData({ loading: true })
    try {
      // 将 code 发送到后端解密获取手机号
      const res = await api.wxPhoneLogin(e.detail.code)
      if (res.code === 0) {
        this.handleLoginSuccess(res.data)
      } else {
        wx.showToast({ title: res.message || '登录失败', icon: 'none' })
      }
    } catch (err) {
      wx.showToast({ title: '登录失败', icon: 'none' })
    }
    this.setData({ loading: false })
  },

  // 登录成功处理
  handleLoginSuccess(data) {
    app.globalData.userInfo = data.user
    app.globalData.coupleId = data.couple_id
    wx.setStorageSync('userInfo', data.user)
    wx.setStorageSync('coupleId', data.couple_id)
    wx.setStorageSync('inviteCode', data.invite_code)
    
    wx.showToast({ title: '登录成功', icon: 'success' })
    setTimeout(() => {
      wx.switchTab({ url: '/pages/index/index' })
    }, 1500)
  },
})
