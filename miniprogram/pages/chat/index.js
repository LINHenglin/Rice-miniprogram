const { aiApi } = require("../../utils/api")

Page({
  data: {
    question: "",
    loading: false,
    memoryId: "",
    messages: []
  },

  onLoad() {
    this.setData({ memoryId: `memoryid${Date.now()}` })
  },

  onInput(e) {
    this.setData({ question: e.detail.value })
  },

  async sendMessage() {
    const { question, memoryId, messages } = this.data
    const q = (question || "").trim()
    if (!q) return

    this.setData({
      loading: true,
      question: "",
      messages: [...messages, { role: "user", content: q }]
    })

    try {
      const res = await aiApi.chat(memoryId, q)
      const content = res.data?.content || res.data?.reply || (typeof res.data === "string" ? res.data : JSON.stringify(res.data))
      this.setData({
        messages: [...this.data.messages, { role: "assistant", content }]
      })
    } catch (err) {
      wx.showToast({ title: err.message || "发送失败", icon: "none" })
    } finally {
      this.setData({ loading: false })
    }
  }
})
