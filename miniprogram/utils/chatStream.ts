import { getApiOrigin } from '../config'
import { getToken } from './request'

export function isChunkedStreamSupported(): boolean {
  return typeof wx.canIUse === 'function' && wx.canIUse('request.object.enableChunked')
}

function buildAuthHeader(): Record<string, string> {
  const t = getToken()
  if (!t) return {}
  const v = t.startsWith('Bearer ') ? t : `Bearer ${t}`
  return { Authorization: v }
}

function decodeBinary(data: ArrayBuffer): string {
  if (typeof TextDecoder !== 'undefined') {
    return new TextDecoder('utf-8').decode(new Uint8Array(data))
  }
  const bytes = new Uint8Array(data)
  let s = ''
  for (let i = 0; i < bytes.length; i++) {
    s += String.fromCharCode(bytes[i])
  }
  try {
    return decodeURIComponent(escape(s))
  } catch (_e) {
    return s
  }
}

export interface ChatStreamHandlers {
  onToken: (text: string) => void
  onComplete: () => void
  onError: (err: Error) => void
}

/** 与 RiceWeb `chatStream` 一致：POST `/user/ai/chat/stream`，SSE 行 `data: {...}` */
export function startChatStream(
  memoryId: string,
  question: string,
  handlers: ChatStreamHandlers
): { abort: () => void } {
  let aborted = false
  let completed = false
  let lineBuf = ''
  let sawChunk = false

  const safeComplete = () => {
    if (completed || aborted) return
    completed = true
    handlers.onComplete()
  }

  const safeError = (err: Error) => {
    if (completed || aborted) return
    completed = true
    handlers.onError(err)
  }

  const processDataLine = (line: string) => {
    if (!line.startsWith('data:')) return
    const payload = line.slice(5).trim()
    if (!payload) return
    if (payload === '[DONE]') {
      safeComplete()
      return
    }
    try {
      const parsed = JSON.parse(payload) as { content?: string; error?: string }
      if (parsed.error) {
        safeError(new Error(parsed.error))
        return
      }
      if (parsed.content) {
        handlers.onToken(parsed.content)
      }
    } catch (_e) {
      /* 半行 JSON，等待后续 chunk */
    }
  }

  const consumeLines = (flushTail: boolean) => {
    if (completed || aborted) return
    const parts = lineBuf.split('\n')
    if (flushTail) {
      lineBuf = ''
    } else {
      lineBuf = parts.pop() || ''
    }
    for (const line of parts) {
      processDataLine(line)
      if (completed || aborted) return
    }
  }

  const appendText = (text: string) => {
    if (!text || aborted || completed) return
    lineBuf += text
    consumeLines(false)
  }

  type ReqTask = WechatMiniprogram.RequestTask & {
    onChunkReceived?: (cb: (res: { data: ArrayBuffer }) => void) => void
  }

  const reqOpts = {
    url: `${getApiOrigin()}/user/ai/chat/stream`,
    method: 'POST' as const,
    header: {
      'Content-Type': 'application/json',
      ...buildAuthHeader(),
    },
    data: { memoryId, question },
    enableChunked: true,
    responseType: 'arraybuffer' as const,
    timeout: 120000,
    success(res: WechatMiniprogram.RequestSuccessCallbackResult<ArrayBuffer | string>) {
      if (aborted) return
      if (!sawChunk && res.data) {
        const raw = res.data
        if (typeof raw === 'string') {
          appendText(raw)
        } else if (raw && typeof raw === 'object' && raw.byteLength) {
          appendText(decodeBinary(raw as ArrayBuffer))
        }
      }
      consumeLines(true)
      if (!completed && !aborted) {
        safeComplete()
      }
    },
    fail(err: WechatMiniprogram.GeneralCallbackResult) {
      if (aborted) return
      safeError(new Error(err.errMsg || '流式请求失败'))
    },
  }

  const task = wx.request(reqOpts as WechatMiniprogram.RequestOption)
  const rt = task as ReqTask
  if (typeof rt.onChunkReceived === 'function') {
    rt.onChunkReceived((res) => {
      if (aborted || !res.data || !res.data.byteLength) return
      sawChunk = true
      appendText(decodeBinary(res.data))
    })
  }

  return {
    abort: () => {
      aborted = true
      try {
        task.abort()
      } catch (_e) {
        /* ignore */
      }
    },
  }
}
