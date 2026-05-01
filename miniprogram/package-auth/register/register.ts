import { request } from '../../utils/request'
import { PAGE_LOGIN } from '../../utils/routes'

function isValidEmail(s: string): boolean {
  const t = s.trim()
  if (!t) return false
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)
}

Page({
  data: {
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    errUsername: '',
    errEmail: '',
    errPassword: '',
    errConfirm: '',
    showPassword: false,
    showConfirmPassword: false,
    loading: false,
  },
  onUsername(e: WechatMiniprogram.Input) {
    this.setData({ username: e.detail.value })
  },
  onEmail(e: WechatMiniprogram.Input) {
    this.setData({ email: e.detail.value })
  },
  onPassword(e: WechatMiniprogram.Input) {
    this.setData({ password: e.detail.value })
  },
  onConfirmPassword(e: WechatMiniprogram.Input) {
    this.setData({ confirmPassword: e.detail.value })
  },
  onFieldFocus(e: WechatMiniprogram.Input) {
    const field = e.currentTarget.dataset.field as string
    if (!field) return
    if (field === 'username') this.setData({ errUsername: '' })
    if (field === 'email') this.setData({ errEmail: '' })
    if (field === 'password') this.setData({ errPassword: '' })
    if (field === 'confirm') this.setData({ errConfirm: '' })
  },
  onFieldBlur(e: WechatMiniprogram.Input) {
    const field = e.currentTarget.dataset.field as string
    if (field === 'username') {
      const v = this.data.username.trim()
      if (!v) this.setData({ errUsername: '请输入用户名' })
    }
    if (field === 'email') {
      const v = this.data.email.trim()
      if (!v) this.setData({ errEmail: '请输入邮箱' })
      else if (!isValidEmail(v)) this.setData({ errEmail: '请输入正确的邮箱' })
    }
    if (field === 'password') {
      const v = this.data.password
      if (!v) this.setData({ errPassword: '请输入密码' })
      else if (v.length < 6) this.setData({ errPassword: '密码至少6位' })
    }
    if (field === 'confirm') {
      const c = this.data.confirmPassword
      const p = this.data.password
      if (!c) this.setData({ errConfirm: '请再次输入密码' })
      else if (c !== p) this.setData({ errConfirm: '两次输入的密码不一致' })
    }
  },
  togglePasswordVisible() {
    this.setData({ showPassword: !this.data.showPassword })
  },
  toggleConfirmPasswordVisible() {
    this.setData({ showConfirmPassword: !this.data.showConfirmPassword })
  },
  validateAll(): boolean {
    let ok = true
    const next: Record<string, string> = {
      errUsername: '',
      errEmail: '',
      errPassword: '',
      errConfirm: '',
    }
    const username = this.data.username.trim()
    const email = this.data.email.trim()
    const password = this.data.password
    const confirmPassword = this.data.confirmPassword

    if (!username) {
      next.errUsername = '请输入用户名'
      ok = false
    }
    if (!email) {
      next.errEmail = '请输入邮箱'
      ok = false
    } else if (!isValidEmail(email)) {
      next.errEmail = '请输入正确的邮箱'
      ok = false
    }
    if (!password) {
      next.errPassword = '请输入密码'
      ok = false
    } else if (password.length < 6) {
      next.errPassword = '密码至少6位'
      ok = false
    }
    if (!confirmPassword) {
      next.errConfirm = '请再次输入密码'
      ok = false
    } else if (confirmPassword !== password) {
      next.errConfirm = '两次输入的密码不一致'
      ok = false
    }

    this.setData(next)
    return ok
  },
  async submit() {
    if (!this.validateAll()) {
      return
    }
    const username = this.data.username.trim()
    const email = this.data.email.trim()
    const password = this.data.password
    this.setData({ loading: true })
    try {
      await request({
        url: '/user/user/register',
        method: 'POST',
        data: {
          username,
          password,
          email,
        },
      })
      wx.showToast({ title: '注册成功，请登录', icon: 'success' })
      setTimeout(() => wx.navigateBack(), 500)
    } catch (e) {
      wx.showToast({
        title: e instanceof Error ? e.message : '注册失败',
        icon: 'none',
      })
    } finally {
      this.setData({ loading: false })
    }
  },
  goLogin() {
    wx.navigateBack({
      fail: () => {
        wx.redirectTo({ url: PAGE_LOGIN })
      },
    })
  },
})
