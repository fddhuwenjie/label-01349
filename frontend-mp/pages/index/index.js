// pages/index/index.js
const api = require('../../utils/api')

Page({
  data: {
    restaurants: [],
    loading: true,
  },

  onLoad() {
    this.loadRestaurants()
  },

  onShow() {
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
