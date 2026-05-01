const { aiApi } = require("../../utils/api")

Page({
  data: {
    imagePath: "",
    riceVariety: "",
    symptomDesc: "",
    resultText: "",
    loading: false
  },

  chooseImage() {
    wx.chooseImage({
      count: 1,
      sizeType: ["compressed"],
      sourceType: ["album", "camera"],
      success: (res) => {
        const filePath = res.tempFilePaths[0]
        this.setData({ imagePath: filePath })
      }
    })
  },

  onVarietyInput(e) {
    this.setData({ riceVariety: e.detail.value })
  },

  onSymptomInput(e) {
    this.setData({ symptomDesc: e.detail.value })
  },

  async doDiagnosis() {
    const { imagePath, riceVariety, symptomDesc } = this.data
    if (!imagePath) {
      wx.showToast({ title: "请先选择图片", icon: "none" })
      return
    }

    this.setData({ loading: true })
    try {
      const res = await aiApi.diagnosis(imagePath, riceVariety, symptomDesc)
      const text = typeof res.data === "string" ? res.data : JSON.stringify(res.data, null, 2)
      this.setData({ resultText: text })
    } catch (err) {
      wx.showToast({ title: err.message || "诊断失败", icon: "none" })
    } finally {
      this.setData({ loading: false })
    }
  },

  goChat() {
    wx.navigateTo({ url: "/pages/chat/index" })
  },

  goProfile() {
    wx.navigateTo({ url: "/pages/profile/index" })
  }
})
