// api.js - 接口封装
const app = getApp()

function getToken() {
  return wx.getStorageSync('token') || ''
}

function request(url, options = {}) {
  const token = getToken()
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${app.globalData.apiBase}${url}`,
      method: options.method || 'GET',
      data: options.data,
      header: {
        'content-type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.header,
      },
      success(res) {
        if (res.statusCode === 401) {
          wx.removeStorageSync('token')
          wx.removeStorageSync('userInfo')
          wx.removeStorageSync('coupleId')
          app.globalData.userInfo = null
          app.globalData.coupleId = null
          wx.showToast({ title: '登录已过期，请重新登录', icon: 'none' })
          setTimeout(() => {
            wx.reLaunch({ url: '/pages/login/login' })
          }, 1500)
          reject({ statusCode: 401, message: '登录已过期' })
          return
        }
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data)
        } else {
          reject(res)
        }
      },
      fail: reject,
    })
  })
}

function mockPayment(orderInfo) {
  return new Promise((resolve) => {
    wx.showModal({
      title: '模拟支付',
      content: `支付金额: ¥${orderInfo.total_amount}\n(开发模式，点击确认模拟支付成功)`,
      confirmText: '确认支付',
      cancelText: '取消',
      success(res) {
        if (res.confirm) {
          setTimeout(() => {
            resolve({ success: true })
          }, 500)
        } else {
          resolve({ success: false, message: '用户取消支付' })
        }
      },
    })
  })
}

function realPayment(paymentParams) {
  return new Promise((resolve, reject) => {
    wx.requestPayment({
      timeStamp: paymentParams.timeStamp,
      nonceStr: paymentParams.nonceStr,
      package: paymentParams.package,
      signType: paymentParams.signType || 'MD5',
      paySign: paymentParams.paySign,
      success() {
        resolve({ success: true })
      },
      fail(err) {
        if (err.errMsg.includes('cancel')) {
          resolve({ success: false, message: '用户取消支付' })
        } else {
          reject(err)
        }
      },
    })
  })
}

module.exports = {
  sendCode: (phone) => request('/api/user/sendCode', { method: 'POST', data: { phone } }),
  login: (phone, code) => request('/api/user/login', { method: 'POST', data: { phone, code } }),
  quickLogin: (phone) => request('/api/user/quickLogin', { method: 'POST', data: { phone } }),
  getProfile: () => request('/api/user/profile'),
  updateProfile: (data) => request('/api/user/profile', { method: 'PUT', data }),
  generateCoupleCode: () => request('/api/user/couple/generateCode', { method: 'POST' }),
  bindCoupleByCode: (code) => request('/api/user/couple/bindByCode', { method: 'POST', data: { code } }),
  getCoupleInfo: () => request('/api/user/couple/info'),
  getRestaurants: () => request('/api/restaurants'),
  getRestaurant: (id) => request(`/api/restaurants/${id}`),
  getMenu: (id) => request(`/api/restaurants/${id}/menu`),
  getCloudCart: (restaurantId) => request(`/api/cart?restaurant_id=${restaurantId}`),
  addCloudCart: (data) => request('/api/cart/add', { method: 'POST', data }),
  updateCloudCart: (data) => request('/api/cart/update', { method: 'POST', data }),
  removeCloudCart: (data) => request('/api/cart/remove', { method: 'POST', data }),
  clearCloudCart: (data) => request('/api/cart/clear', { method: 'POST', data }),
  createOrder: (data) => request('/api/orders', { method: 'POST', data }),
  getOrders: () => request('/api/orders'),
  getOrderItems: (orderId) => request(`/api/orders/${orderId}/items`),
  getPaymentParams: (orderId) => request(`/api/orders/${orderId}/pay`, { method: 'POST' }),
  mockPayment,
  realPayment,
  healthCheck: () => request('/api/health'),
}
