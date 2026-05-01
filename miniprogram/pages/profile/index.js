const { userApi } = require("../../utils/api")

Page({
  data: {
    userInfo: null
  },

  onShow() {
    this.loadUserInfo()
  },

  async loadUserInfo() {
    try {
      const res = await userApi.getUserInfo()
      this.setData({ userInfo: res.data || null })
    } catch (err) {
      wx.showToast({ title: err.message || "获取失败", icon: "none" })
    }
  },

  goAdmin() {
    wx.navigateTo({ url: "/pages/admin/index" })
  },

  logout() {
    wx.removeStorageSync("token")
    wx.reLaunch({ url: "/package-auth/login/login" })
  }
})
