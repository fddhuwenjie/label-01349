// pages/cart/cart.js
const api = require('../../utils/api')
const config = require('../../config')
const app = getApp()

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
    const total = this.data.items.reduce((s, i) => s + parseFloat(i.price) * i.quantity, 0).toFixed(2)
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
    const { restaurantId, items, total } = this.data
    if (items.length === 0) {
      wx.showToast({ title: '购物车是空的', icon: 'none' })
      return
    }

    if (this.data.submitting) return
    this.setData({ submitting: true })

    // 获取当前用户ID
    const userId = app.globalData.userInfo?.id || wx.getStorageSync('userInfo')?.id || config.mockUser.userId
    const orderItems = items.map((i) => ({
      dish_id: i.dish_id,
      user_id: userId,
      quantity: i.quantity,
    }))

    wx.showLoading({ title: '创建订单中' })
    try {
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
        wx.hideLoading()
        wx.showToast({ title: '请先登录', icon: 'none' })
        setTimeout(() => {
          wx.redirectTo({ url: '/pages/login/login' })
        }, 1500)
        this.setData({ submitting: false })
        return
      }

      // 1. 创建订单
      const res = await api.createOrder({
        couple_id: coupleId,
        restaurant_id: parseInt(restaurantId),
        table_number: this.data.tableNumber,
        note: this.data.remark,
        items: orderItems,
      })
      
      if (res.code !== 0) {
        wx.hideLoading()
        wx.showToast({ title: res.message || '下单失败', icon: 'none' })
        this.setData({ submitting: false })
        return
      }

      const orderId = res.data.id
      const totalAmount = res.data.total_amount

      wx.hideLoading()

      // 2. 发起支付
      let payResult
      if (app.globalData.paymentMode === 'mock') {
        // 模拟支付
        payResult = await api.mockPayment({ order_id: orderId, total_amount: totalAmount })
      } else {
        // 真实微信支付
        wx.showLoading({ title: '获取支付参数' })
        try {
          const payParams = await api.getPaymentParams(orderId)
          wx.hideLoading()
          if (payParams.code === 0) {
            payResult = await api.realPayment(payParams.data)
          } else {
            throw new Error(payParams.message || '获取支付参数失败')
          }
        } catch (e) {
          wx.hideLoading()
          wx.showToast({ title: e.message || '支付失败', icon: 'none' })
          this.setData({ submitting: false })
          return
        }
      }

      // 3. 处理支付结果
      if (payResult.success) {
        wx.removeStorageSync(`cart_${restaurantId}`)
        wx.showToast({ title: '支付成功', icon: 'success' })
        setTimeout(() => {
          wx.switchTab({ url: '/pages/orders/orders' })
        }, 1500)
      } else {
        wx.showToast({ title: payResult.message || '支付取消', icon: 'none' })
      }
    } catch (e) {
      wx.hideLoading()
      wx.showToast({ title: '网络错误', icon: 'none' })
    }
    this.setData({ submitting: false })
  },
})
