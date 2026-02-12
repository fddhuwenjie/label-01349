// api.js - 接口封装
const app = getApp()

function request(url, options = {}) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${app.globalData.apiBase}${url}`,
      method: options.method || 'GET',
      data: options.data,
      header: {
        'content-type': 'application/json',
        ...options.header,
      },
      success(res) {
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

// 模拟支付 - 开发测试用
function mockPayment(orderInfo) {
  return new Promise((resolve) => {
    wx.showModal({
      title: '模拟支付',
      content: `支付金额: ¥${orderInfo.total_amount}\n(开发模式，点击确认模拟支付成功)`,
      confirmText: '确认支付',
      cancelText: '取消',
      success(res) {
        if (res.confirm) {
          // 模拟支付延迟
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

// 真实微信支付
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
  // 登录
  login: (phone) => request('/api/login', { method: 'POST', data: { phone } }),
  getRestaurants: () => request('/api/restaurants'),
  getRestaurant: (id) => request(`/api/restaurants/${id}`),
  getMenu: (id) => request(`/api/restaurants/${id}/menu`),
  createOrder: (data) => request('/api/orders', { method: 'POST', data }),
  getOrders: (coupleId) => request(`/api/orders?couple_id=${coupleId}`),
  getOrderItems: (orderId) => request(`/api/orders/${orderId}/items`),
  // 获取支付参数（真实支付时需要后端返回）
  getPaymentParams: (orderId) => request(`/api/orders/${orderId}/pay`, { method: 'POST' }),
  // 支付接口
  mockPayment,
  realPayment,
}
