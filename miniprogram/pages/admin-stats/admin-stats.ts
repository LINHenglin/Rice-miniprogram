import { getToken, request } from '../../utils/request'
import { PAGE_LOGIN } from '../../utils/routes'
import { formatTimeLabel } from '../../utils/format'

interface Stats {
  userCount?: number
  detectionCount?: number
  chatSessionCount?: number
  todayDetectionCount?: number
}

interface AdminUser {
  userId: number
  username?: string
  email?: string
  phone?: string
  role?: string
  disabled?: boolean
  createTime?: string
}

Page({
  data: {
    stats: null as Stats | null,
    users: [] as (AdminUser & { createTimeLabel: string })[],
    page: 1,
    pageSize: 8,
    maxPage: 1,
    pageLabel: '1 / 1',
    total: 0,
    err: '',
    loading: true,
    loadingUsers: false,
  },
  onLoad() {
    if (!getToken()) {
      wx.redirectTo({ url: PAGE_LOGIN })
      return
    }
    this.loadAll()
  },
  async loadAll() {
    this.setData({ loading: true, err: '' })
    try {
      const stats = await request<Stats>({
        url: '/admin/stats',
        method: 'GET',
      })
      this.setData({ stats })
      await this.loadUsers(1)
    } catch (e) {
      this.setData({
        err: e instanceof Error ? e.message : '加载失败（需管理员账号）',
        stats: null,
      })
    } finally {
      this.setData({ loading: false })
    }
  },
  async loadUsers(page: number) {
    this.setData({ loadingUsers: true })
    try {
      const data = await request<{ records: AdminUser[]; total: number }>({
        url: '/admin/user/pageQuery',
        method: 'POST',
        data: { page, pageSize: this.data.pageSize },
      })
      const users = (data.records || []).map((u) => ({
        ...u,
        createTimeLabel: formatTimeLabel(u.createTime),
      }))
      const total = data.total != null ? data.total : 0
      const maxPage = Math.max(1, Math.ceil(total / this.data.pageSize))
      this.setData({ users, page, total, maxPage, pageLabel: `${page} / ${maxPage}` })
    } catch (e) {
      wx.showToast({
        title: e instanceof Error ? e.message : '用户列表加载失败',
        icon: 'none',
      })
    } finally {
      this.setData({ loadingUsers: false })
    }
  },
  prevPage() {
    if (this.data.page <= 1 || this.data.loadingUsers) return
    this.loadUsers(this.data.page - 1)
  },
  nextPage() {
    if (this.data.page >= this.data.maxPage || this.data.loadingUsers) return
    this.loadUsers(this.data.page + 1)
  },
  async toggleUser(e: WechatMiniprogram.TouchEvent) {
    const userId = e.currentTarget.dataset.id as number
    const disabled = e.currentTarget.dataset.disabled as boolean
    const role = String(e.currentTarget.dataset.role || '')
    if (!userId || role === 'admin') return
    try {
      await request({
        url: '/admin/user/status',
        method: 'POST',
        data: { userId, disabled: !disabled },
      })
      const users = this.data.users.map((u) => {
        if (u.userId !== userId) return u
        return { ...u, disabled: !disabled }
      })
      this.setData({ users })
      wx.showToast({ title: !disabled ? '已禁用' : '已启用', icon: 'success' })
    } catch (e) {
      wx.showToast({
        title: e instanceof Error ? e.message : '操作失败',
        icon: 'none',
      })
    }
  },
})
