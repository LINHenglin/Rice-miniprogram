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
  goDiagnosis() {
    wx.switchTab({ url: '/pages/diagnosis/diagnosis' })
  },
  goHistory() {
    wx.switchTab({ url: '/pages/history/history' })
  },
  goChatSessions() {
    if (!getToken()) {
      wx.navigateTo({ url: PAGE_LOGIN })
      return
    }
    wx.navigateTo({ url: '/pages/chat-sessions/chat-sessions' })
  },
  goProfile() {
    wx.switchTab({ url: '/pages/profile/profile' })
  },
})
