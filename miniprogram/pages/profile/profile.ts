import { getToken, clearToken, request, uploadAvatarFile } from '../../utils/request'
import { resolveRemoteAssetUrl } from '../../config'
import { PAGE_LOGIN } from '../../utils/routes'

interface UserInfo {
  userId?: number
  username?: string
  email?: string
  phone?: string
  avatarUrl?: string
  createTime?: string
  role?: string
}

Page({
  data: {
    loggedIn: false,
    user: null as UserInfo | null,
    loading: false,
    editing: false,
    editedUser: {} as UserInfo,
  },
  onShow() {
    const loggedIn = !!getToken()
    this.setData({ loggedIn })
    if (loggedIn) {
      this.loadUser()
    } else {
      this.setData({ user: null })
    }
  },
  async loadUser() {
    this.setData({ loading: true })
    try {
      const userRaw = await request<UserInfo>({
        url: '/user/user/getUserInfo',
        method: 'GET',
      })
      const user: UserInfo = {
        ...userRaw,
        avatarUrl: userRaw.avatarUrl ? resolveRemoteAssetUrl(userRaw.avatarUrl) : userRaw.avatarUrl,
      }
      this.setData({ user })
    } catch (_e) {
      this.setData({ user: null })
    } finally {
      this.setData({ loading: false })
    }
  },
  goLogin() {
    wx.navigateTo({ url: PAGE_LOGIN })
  },
  goChatSessions() {
    wx.navigateTo({ url: '/pages/chat-sessions/chat-sessions' })
  },
  goAdmin() {
    wx.navigateTo({ url: '/pages/admin-stats/admin-stats' })
  },
  async logout() {
    try {
      await request({ url: '/user/user/logout', method: 'POST' })
    } catch (_e) {
      /* 忽略 */
    }
    clearToken()
    this.setData({ loggedIn: false, user: null })
    wx.showToast({ title: '已退出', icon: 'none' })
  },
  editProfile() {
    this.setData({ editing: true, editedUser: { ...this.data.user } })
  },
  cancelEdit() {
    this.setData({ editing: false })
  },
  onUsernameInput(e: any) {
    this.setData({ 'editedUser.username': e.detail.value })
  },
  onEmailInput(e: any) {
    this.setData({ 'editedUser.email': e.detail.value })
  },
  onPhoneInput(e: any) {
    this.setData({ 'editedUser.phone': e.detail.value })
  },
  chooseAvatar() {
    wx.chooseImage({
      count: 1,
      success: async (res) => {
        if (res.tempFilePaths.length === 0) {
          return
        }
        const tempPath = res.tempFilePaths[0]
        try {
          wx.showLoading({ title: '上传中…', mask: true })
          const avatarUrlRaw = await uploadAvatarFile(tempPath)
          const u = this.data.user
          const e = this.data.editedUser
          /** 后端整体验证用户，不能只传 avatarUrl，否则会报「不能为null」 */
          const updatePayload = {
            ...(u || {}),
            ...(e || {}),
            avatarUrl: avatarUrlRaw,
          }
          await request({
            url: '/user/user/updateUser',
            method: 'POST',
            data: updatePayload,
          })
          const displayUrl = resolveRemoteAssetUrl(avatarUrlRaw)
          this.setData({
            'editedUser.avatarUrl': displayUrl,
            'user.avatarUrl': displayUrl,
          })
          wx.showToast({ title: '头像已更新', icon: 'success' })
        } catch (_e) {
          const msg = _e instanceof Error ? _e.message : '上传失败'
          console.error('[avatar upload fail]', msg, _e)
          wx.showToast({ title: msg.length > 30 ? `${msg.slice(0, 30)}…` : msg, icon: 'none' })
        } finally {
          wx.hideLoading()
        }
      },
      fail: () => {
        wx.showToast({ title: '选择图片失败', icon: 'none' })
      },
    })
  },
  async saveProfile() {
    this.setData({ loading: true })
    const editedUser = this.data.editedUser
    const phone = (editedUser.phone || '').trim()
    if (phone && !/^1\d{10}$/.test(phone)) {
      this.setData({ loading: false })
      wx.showToast({ title: '手机号格式不正确', icon: 'none' })
      return
    }
    try {
      await request({
        url: '/user/user/updateUser',
        method: 'POST',
        data: editedUser,
      })
      this.setData({ user: { ...editedUser }, editing: false })
      wx.showToast({ title: '保存成功', icon: 'success' })
    } catch (_e) {
      wx.showToast({ title: '保存失败', icon: 'error' })
    } finally {
      this.setData({ loading: false })
    }
  },
})
