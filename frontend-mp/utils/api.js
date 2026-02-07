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

module.exports = {
  getRestaurants: () => request('/api/restaurants'),
  getRestaurant: (id) => request(`/api/restaurants/${id}`),
  getMenu: (id) => request(`/api/restaurants/${id}/menu`),
  createOrder: (data) => request('/api/orders', { method: 'POST', data }),
  getOrders: (coupleId) => request(`/api/orders?couple_id=${coupleId}`),
  getOrderItems: (orderId) => request(`/api/orders/${orderId}/items`),
}
