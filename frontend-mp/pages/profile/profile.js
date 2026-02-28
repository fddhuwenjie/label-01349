// pages/profile/profile.js
const api = require('../../utils/api')
const app = getApp()
const config = require('../../config')

Page({
  data: {
    userInfo: {
      nickname: '',
      coupleCode: '',
    },
    stats: {
      orders: 0,
      totalAmount: '0.00',
    },
  },

  onLoad() {
    this.initUserInfo()
    this.loadStats()
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 })
    }
    this.loadStats()
  },

  initUserInfo() {
    const globalUser = app.globalData.userInfo
    if (globalUser) {
      this.setData({
        'userInfo.nickname': globalUser.nickname,
        'userInfo.coupleCode': globalUser.invite_code || config.mockUser.coupleCode,
      })
    } else {
      this.setData({
        'userInfo.nickname': config.mockUser.nickname,
        'userInfo.coupleCode': config.mockUser.coupleCode,
      })
    }
  },

  async loadStats() {
    try {
      const coupleId = app.globalData.coupleId || config.mockUser.coupleId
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

  showAbout() {
    wx.showModal({
      title: '情侣点菜',
      content: '一款专为情侣设计的点餐小程序，让每一餐都充满爱意 💕',
      showCancel: false,
      confirmText: '知道了',
    })
  },
})
