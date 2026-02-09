// pages/orders/orders.js
const api = require('../../utils/api')

Page({
  data: {
    orders: [],
    loading: true,
    expandedId: null, // 当前展开的订单ID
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
    this.loadOrders().then(() => wx.stopPullDownRefresh())
  },

  async loadOrders() {
    try {
      const res = await api.getOrders(1) // couple_id = 1
      if (res.code === 0) {
        // 确保 orders 是数组
        const orders = Array.isArray(res.data) ? res.data : []
        this.setData({ orders: orders, loading: false })
      } else {
        this.setData({ orders: [], loading: false })
      }
    } catch (e) {
      console.error('加载订单失败:', e)
      this.setData({ orders: [], loading: false })
    }
  },

  async toggleDetail(e) {
    const orderId = e.currentTarget.dataset.id
    const { expandedId, orderItems } = this.data

    // 点击同一个则收起
    if (expandedId === orderId) {
      this.setData({ expandedId: null })
      return
    }

    // 展开新的订单
    this.setData({ expandedId: orderId })

    // 如果没有缓存，加载明细
    if (!orderItems[orderId]) {
      try {
        const res = await api.getOrderItems(orderId)
        if (res.code === 0) {
          this.setData({
            [`orderItems.${orderId}`]: res.data
          })
        }
      } catch (e) {
        console.error('加载订单明细失败', e)
      }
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
