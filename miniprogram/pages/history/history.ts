import { getToken } from '../../utils/request'
import { PAGE_LOGIN } from '../../utils/routes'

Page({
  data: {
    loggedIn: false,
  },
  onShow() {
    this.setData({ loggedIn: !!getToken() })
  },
  goLogin() {
    wx.navigateTo({ url: PAGE_LOGIN })
  },
  goDetectionRecords() {
    if (!getToken()) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      return
    }
    wx.navigateTo({ url: '/pages/record-detection/record-detection' })
  },
  goDialogRecords() {
    if (!getToken()) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      return
    }
    wx.navigateTo({ url: '/pages/record-chat/record-chat' })
  },
})
