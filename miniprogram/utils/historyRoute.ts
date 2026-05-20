/** 从其它页打开「识别记录 / 对话记录」独立列表页 */

export function openRecordDetectionPage(): void {
  wx.navigateTo({ url: '/pages/record-detection/record-detection' })
}

export function openRecordChatPage(): void {
  wx.navigateTo({ url: '/pages/record-chat/record-chat' })
}
