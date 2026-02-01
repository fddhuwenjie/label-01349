// pages/orders/orders.js
const api = require('../../utils/api')

Page({
  data: {
    orders: [],
    loading: true,
  },

  onLoad() {
    this.loadOrders()
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 })
    }
  },

  onPullDownRefresh() {
    this.loadOrders().then(() => wx.stopPullDownRefresh())
  },

  async loadOrders() {
    try {
      const res = await api.getOrders(1) // couple_id = 1
      if (res.code === 0) {
        this.setData({ orders: res.data, loading: false })
      }
    } catch (e) {
      this.setData({ loading: false })
    }
  },

  getStatusText(status) {
    const map = {
      pending: '待确认',
      confirmed: '已确认',
      preparing: '制作中',
      completed: '已完成',
      cancelled: '已取消',
    }
    return map[status] || status
  },
})
