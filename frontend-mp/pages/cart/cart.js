// pages/cart/cart.js
const api = require('../../utils/api')
const { onImgError } = require('../../utils/image')
const app = getApp()

Page({
  onImgError,
  data: {
    restaurantId: null,
    restaurantName: '',
    tableNumber: '',
    items: [],
    total: '0.00',
    submitting: false,
    remark: '',
    isMockPayment: true, // 是否为模拟支付模式
  },

  onLoad(options) {
    const restaurantId = options.restaurant
    const tableNumber = options.table || ''
    // 从全局配置获取支付模式
    const isMockPayment = app.globalData.paymentMode === 'mock'
    this.setData({ restaurantId, tableNumber, isMockPayment })
    this.loadRestaurantName(restaurantId)
    this.loadCloudCart(restaurantId)
  },

  // 页面显示时自动刷新购物车，实现情侣间实时同步
  onShow() {
    if (this.data.restaurantId) {
      this.loadCloudCart(this.data.restaurantId)
    }
  },

  async loadCloudCart(restaurantId) {
    wx.showLoading({ title: '加载中' })
    try {
      const res = await api.getCloudCart(restaurantId)
      if (res.code === 0) {
        const items = res.data.map(item => ({
          dish_id: item.dish_id,
          name: item.dish_name,
          price: item.dish_price,
          image: item.dish_image,
          quantity: item.quantity,
          user_id: item.user_id,
          user_nickname: item.user_nickname,
          updated_at: item.updated_at,
        }))
        const total = items.reduce((s, i) => s + parseFloat(i.price) * i.quantity, 0).toFixed(2)
        this.setData({ items, total })
      } else {
        wx.showToast({ title: res.message || '加载购物车失败', icon: 'none' })
      }
    } catch (e) {
      if (e.statusCode !== 401) {
        wx.showToast({ title: '网络异常，请检查连接', icon: 'none' })
      }
    }
    wx.hideLoading()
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

  async minus(e) {
    const idx = e.currentTarget.dataset.idx
    const item = this.data.items[idx]
    const userId = app.getUserId()

    if (item.user_id !== userId) {
      wx.showToast({ title: '只能修改自己加的菜', icon: 'none' })
      return
    }

    const newQty = item.quantity - 1
    try {
      const res = await api.updateCloudCart({
        restaurant_id: parseInt(this.data.restaurantId),
        dish_id: item.dish_id,
        quantity: newQty,
        expected_updated_at: item.updated_at,
      })
      if (res.code === 0) {
        this.refreshFromCloud(res.data)
      } else {
        wx.showToast({ title: res.message || '操作失败', icon: 'none' })
      }
    } catch (err) {
      if (err.statusCode !== 401) {
        wx.showToast({ title: '网络异常', icon: 'none' })
      }
    }
  },

  async plus(e) {
    const idx = e.currentTarget.dataset.idx
    const item = this.data.items[idx]
    const userId = app.getUserId()

    if (item.user_id !== userId) {
      wx.showToast({ title: '只能修改自己加的菜', icon: 'none' })
      return
    }

    try {
      const res = await api.updateCloudCart({
        restaurant_id: parseInt(this.data.restaurantId),
        dish_id: item.dish_id,
        quantity: item.quantity + 1,
        expected_updated_at: item.updated_at,
      })
      if (res.code === 0) {
        this.refreshFromCloud(res.data)
      } else {
        wx.showToast({ title: res.message || '操作失败', icon: 'none' })
      }
    } catch (err) {
      if (err.statusCode !== 401) {
        wx.showToast({ title: '网络异常', icon: 'none' })
      }
    }
  },

  refreshFromCloud(cloudItems) {
    const items = cloudItems.map(item => ({
      dish_id: item.dish_id,
      name: item.dish_name,
      price: item.dish_price,
      image: item.dish_image,
      quantity: item.quantity,
      user_id: item.user_id,
      user_nickname: item.user_nickname,
      updated_at: item.updated_at,
    }))
    const total = items.reduce((s, i) => s + parseFloat(i.price) * i.quantity, 0).toFixed(2)
    this.setData({ items, total })
  },

  async submit() {
    const { restaurantId, items } = this.data
    if (items.length === 0) {
      wx.showToast({ title: '购物车是空的', icon: 'none' })
      return
    }

    if (!app.isLoggedIn()) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      setTimeout(() => wx.redirectTo({ url: '/pages/login/login' }), 1500)
      return
    }

    if (this.data.submitting) return
    this.setData({ submitting: true })

    const orderItems = items.map((i) => ({
      dish_id: i.dish_id,
      user_id: i.user_id,
      quantity: i.quantity,
    }))

    wx.showLoading({ title: '创建订单中' })
    try {
      const res = await api.createOrder({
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

      await api.clearCloudCart({
        restaurant_id: parseInt(restaurantId),
      })

      wx.hideLoading()

      let payResult
      if (app.globalData.paymentMode === 'mock') {
        // 模拟支付模式 - 显示提示
        wx.showModal({
          title: '演示模式',
          content: '当前为模拟支付，点击确定模拟支付成功',
          showCancel: true,
          confirmText: '确定支付',
          cancelText: '取消',
          success: async (modalRes) => {
            if (modalRes.confirm) {
              payResult = await api.mockPayment({ order_id: orderId, total_amount: totalAmount })
              this.handlePayResult(payResult)
            } else {
              wx.showToast({ title: '支付取消', icon: 'none' })
              this.setData({ submitting: false })
            }
          }
        })
        return
      } else {
        // 真实支付模式
        wx.showLoading({ title: '获取支付参数' })
        try {
          const payParams = await api.getPaymentParams(orderId)
          wx.hideLoading()
          if (payParams.code === 0) {
            payResult = await api.realPayment(payParams.data)
            this.handlePayResult(payResult)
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
    } catch (e) {
      wx.hideLoading()
      if (e.statusCode !== 401) {
        wx.showToast({ title: '网络错误，请稍后重试', icon: 'none' })
      }
    }
    this.setData({ submitting: false })
  },

  // 处理支付结果
  handlePayResult(payResult) {
    if (payResult.success) {
      wx.showToast({ title: '支付成功', icon: 'success' })
      setTimeout(() => {
        wx.switchTab({ url: '/pages/orders/orders' })
      }, 1500)
    } else {
      wx.showToast({ title: payResult.message || '支付取消', icon: 'none' })
    }
    this.setData({ submitting: false })
  },
})
