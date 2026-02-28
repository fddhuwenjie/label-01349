// pages/index/index.js
const api = require('../../utils/api')
const { onImgError } = require('../../utils/image')
const app = getApp()

Page({
  onImgError,
  data: {
    restaurants: [],
    loading: true,
  },

  onLoad() {
    this.loadRestaurants()
  },

  onShow() {
    // 检查登录状态
    if (!app.globalData.userInfo) {
      wx.redirectTo({ url: '/pages/login/login' })
      return
    }
    
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 })
    }
  },

  onPullDownRefresh() {
    this.loadRestaurants().then(() => wx.stopPullDownRefresh())
  },

  async loadRestaurants() {
    try {
      const res = await api.getRestaurants()
      if (res.code === 0) {
        this.setData({ restaurants: res.data, loading: false })
      }
    } catch (e) {
      this.setData({ loading: false })
      wx.showToast({ title: '加载失败', icon: 'none' })
    }
  },

  goRestaurant(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/restaurant/restaurant?id=${id}`,
    })
  },
})
