const { adminApi } = require("../../utils/api")

Page({
  data: {
    statsText: "",
    users: []
  },

  onShow() {
    this.loadData()
  },

  async loadData() {
    try {
      const [statsRes, usersRes] = await Promise.all([
        adminApi.getStats(),
        adminApi.getUserPage(1, 20, "")
      ])

      this.setData({
        statsText: JSON.stringify(statsRes.data || {}, null, 2),
        users: usersRes.data?.records || []
      })
    } catch (err) {
      wx.showToast({ title: err.message || "加载失败", icon: "none" })
    }
  },

  async toggleStatus(e) {
    const userId = Number(e.currentTarget.dataset.userid)
    const disabled = String(e.currentTarget.dataset.disabled) === "true"
    try {
      await adminApi.setUserStatus(userId, !disabled)
      wx.showToast({ title: "操作成功", icon: "success" })
      this.loadData()
    } catch (err) {
      wx.showToast({ title: err.message || "操作失败", icon: "none" })
    }
  }
})
