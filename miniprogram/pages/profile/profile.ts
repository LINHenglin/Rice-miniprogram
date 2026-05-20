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
    password: '',
    newPassword: '',
    confirmPassword: '',
    showPassword: false,
    showNewPassword: false,
    showConfirmPassword: false,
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
    this.setData({
      editing: true,
      editedUser: { ...this.data.user },
      password: '',
      newPassword: '',
      confirmPassword: '',
      showPassword: false,
      showNewPassword: false,
      showConfirmPassword: false,
    })
  },
  cancelEdit() {
    this.setData({ editing: false })
  },
  onUsernameInput(e: any) {
    this.setData({ 'editedUser.username': e.detail.value })
  },
  onPasswordInput(e: any) {
    this.setData({ password: e.detail.value })
  },
  onNewPasswordInput(e: any) {
    this.setData({ newPassword: e.detail.value })
  },
  onConfirmPasswordInput(e: any) {
    this.setData({ confirmPassword: e.detail.value })
  },
  togglePasswordVisible() {
    this.setData({ showPassword: !this.data.showPassword })
  },
  toggleNewPasswordVisible() {
    this.setData({ showNewPassword: !this.data.showNewPassword })
  },
  toggleConfirmPasswordVisible() {
    this.setData({ showConfirmPassword: !this.data.showConfirmPassword })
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
    const { editedUser, password, newPassword, confirmPassword } = this.data

    // 如果填写了新密码，校验完整性
    if (newPassword || confirmPassword) {
      if (!password) {
        wx.showToast({ title: '请输入当前密码', icon: 'none' })
        return
      }
      if (!newPassword) {
        wx.showToast({ title: '请输入新密码', icon: 'none' })
        return
      }
      if (newPassword === password) {
        this.setData({ showPwdModal: true, pwdModalMsg: '新密码不能与当前密码相同' })
        return
      }
      if (newPassword.length < 6) {
        wx.showToast({ title: '新密码至少6位', icon: 'none' })
        return
      }
      if (newPassword !== confirmPassword) {
        wx.showToast({ title: '两次新密码不一致', icon: 'none' })
        return
      }
    }

    this.setData({ loading: true })
    try {
      const payload: Record<string, unknown> = { ...editedUser }
      if (newPassword) {
        payload.password = password
        payload.newPassword = newPassword
      }
      await request({
        url: '/user/user/updateUser',
        method: 'POST',
        data: payload,
      })
      this.setData({
        user: { ...editedUser },
        editing: false,
        password: '',
        newPassword: '',
        confirmPassword: '',
      })
      wx.showToast({ title: '保存成功', icon: 'success' })
    } catch (_e) {
      const msg = _e instanceof Error ? _e.message : '保存失败'
      wx.showToast({ title: msg, icon: 'error' })
    } finally {
      this.setData({ loading: false })
    }
  },
})
