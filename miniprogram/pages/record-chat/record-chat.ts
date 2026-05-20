import { getToken, request } from '../../utils/request'
import { PAGE_LOGIN } from '../../utils/routes'
import { formatTimeLabel } from '../../utils/format'

interface SessionRow {
  chatRecodeId?: number
  memoryId: string
  firstQuestion?: string
  createTime?: string
}

Page({
  data: {
    loggedIn: false,
    list: [] as (SessionRow & { timeLabel: string })[],
    page: 1,
    pageSize: 15,
    total: 0,
    loading: false,
    finished: false,
  },
  onShow() {
    const loggedIn = !!getToken()
    this.setData({ loggedIn })
    if (!loggedIn) {
      this.setData({
        list: [],
        loading: false,
        finished: false,
        page: 1,
        total: 0,
      })
      return
    }
    this.setData({ page: 1, list: [], finished: false }, () => this.loadMore())
  },
  async loadMore() {
    if (!this.data.loggedIn) return
    if (this.data.loading || this.data.finished) return
    this.setData({ loading: true })
    try {
      const res = await request<{ records: SessionRow[]; total: number }>({
        url: '/user/ai/chatRecodePageQuery',
        method: 'POST',
        data: { page: this.data.page, pageSize: this.data.pageSize },
      })
      const records = res.records || []
      const mapped = records.map((r) => ({
        ...r,
        timeLabel: formatTimeLabel(r.createTime),
      }))
      const list = this.data.page === 1 ? mapped : this.data.list.concat(mapped)
      const total = res.total != null ? res.total : 0
      const finished = list.length >= total || records.length === 0
      this.setData({
        list,
        total,
        finished,
        page: this.data.page + 1,
      })
    } catch (e) {
      wx.showToast({
        title: e instanceof Error ? e.message : '加载失败',
        icon: 'none',
      })
    } finally {
      this.setData({ loading: false })
    }
  },
  onPullDownRefresh() {
    if (!this.data.loggedIn) {
      wx.stopPullDownRefresh()
      return
    }
    this.setData({ page: 1, list: [], finished: false }, () => {
      this.loadMore().finally(() => wx.stopPullDownRefresh())
    })
  },
  goLogin() {
    wx.navigateTo({ url: PAGE_LOGIN })
  },
  newChat() {
    wx.navigateTo({ url: '/pages/chat/chat' })
  },
  openChat(e: WechatMiniprogram.TouchEvent) {
    const memoryId = e.currentTarget.dataset.mid as string
    if (!memoryId) return
    wx.navigateTo({
      url: `/pages/chat/chat?memoryId=${encodeURIComponent(memoryId)}`,
    })
  },
  async deleteChat(e: WechatMiniprogram.TouchEvent) {
    const memoryId = e.currentTarget.dataset.mid as string
    if (!memoryId) return
    const ok = await new Promise<boolean>((resolve) => {
      wx.showModal({
        title: '删除会话',
        content: '确认删除这个会话吗？',
        success: (res) => resolve(!!res.confirm),
        fail: () => resolve(false),
      })
    })
    if (!ok) return
    try {
      await request({
        url: '/user/ai/chatRecodeDelete',
        method: 'POST',
        data: { memoryId },
      })
      const list = this.data.list.filter((i) => i.memoryId !== memoryId)
      const total = this.data.total > 0 ? this.data.total - 1 : 0
      this.setData({ list, total })
      wx.showToast({ title: '会话已删除', icon: 'success' })
      if (list.length === 0) {
        this.setData({ page: 1, finished: false }, () => this.loadMore())
      }
    } catch (e) {
      wx.showToast({ title: e instanceof Error ? e.message : '删除失败', icon: 'none' })
    }
  },
})
