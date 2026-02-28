// pages/profile/profile.js
const api = require('../../utils/api')
const app = getApp()

Page({
  data: {
    userInfo: {
      nickname: '',
      avatar: '',
      coupleCode: '',
      userId: null,
    },
    stats: {
      orders: 0,
      totalAmount: '0.00',
    },
    coupleInfo: null,
    hasBound: false,
    showBindModal: false,
    bindCode: '',
    showEditModal: false,
    editNickname: '',
  },

  onLoad() {
    this.initUserInfo()
    this.loadStats()
    this.loadCoupleInfo()
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 })
    }
    this.loadStats()
  },

  initUserInfo() {
    const globalUser = app.globalData.userInfo
    if (globalUser) {
      this.setData({
        'userInfo.nickname': globalUser.nickname,
        'userInfo.avatar': globalUser.avatar || '',
        'userInfo.coupleCode': globalUser.invite_code || '',
        'userInfo.userId': globalUser.id,
      })
    } else if (!app.isLoggedIn()) {
      this.setData({
        'userInfo.nickname': '未登录',
        'userInfo.avatar': '',
        'userInfo.coupleCode': '',
        'userInfo.userId': null,
      })
    }
  },

  async loadCoupleInfo() {
    if (!app.isLoggedIn()) return
    try {
      const res = await api.getCoupleInfo()
      if (res.code === 0 && res.data) {
        this.setData({
          coupleInfo: res.data,
          hasBound: res.data.status === 'active',
          'userInfo.coupleCode': res.data.invite_code,
        })
      } else {
        this.setData({ hasBound: false })
      }
    } catch (e) {
      if (e.statusCode !== 401) {
        console.error('加载情侣信息失败', e)
      }
    }
  },

  async loadStats() {
    if (!app.isLoggedIn()) return
    try {
      const res = await api.getOrders()
      if (res.code === 0 && res.data) {
        const orders = res.data
        const totalAmount = orders.reduce((sum, order) => sum + parseFloat(order.total_amount || 0), 0)
        this.setData({
          'stats.orders': orders.length,
          'stats.totalAmount': totalAmount.toFixed(2),
        })
      }
    } catch (e) {
      if (e.statusCode !== 401) {
        console.error('加载统计失败', e)
      }
    }
  },

  copyCode() {
    wx.setClipboardData({
      data: this.data.userInfo.coupleCode,
      success: () => {
        wx.showToast({ title: '已复制邀请码', icon: 'success' })
      },
    })
  },

  async generateCode() {
    if (!app.isLoggedIn()) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      return
    }
    try {
      wx.showLoading({ title: '生成中' })
      const res = await api.generateCoupleCode()
      wx.hideLoading()
      if (res.code === 0 && res.data) {
        this.setData({ 'userInfo.coupleCode': res.data.invite_code })
        app.globalData.coupleId = res.data.couple_id
        wx.setStorageSync('coupleId', res.data.couple_id)
        wx.showToast({ title: '邀请码已生成', icon: 'success' })
        this.loadCoupleInfo()
      } else {
        wx.showToast({ title: res.message || '生成失败', icon: 'none' })
      }
    } catch (e) {
      wx.hideLoading()
      if (e.statusCode !== 401) {
        wx.showToast({ title: '网络异常', icon: 'none' })
      }
    }
  },

  showBindInput() {
    this.setData({ showBindModal: true, bindCode: '' })
  },

  hideBindModal() {
    this.setData({ showBindModal: false })
  },

  onBindCodeInput(e) {
    this.setData({ bindCode: e.detail.value })
  },

  async confirmBind() {
    const code = this.data.bindCode.trim()
    if (!code) {
      wx.showToast({ title: '请输入邀请码', icon: 'none' })
      return
    }
    if (!app.isLoggedIn()) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      return
    }
    try {
      wx.showLoading({ title: '绑定中' })
      const res = await api.bindCoupleByCode(code)
      wx.hideLoading()
      if (res.code === 0 && res.data) {
        app.globalData.coupleId = res.data.couple_id
        wx.setStorageSync('coupleId', res.data.couple_id)
        this.setData({ showBindModal: false, hasBound: true })
        wx.showToast({ title: '绑定成功', icon: 'success' })
        this.loadCoupleInfo()
        this.loadStats()
      } else {
        wx.showToast({ title: res.message || '绑定失败', icon: 'none' })
      }
    } catch (e) {
      wx.hideLoading()
      if (e.statusCode !== 401) {
        wx.showToast({ title: '网络异常', icon: 'none' })
      }
    }
  },

  goOrders() {
    wx.switchTab({ url: '/pages/orders/orders' })
  },

  showAbout() {
    wx.showModal({
      title: '情侣点菜',
      content: '一款专为情侣设计的点餐小程序，让每一餐都充满爱意',
      showCancel: false,
      confirmText: '知道了',
    })
  },

  stopPropagation() {},

  // 显示编辑资料弹窗
  showEditProfile() {
    if (!app.isLoggedIn()) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      return
    }
    this.setData({
      showEditModal: true,
      editNickname: this.data.userInfo.nickname,
    })
  },

  hideEditModal() {
    this.setData({ showEditModal: false })
  },

  onEditNicknameInput(e) {
    this.setData({ editNickname: e.detail.value })
  },

  // 选择头像
  async chooseAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath
        // 这里可以上传到服务器，目前先用本地路径演示
        this.setData({ 'userInfo.avatar': tempFilePath })
        wx.showToast({ title: '头像已选择', icon: 'success' })
      }
    })
  },

  // 保存资料
  async saveProfile() {
    const nickname = this.data.editNickname.trim()
    if (!nickname) {
      wx.showToast({ title: '昵称不能为空', icon: 'none' })
      return
    }
    if (nickname.length > 20) {
      wx.showToast({ title: '昵称最多20个字符', icon: 'none' })
      return
    }

    try {
      wx.showLoading({ title: '保存中' })
      const res = await api.updateProfile({ nickname })
      wx.hideLoading()

      if (res.code === 0 && res.data) {
        // 更新本地和全局数据
        this.setData({
          'userInfo.nickname': res.data.nickname,
          showEditModal: false,
        })
        app.globalData.userInfo.nickname = res.data.nickname
        wx.setStorageSync('userInfo', app.globalData.userInfo)
        wx.showToast({ title: '保存成功', icon: 'success' })
      } else {
        wx.showToast({ title: res.message || '保存失败', icon: 'none' })
      }
    } catch (e) {
      wx.hideLoading()
      if (e.statusCode !== 401) {
        wx.showToast({ title: '网络异常', icon: 'none' })
      }
    }
  },

  logout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          app.globalData.token = null
          app.globalData.userInfo = null
          app.globalData.coupleId = null
          wx.clearStorageSync()
          wx.reLaunch({ url: '/pages/index/index' })
        }
      },
    })
  },
})
