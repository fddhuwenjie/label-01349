// pages/orders/orders.js
const api = require('../../utils/api')
const app = getApp()

Page({
  data: {
    orders: [],
    loading: true,
    orderItems: {},   // 订单明细缓存 { orderId: items[] }
  },

  onLoad() {
    this.loadOrders()
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 })
    }
    // 每次显示页面时刷新订单列表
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
    const coupleId = app.globalData.coupleId
    if (!coupleId) return
    
    try {
      const res = await api.getOrders(coupleId)
      if (res.code === 0) {
        // 确保 orders 是数组
        const orders = Array.isArray(res.data) ? res.data : []
        this.setData({ orders: orders, loading: false })
        // 默认展开所有订单明细
        orders.forEach(order => {
          this.loadOrderItems(order.id)
        })
      } else {
        this.setData({ orders: [], loading: false })
      }
    } catch (e) {
      console.error('加载订单失败:', e)
      this.setData({ orders: [], loading: false })
    }
  },

  async loadOrderItems(orderId) {
    const { orderItems } = this.data
    if (orderItems[orderId]) return // 已加载过
    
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
})
