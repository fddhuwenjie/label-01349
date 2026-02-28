// pages/orders/orders.js
const api = require('../../utils/api')
const config = require('../../config')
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
    // 优先从 globalData 获取，否则从 storage 获取
    let coupleId = app.globalData.coupleId
    if (!coupleId) {
      coupleId = wx.getStorageSync('coupleId')
      if (coupleId) {
        app.globalData.coupleId = coupleId
      }
    }
    
    if (!coupleId) {
      coupleId = config.mockUser.coupleId
    }

    if (!coupleId) {
      this.setData({ orders: [], loading: false })
      return
    }
    
    try {
      const res = await api.getOrders(coupleId)
      if (res.code === 0) {
        // 确保 orders 是数组，并格式化时间
        const orders = (Array.isArray(res.data) ? res.data : []).map(order => ({
          ...order,
          created_at_formatted: this.formatTime(order.created_at)
        }))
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

  // 格式化时间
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
