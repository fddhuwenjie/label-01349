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

  // 使用测试账号快速登录
  useAccount(e) {
    const phone = e.currentTarget.dataset.phone
    this.setData({ phone })
    this.login()
  },
})
