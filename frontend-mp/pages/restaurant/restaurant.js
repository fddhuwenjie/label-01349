// pages/restaurant/restaurant.js
const api = require('../../utils/api')

Page({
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
    // 飞入动画
    flyBalls: [],
    cartBounce: false,
  },

  cartPosition: null,

  onLoad(options) {
    const id = options.id
    this.setData({ id })
    this.loadData(id)
  },

  onReady() {
    this.getCartPosition()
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
        this.loadCart(id)
      }
    } catch (e) {
      wx.showToast({ title: '加载失败', icon: 'none' })
    }
    wx.hideLoading()
  },

  loadCart(restaurantId) {
    const cart = wx.getStorageSync(`cart_${restaurantId}`) || []
    this.updateCartData(cart)
  },

  updateCartData(cart) {
    const cartTotalCount = cart.reduce((s, i) => s + i.quantity, 0)
    const cartTotal = cart.reduce((s, i) => s + parseFloat(i.price) * i.quantity, 0).toFixed(2)
    
    const { menu } = this.data
    const updatedMenu = menu.map(cat => ({
      ...cat,
      dishes: cat.dishes.map(dish => ({
        ...dish,
        cartQty: cart.find(c => c.dish_id === dish.id)?.quantity || 0
      }))
    }))
    
    this.setData({ cart, cartTotalCount, cartTotal, menu: updatedMenu })
    wx.setStorageSync(`cart_${this.data.id}`, cart)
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
  },

  // 加入购物车（带飞入动画）
  addToCart(e) {
    const dish = e.currentTarget.dataset.dish
    const { cart } = this.data
    const existIndex = cart.findIndex((i) => i.dish_id === dish.id)
    let newCart

    if (existIndex > -1) {
      newCart = cart.map((item, index) =>
        index === existIndex ? { ...item, quantity: item.quantity + 1 } : item
      )
    } else {
      newCart = [...cart, {
        dish_id: dish.id,
        name: dish.name,
        price: dish.price,
        image: dish.image,
        quantity: 1
      }]
    }

    this.updateCartData(newCart)
    this.triggerFlyAnimation(e)
  },

  triggerFlyAnimation(e) {
    if (!this.cartPosition) {
      this.getCartPosition()
      return
    }

    const touch = e.touches && e.touches[0]
    let startX, startY

    if (touch) {
      startX = touch.clientX
      startY = touch.clientY
    } else {
      const query = wx.createSelectorQuery()
      query.selectAll('.add-btn').boundingClientRect(rects => {
        // fallback: if no touch info, skip animation
      }).exec()
      return
    }

    const endX = this.cartPosition.x
    const endY = this.cartPosition.y
    const id = Date.now()

    const balls = [...this.data.flyBalls, {
      id,
      startX,
      startY,
      endX,
      endY,
      show: true,
    }]

    this.setData({ flyBalls: balls })

    // 启动动画：先设置起始位置，下一帧移动到终点
    setTimeout(() => {
      const updated = this.data.flyBalls.map(b => 
        b.id === id ? { ...b, animating: true } : b
      )
      this.setData({ flyBalls: updated })
    }, 30)

    // 动画结束后清理小球，触发购物车弹跳
    setTimeout(() => {
      const cleaned = this.data.flyBalls.filter(b => b.id !== id)
      this.setData({ flyBalls: cleaned, cartBounce: true })
      setTimeout(() => this.setData({ cartBounce: false }), 400)
    }, 500)
  },

  minusItem(e) {
    const dishId = e.currentTarget.dataset.id
    const { cart } = this.data
    const existIndex = cart.findIndex((i) => i.dish_id === dishId)
    
    if (existIndex > -1) {
      let newCart
      if (cart[existIndex].quantity > 1) {
        newCart = cart.map((item, index) =>
          index === existIndex ? { ...item, quantity: item.quantity - 1 } : item
        )
      } else {
        newCart = cart.filter((_, index) => index !== existIndex)
      }
      this.updateCartData(newCart)
    }
  },

  plusItem(e) {
    const dishId = e.currentTarget.dataset.id
    const { cart } = this.data
    const newCart = cart.map((item) =>
      item.dish_id === dishId ? { ...item, quantity: item.quantity + 1 } : item
    )
    this.updateCartData(newCart)
  },

  toggleCartPopup() {
    if (this.data.cartTotalCount === 0) return
    this.setData({ showCartPopup: !this.data.showCartPopup })
  },

  hideCartPopup() {
    this.setData({ showCartPopup: false })
  },

  stopPropagation() {},

  clearCart() {
    wx.showModal({
      title: '提示',
      content: '确定要清空购物车吗？',
      success: (res) => {
        if (res.confirm) {
          this.updateCartData([])
          this.setData({ showCartPopup: false })
        }
      }
    })
  },

  goCheckout() {
    if (this.data.cartTotalCount === 0) {
      wx.showToast({ title: '请先添加菜品', icon: 'none' })
      return
    }
    wx.navigateTo({
      url: `/pages/cart/cart?restaurant=${this.data.id}&table=${this.data.tableNumber}`,
    })
  },
})
