Component({
  data: {
    selected: 0,
    list: [
      {
        pagePath: "/pages/index/index",
        text: "首页",
        icon: "home",
        iconActive: "home-active"
      },
      {
        pagePath: "/pages/orders/orders",
        text: "订单",
        icon: "order",
        iconActive: "order-active"
      },
      {
        pagePath: "/pages/profile/profile",
        text: "我的",
        icon: "profile",
        iconActive: "profile-active"
      }
    ]
  },
  methods: {
    switchTab(e) {
      const data = e.currentTarget.dataset
      const url = data.path
      wx.switchTab({ url })
    }
  }
})
