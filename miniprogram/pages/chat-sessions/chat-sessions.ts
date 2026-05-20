/** 兼容旧入口：已迁至「记录」→「对话记录」独立页 */
Page({
  onLoad() {
    wx.redirectTo({ url: '/pages/record-chat/record-chat' })
  },
})
