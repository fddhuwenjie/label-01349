// pages/profile/profile.js
const api = require('../../utils/api')
const app = getApp()

Page({
  data: {
    userInfo: {
      nickname: '',
      avatar: '',
      coupleCode: '',
    },
    stats: {
      orders: 0,
      totalAmount: '0.00',
    },
  },

  onLoad() {
    this.loadUserInfo()
    this.loadStats()
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 })
    }
    this.loadUserInfo()
    this.loadStats()
  },

  loadUserInfo() {
    const userInfo = app.globalData.userInfo
    const inviteCode = wx.getStorageSync('inviteCode') || 'LOVE2024'
    if (userInfo) {
      this.setData({
        'userInfo.nickname': userInfo.nickname,
        'userInfo.avatar': userInfo.avatar,
        'userInfo.coupleCode': inviteCode,
      })
    }
  },

  async loadStats() {
    // 优先从 globalData 获取，否则从 storage 获取
    let coupleId = app.globalData.coupleId
    if (!coupleId) {
      coupleId = wx.getStorageSync('coupleId')
      if (coupleId) {
        app.globalData.coupleId = coupleId
      }
    }
    if (!coupleId) return
    
    try {
      const res = await api.getOrders(coupleId)
      if (res.code === 0 && res.data) {
        const orders = res.data
        const totalAmount = orders.reduce((sum, order) => sum + parseFloat(order.total_amount || 0), 0)
        this.setData({
          'stats.orders': orders.length,
          'stats.totalAmount': totalAmount.toFixed(2),
        })
      }
    } catch (e) {
      console.error('加载统计失败', e)
    }
  },

  copyCode() {
    wx.setClipboardData({
      data: this.data.userInfo.coupleCode,
      success: () => {
        wx.showToast({ title: '已复制邀请码', icon: 'success' })
      },
    })
  },

  goOrders() {
    wx.switchTab({ url: '/pages/orders/orders' })
  },

  logout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          app.globalData.userInfo = null
          app.globalData.coupleId = null
          wx.removeStorageSync('userInfo')
          wx.removeStorageSync('coupleId')
          wx.redirectTo({ url: '/pages/login/login' })
        }
      }
    })
  },

  showAbout() {
    wx.showModal({
      title: '情侣点菜',
      content: '一款专为情侣设计的点餐小程序，让每一餐都充满爱意 💕',
      showCancel: false,
      confirmText: '知道了',
    })
  },
})
