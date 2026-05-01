import { requireLogin } from '../../utils/auth'
import { request } from '../../utils/request'
import { isChunkedStreamSupported, startChatStream } from '../../utils/chatStream'
import {
  buildContextPrefix,
  buildDefaultPrompt,
  popDiagnosisContext,
  type DiagnosisContext,
} from '../../utils/diagnosisContext'
import { parseAssistantChatMarkdown, type MdLine } from '../../utils/simpleMarkdown'

interface ChatMsg {
  role: string
  content: string
  /** 仅 assistant：由 content 派生，用于气泡内分段排版 */
  mdLines?: MdLine[]
}

/** 当前页仅单实例，用于中止流式请求 */
let activeStream: { abort: () => void } | null = null

let composerResizeTimer: ReturnType<typeof setTimeout> | null = null

Page({
  data: {
    memoryId: '',
    messages: [] as ChatMsg[],
    input: '',
    sending: false,
    loadingHistory: false,
    scrollInto: '',
    /** scroll-view 明确高度（px），避免 Skyline/flex 下滚不到底 */
    msgAreaPx: 400,
    streamHint: '',
    contextLabel: '',
    contextDesc: '',
    /** 待发送的诊断上下文：第一次发送时拼到 question 前 */
    pendingContextText: '',
    contextHasReport: false,
  },
  onLoad(query: Record<string, string | undefined>) {
    if (!requireLogin()) {
      return
    }
    const fromQuery = query.memoryId ? decodeURIComponent(query.memoryId) : ''
    const memoryId = fromQuery || `memoryid${Date.now()}`
    const streamHint = isChunkedStreamSupported()
      ? ''
      : '当前基础库不支持分块传输，将使用整段回复'
    const win = wx.getWindowInfo()
    const guessH = Math.max(280, Math.floor(win.windowHeight * 0.52))
    this.setData({ memoryId, streamHint, msgAreaPx: guessH })

    const ctx = fromQuery ? popDiagnosisContext(memoryId) : null
    if (ctx) {
      this.applyDiagnosisContext(ctx)
    }
    if (fromQuery) {
      this.loadHistory()
    }
  },
  onReady() {
    setTimeout(() => this.updateMsgScrollHeight(), 50)
  },
  updateMsgScrollHeight() {
    wx.createSelectorQuery()
      .in(this)
      .select('.msg-scroll-wrap')
      .boundingClientRect((r) => {
        if (r && r.height > 0) {
          const h = Math.floor(r.height)
          if (h !== this.data.msgAreaPx) {
            this.setData({ msgAreaPx: h })
          }
        }
      })
      .exec()
  },
  applyDiagnosisContext(ctx: DiagnosisContext) {
    const idLabel = ctx.detectionRecordId != null ? ` ${ctx.detectionRecordId}` : ''
    const contextLabel = `已关联诊断记录${idLabel}`
    const descParts: string[] = []
    if (ctx.classCn) descParts.push(ctx.classCn)
    if (ctx.confidence != null) descParts.push(`置信度 ${(ctx.confidence * 100).toFixed(1)}%`)
    if (ctx.riceVariety) descParts.push(`品种：${ctx.riceVariety}`)
    const hasReport = !!(ctx.analysisResult && ctx.analysisResult.trim())
    if (hasReport) descParts.push('已载入完整分析报告')
    const contextDesc = descParts.join(' · ')
    this.setData(
      {
        contextLabel,
        contextDesc,
        input: buildDefaultPrompt(ctx),
        pendingContextText: buildContextPrefix(ctx),
        contextHasReport: hasReport,
      },
      () => this.updateMsgScrollHeight()
    )
  },
  onUnload() {
    if (activeStream) activeStream.abort()
    activeStream = null
  },
  goSessions() {
    wx.navigateTo({ url: '/pages/chat-sessions/chat-sessions' })
  },
  onInput(e: WechatMiniprogram.Input) {
    this.setData({ input: e.detail.value })
    if (composerResizeTimer != null) {
      clearTimeout(composerResizeTimer)
    }
    composerResizeTimer = setTimeout(() => {
      composerResizeTimer = null
      this.updateMsgScrollHeight()
    }, 160)
  },
  stopStream() {
    if (activeStream) activeStream.abort()
    activeStream = null
    this.setData({ sending: false })
    wx.showToast({ title: '已停止生成', icon: 'none' })
  },
  scrollBottom() {
    this.updateMsgScrollHeight()
    wx.nextTick(() => {
      this.setData({ scrollInto: '' }, () => {
        wx.nextTick(() => {
          this.setData({ scrollInto: 'bottom-anchor' })
          setTimeout(() => {
            this.updateMsgScrollHeight()
          }, 120)
        })
      })
    })
  },
  async loadHistory() {
    const { memoryId } = this.data
    if (!memoryId) return
    this.setData({ loadingHistory: true })
    try {
      const data = await request<{ messages?: ChatMsg[] }>({
        url: `/user/ai/chatRecodeDetail/${encodeURIComponent(memoryId)}`,
        method: 'GET',
      })
      const raw = data.messages || []
      const messages = raw
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .map((m) =>
          m.role === 'assistant'
            ? {
                ...m,
                mdLines: parseAssistantChatMarkdown(m.content || ''),
              }
            : m,
        )
      this.setData({ messages }, () => this.scrollBottom())
    } catch (_e) {
      this.setData({ messages: [] })
    } finally {
      this.setData({ loadingHistory: false })
    }
  },
  async send() {
    const { input, memoryId, sending, pendingContextText } = this.data
    const text = input.trim()
    if (!text || sending || !memoryId) return

    if (activeStream) activeStream.abort()
    activeStream = null

    /** 用户气泡只显示用户实际输入；发给 AI 的 question 在第一次时带上完整诊断上下文 */
    const questionForAi = pendingContextText ? `${pendingContextText}${text}` : text
    if (pendingContextText) {
      this.setData({ pendingContextText: '' })
    }

    const list: ChatMsg[] = [...this.data.messages, { role: 'user', content: text }]
    const assistantIdx = list.length
    const withAssistant: ChatMsg[] = [
      ...list,
      { role: 'assistant', content: '', mdLines: [] },
    ]

    this.setData(
      {
        input: '',
        sending: true,
        messages: withAssistant,
      },
      () => this.scrollBottom(),
    )

    const path = `messages[${assistantIdx}].content`
    let acc = ''
    let tick: ReturnType<typeof setTimeout> | null = null

    const flush = () => {
      tick = null
      this.setData(
        {
          [path]: acc,
          [`messages[${assistantIdx}].mdLines`]: parseAssistantChatMarkdown(acc),
        } as WechatMiniprogram.IAnyObject,
        () => this.scrollBottom(),
      )
    }

    const scheduleFlush = () => {
      if (tick != null) return
      tick = setTimeout(flush, 56)
    }

    const finishSending = () => {
      if (tick != null) {
        clearTimeout(tick)
        tick = null
      }
      this.setData({ sending: false })
      activeStream = null
    }

    const handleError = (msg: string, dropUser: boolean) => {
      finishSending()
      wx.showToast({ title: msg, icon: 'none', duration: 2500 })
      if (dropUser) {
        this.setData({ messages: list.slice(0, -1) })
      } else if (acc.trim()) {
        const tail = `${acc}\n\n（传输中断，以上为已接收内容）`
        this.setData({
          [path]: tail,
          [`messages[${assistantIdx}].mdLines`]: parseAssistantChatMarkdown(tail),
        } as WechatMiniprogram.IAnyObject)
      } else {
        const errText = `抱歉：${msg}`
        this.setData({
          [path]: errText,
          [`messages[${assistantIdx}].mdLines`]: parseAssistantChatMarkdown(errText),
        } as WechatMiniprogram.IAnyObject)
      }
    }

    if (isChunkedStreamSupported()) {
      activeStream = startChatStream(memoryId, questionForAi, {
        onToken: (t) => {
          acc += t
          scheduleFlush()
        },
        onComplete: () => {
          if (tick != null) {
            clearTimeout(tick)
            tick = null
          }
          const finalText = acc.trim() ? acc : '（AI 未返回有效内容，请重试）'
          this.setData(
            {
              [path]: finalText,
              [`messages[${assistantIdx}].mdLines`]:
                parseAssistantChatMarkdown(finalText),
            } as WechatMiniprogram.IAnyObject,
            () => {
              finishSending()
              this.scrollBottom()
            },
          )
        },
        onError: (err) => {
          const has = acc.trim().length > 0
          finishSending()
          if (has) {
            const inter = `${acc}\n\n（传输中断）`
            this.setData({
              [path]: inter,
              [`messages[${assistantIdx}].mdLines`]: parseAssistantChatMarkdown(inter),
            } as WechatMiniprogram.IAnyObject)
            wx.showToast({ title: err.message || '回复未完整接收', icon: 'none' })
          } else {
            handleError(err.message || '发送失败', true)
          }
          this.scrollBottom()
        },
      })
      return
    }

    try {
      const reply = await request<string>({
        url: '/user/ai/chat',
        method: 'POST',
        data: { memoryId, question: questionForAi },
      })
      const content =
        typeof reply === 'string' ? reply : reply != null ? String(reply) : '（无回复内容）'
      this.setData({
        [path]: content,
        [`messages[${assistantIdx}].mdLines`]: parseAssistantChatMarkdown(content),
      } as WechatMiniprogram.IAnyObject)
      this.scrollBottom()
    } catch (e) {
      handleError(e instanceof Error ? e.message : '发送失败', true)
      return
    }
    finishSending()
  },
})
