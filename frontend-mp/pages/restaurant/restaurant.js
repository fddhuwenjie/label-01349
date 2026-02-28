// pages/restaurant/restaurant.js
const api = require('../../utils/api')
const { onImgError } = require('../../utils/image')
const app = getApp()

Page({
  onImgError,
  data: {
    id: null,
    restaurant: null,
    menu: [],
    cart: [],
    cartTotalCount: 0,
    cartTotal: '0.00',
    showCartPopup: false,
    showTableModal: true,
    tableNumber: '',
    tables: ['A1', 'A2', 'A3', 'A4', 'B1', 'B2', 'B3', 'B4', 'C1', 'C2', 'C3', 'C4'],
    flyBalls: [],
    cartBounce: false,
    partnerHint: '',
  },

  cartPosition: null,
  pollTimer: null,
  lastCartJson: '',

  onLoad(options) {
    const id = options.id
    this.setData({ id })
    this.loadData(id)
  },

  onReady() {
    this.getCartPosition()
  },

  onUnload() {
    this.stopPolling()
  },

  onHide() {
    this.stopPolling()
  },

  onShow() {
    if (!this.data.showTableModal && this.data.id) {
      this.startPolling()
    }
  },

  getCartPosition() {
    wx.createSelectorQuery()
      .select('.cart-icon-wrapper')
      .boundingClientRect(rect => {
        if (rect) {
          this.cartPosition = {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
          }
        }
      })
      .exec()
  },

  async loadData(id) {
    wx.showLoading({ title: '加载中' })
    try {
      const [rRes, mRes] = await Promise.all([
        api.getRestaurant(id),
        api.getMenu(id),
      ])
      if (rRes.code === 0 && mRes.code === 0) {
        this.setData({ restaurant: rRes.data, menu: mRes.data })
      } else {
        wx.showToast({ title: rRes.message || mRes.message || '加载失败', icon: 'none' })
      }
    } catch (e) {
      if (e.statusCode !== 401) {
        wx.showToast({ title: '网络异常，请检查连接', icon: 'none' })
      }
    }
    wx.hideLoading()
  },

  async loadCloudCart() {
    try {
      const restaurantId = this.data.id
      const res = await api.getCloudCart(restaurantId)
      if (res.code === 0) {
        this.applyCloudCart(res.data)
      }
    } catch (e) {
      if (e.statusCode !== 401) {
        console.error('加载云购物车失败', e)
      }
    }
  },

  applyCloudCart(cloudItems) {
    const userId = app.getUserId()
    const newJson = JSON.stringify(cloudItems.map(i => ({ d: i.dish_id, u: i.user_id, q: i.quantity })))
    const changed = newJson !== this.lastCartJson
    this.lastCartJson = newJson

    const cart = cloudItems.map(item => ({
      dish_id: item.dish_id,
      name: item.dish_name,
      price: item.dish_price,
      image: item.dish_image,
      quantity: item.quantity,
      user_id: item.user_id,
      user_nickname: item.user_nickname,
      updated_at: item.updated_at,
    }))

    const cartTotalCount = cart.reduce((s, i) => s + i.quantity, 0)
    const cartTotal = cart.reduce((s, i) => s + parseFloat(i.price) * i.quantity, 0).toFixed(2)

    const { menu } = this.data
    const updatedMenu = menu.map(cat => ({
      ...cat,
      dishes: cat.dishes.map(dish => {
        const inCart = cart.filter(c => c.dish_id === dish.id)
        const totalQty = inCart.reduce((s, c) => s + c.quantity, 0)
        return { ...dish, cartQty: totalQty }
      })
    }))

    this.setData({ cart, cartTotalCount, cartTotal, menu: updatedMenu })

    if (changed && cloudItems.length > 0) {
      const partnerItems = cloudItems.filter(i => i.user_id !== userId)
      if (partnerItems.length > 0) {
        const latest = partnerItems[partnerItems.length - 1]
        this.setData({ partnerHint: `${latest.user_nickname} 加了 ${latest.dish_name}` })
        setTimeout(() => this.setData({ partnerHint: '' }), 3000)
      }
    }
  },

  startPolling() {
    this.stopPolling()
    this.loadCloudCart()
    this.pollTimer = setInterval(() => {
      this.loadCloudCart()
    }, 3000)
  },

  stopPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer)
      this.pollTimer = null
    }
  },

  selectTable(e) {
    const table = e.currentTarget.dataset.table
    this.setData({ tableNumber: table })
  },

  confirmTable() {
    if (!this.data.tableNumber) {
      wx.showToast({ title: '请选择桌号', icon: 'none' })
      return
    }
    this.setData({ showTableModal: false })
    wx.showToast({ title: `${this.data.tableNumber}号桌`, icon: 'none' })
    setTimeout(() => this.getCartPosition(), 300)
    this.startPolling()
  },

  async addToCart(e) {
    const dish = e.currentTarget.dataset.dish
    const restaurantId = this.data.id

    try {
      const res = await api.addCloudCart({
        restaurant_id: parseInt(restaurantId),
        dish_id: dish.id,
        quantity: 1,
      })
      if (res.code === 0) {
        this.applyCloudCart(res.data)
      } else {
        wx.showToast({ title: res.message || '加入失败', icon: 'none' })
      }
    } catch (err) {
      if (err.statusCode !== 401) {
        wx.showToast({ title: '网络异常', icon: 'none' })
      }
    }

    this.triggerFlyAnimation(e)
  },

  async minusItem(e) {
    const dishId = e.currentTarget.dataset.id
    const userId = app.getUserId()
    const restaurantId = this.data.id

    const myItem = this.data.cart.find(i => i.dish_id === dishId && i.user_id === userId)
    if (!myItem) return

    try {
      const newQty = myItem.quantity - 1
      const res = await api.updateCloudCart({
        restaurant_id: parseInt(restaurantId),
        dish_id: dishId,
        quantity: newQty,
        expected_updated_at: myItem.updated_at,
      })
      if (res.code === 0) {
        this.applyCloudCart(res.data)
      } else {
        wx.showToast({ title: res.message || '操作失败', icon: 'none' })
      }
    } catch (err) {
      if (err.statusCode !== 401) {
        wx.showToast({ title: '网络异常', icon: 'none' })
      }
    }
  },

  async plusItem(e) {
    const dishId = e.currentTarget.dataset.id
    const userId = app.getUserId()
    const restaurantId = this.data.id

    const myItem = this.data.cart.find(i => i.dish_id === dishId && i.user_id === userId)
    const newQty = myItem ? myItem.quantity + 1 : 1

    try {
      const res = await api.updateCloudCart({
        restaurant_id: parseInt(restaurantId),
        dish_id: dishId,
        quantity: newQty,
        expected_updated_at: myItem ? myItem.updated_at : undefined,
      })
      if (res.code === 0) {
        this.applyCloudCart(res.data)
      } else {
        wx.showToast({ title: res.message || '操作失败', icon: 'none' })
      }
    } catch (err) {
      if (err.statusCode !== 401) {
        wx.showToast({ title: '网络异常', icon: 'none' })
      }
    }
  },

  triggerFlyAnimation(e) {
    if (!this.cartPosition) {
      this.getCartPosition()
      return
    }

    const touch = e.touches && e.touches[0]
    if (!touch) return

    const startX = touch.clientX
    const startY = touch.clientY
    const endX = this.cartPosition.x
    const endY = this.cartPosition.y
    const id = Date.now()

    const balls = [...this.data.flyBalls, { id, startX, startY, endX, endY, show: true }]
    this.setData({ flyBalls: balls })

    setTimeout(() => {
      const updated = this.data.flyBalls.map(b =>
        b.id === id ? { ...b, animating: true } : b
      )
      this.setData({ flyBalls: updated })
    }, 30)

    setTimeout(() => {
      const cleaned = this.data.flyBalls.filter(b => b.id !== id)
      this.setData({ flyBalls: cleaned, cartBounce: true })
      setTimeout(() => this.setData({ cartBounce: false }), 400)
    }, 500)
  },

  toggleCartPopup() {
    if (this.data.cartTotalCount === 0) return
    this.setData({ showCartPopup: !this.data.showCartPopup })
  },

  hideCartPopup() {
    this.setData({ showCartPopup: false })
  },

  stopPropagation() {},

  async clearCart() {
    wx.showModal({
      title: '提示',
      content: '确定要清空购物车吗？（将清空双方所选菜品）',
      success: async (res) => {
        if (res.confirm) {
          try {
            const restaurantId = this.data.id
            const r = await api.clearCloudCart({
              restaurant_id: parseInt(restaurantId),
            })
            if (r.code === 0) {
              this.applyCloudCart([])
              this.setData({ showCartPopup: false })
            } else {
              wx.showToast({ title: r.message || '清空失败', icon: 'none' })
            }
          } catch (err) {
            if (err.statusCode !== 401) {
              wx.showToast({ title: '网络异常', icon: 'none' })
            }
          }
        }
      }
    })
  },

  goCheckout() {
    if (this.data.cartTotalCount === 0) {
      wx.showToast({ title: '请先添加菜品', icon: 'none' })
      return
    }
    this.stopPolling()
    wx.navigateTo({
      url: `/pages/cart/cart?restaurant=${this.data.id}&table=${this.data.tableNumber}`,
    })
  },
})
