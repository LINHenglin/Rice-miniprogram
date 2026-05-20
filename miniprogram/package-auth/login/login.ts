import { request, setToken } from '../../utils/request'
import { PAGE_REGISTER } from '../../utils/routes'

Page({
  data: {
    username: '',
    password: '',
    showPassword: false,
    loading: false,
    showForgotModal: false,
  },
  onUsername(e: WechatMiniprogram.Input) {
    this.setData({ username: e.detail.value })
  },
  onPassword(e: WechatMiniprogram.Input) {
    this.setData({ password: e.detail.value })
  },
  togglePasswordVisible() {
    this.setData({ showPassword: !this.data.showPassword })
  },
  async submit() {
    const { username, password } = this.data
    if (!username.trim() || !password) {
      wx.showToast({ title: '请输入用户名和密码', icon: 'none' })
      return
    }
    this.setData({ loading: true })
    try {
      const raw = await request<string | { token?: string }>({
        url: '/user/user/login',
        method: 'POST',
        data: { username: username.trim(), password },
      })
      const token =
        typeof raw === 'string' ? raw : raw && typeof raw === 'object' ? raw.token || '' : ''
      if (!token) {
        wx.showToast({ title: '登录返回异常', icon: 'none' })
        return
      }
      setToken(token)
      wx.showToast({ title: '登录成功', icon: 'success' })
      setTimeout(() => {
        wx.switchTab({ url: '/pages/home/home' })
      }, 400)
    } catch (e) {
      wx.showToast({
        title: e instanceof Error ? e.message : '登录失败',
        icon: 'none',
      })
    } finally {
      this.setData({ loading: false })
    }
  },
  goRegister() {
    wx.navigateTo({ url: PAGE_REGISTER })
  },
  forgotPassword() {
    this.setData({ showForgotModal: true })
  },
  closeForgotModal() {
    this.setData({ showForgotModal: false })
  },
})
