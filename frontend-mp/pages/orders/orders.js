// pages/orders/orders.js
const api = require('../../utils/api')
const { onImgError } = require('../../utils/image')
const app = getApp()

Page({
  onImgError,
  data: {
    orders: [],
    loading: true,
    orderItems: {},
  },

  onLoad() {
    this.loadOrders()
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 })
    }
    this.loadOrders()
  },

  onPullDownRefresh() {
    wx.showNavigationBarLoading()
    this.loadOrders().then(() => {
      wx.hideNavigationBarLoading()
      wx.stopPullDownRefresh()
    })
  },

  async loadOrders() {
    if (!app.isLoggedIn()) {
      this.setData({ orders: [], loading: false })
      return
    }

    try {
      const res = await api.getOrders()
      if (res.code === 0) {
        const orders = (Array.isArray(res.data) ? res.data : []).map(order => ({
          ...order,
          created_at_formatted: this.formatTime(order.created_at)
        }))
        this.setData({ orders, loading: false })
        orders.forEach(order => {
          this.loadOrderItems(order.id)
        })
      } else {
        wx.showToast({ title: res.message || '加载订单失败', icon: 'none' })
        this.setData({ orders: [], loading: false })
      }
    } catch (e) {
      if (e.statusCode !== 401) {
        wx.showToast({ title: '网络异常，请检查连接', icon: 'none' })
      }
      this.setData({ orders: [], loading: false })
    }
  },

  async loadOrderItems(orderId) {
    const { orderItems } = this.data
    if (orderItems[orderId]) return

    try {
      const res = await api.getOrderItems(orderId)
      if (res.code === 0 && Array.isArray(res.data)) {
        this.setData({
          [`orderItems.${orderId}`]: res.data
        })
      } else {
        this.setData({
          [`orderItems.${orderId}`]: []
        })
      }
    } catch (e) {
      console.error('加载订单明细失败', e)
      this.setData({
        [`orderItems.${orderId}`]: []
      })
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

  formatTime(dateStr) {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    const month = date.getMonth() + 1
    const day = date.getDate()
    const hour = date.getHours().toString().padStart(2, '0')
    const minute = date.getMinutes().toString().padStart(2, '0')
    return `${month}月${day}日 ${hour}:${minute}`
  },
})
