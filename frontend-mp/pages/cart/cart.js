// pages/cart/cart.js
const api = require('../../utils/api')

Page({
  data: {
    restaurantId: null,
    restaurantName: '',
    tableNumber: '',
    items: [],
    total: '0.00',
    submitting: false,
    remark: '',
  },

  onLoad(options) {
    const restaurantId = options.restaurant
    const tableNumber = options.table || ''
    const items = wx.getStorageSync(`cart_${restaurantId}`) || []
    const total = items.reduce((s, i) => s + parseFloat(i.price) * i.quantity, 0).toFixed(2)
    
    this.setData({ restaurantId, tableNumber, items, total })
    this.loadRestaurantName(restaurantId)
  },

  onRemarkInput(e) {
    this.setData({ remark: e.detail.value })
  },

  async loadRestaurantName(id) {
    try {
      const res = await api.getRestaurant(id)
      if (res.code === 0) {
        this.setData({ restaurantName: res.data.name })
      }
    } catch (e) {}
  },

  updateTotal() {
    const total = this.data.items.reduce((s, i) => s + i.price * i.quantity, 0).toFixed(2)
    this.setData({ total })
    wx.setStorageSync(`cart_${this.data.restaurantId}`, this.data.items)
  },

  minus(e) {
    const idx = e.currentTarget.dataset.idx
    const items = [...this.data.items]
    if (items[idx].quantity > 1) {
      items[idx].quantity--
    } else {
      items.splice(idx, 1)
    }
    this.setData({ items })
    this.updateTotal()
  },

  plus(e) {
    const idx = e.currentTarget.dataset.idx
    const items = [...this.data.items]
    items[idx].quantity++
    this.setData({ items })
    this.updateTotal()
  },

  async submit() {
    const { restaurantId, items } = this.data
    if (items.length === 0) {
      wx.showToast({ title: '购物车是空的', icon: 'none' })
      return
    }

    if (this.data.submitting) return
    this.setData({ submitting: true })

    const orderItems = items.map((i) => ({
      dish_id: i.dish_id,
      user_id: 1,
      quantity: i.quantity,
    }))

    wx.showLoading({ title: '提交中' })
    try {
      const res = await api.createOrder({
        couple_id: 1,
        restaurant_id: parseInt(restaurantId),
        table_number: this.data.tableNumber,
        note: this.data.remark,
        items: orderItems,
      })
      wx.hideLoading()
      
      if (res.code === 0) {
        wx.removeStorageSync(`cart_${restaurantId}`)
        wx.showToast({ title: '下单成功', icon: 'success' })
        setTimeout(() => {
          wx.switchTab({ url: '/pages/orders/orders' })
        }, 1500)
      } else {
        wx.showToast({ title: res.message || '下单失败', icon: 'none' })
      }
    } catch (e) {
      wx.hideLoading()
      wx.showToast({ title: '网络错误', icon: 'none' })
    }
    this.setData({ submitting: false })
  },
})
