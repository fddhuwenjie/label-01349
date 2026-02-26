// pages/login/login.js
const api = require('../../utils/api')
const app = getApp()

Page({
  data: {
    phone: '',
    loading: false,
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

  // 微信手机号快捷登录
  async onGetPhoneNumber(e) {
    if (e.detail.errMsg !== 'getPhoneNumber:ok') {
      wx.showToast({ title: '取消授权', icon: 'none' })
      return
    }

    // 真实环境需要将 e.detail.code 发送到后端解密获取手机号
    // 这里模拟获取手机号后自动登录
    wx.showLoading({ title: '登录中' })
    
    try {
      // 模拟：实际需要后端解密 code 获取真实手机号
      // const phoneRes = await api.decryptPhone(e.detail.code)
      // const phone = phoneRes.data.phone
      
      // 演示用：提示用户输入手机号
      wx.hideLoading()
      wx.showModal({
        title: '微信登录',
        content: '请在上方输入您的手机号完成登录',
        showCancel: false,
        confirmText: '知道了'
      })
    } catch (err) {
      wx.hideLoading()
      wx.showToast({ title: '登录失败', icon: 'none' })
    }
  },
})
