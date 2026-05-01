import { API_BASE, getApiOrigin } from '../config'

const TOKEN_KEY = 'token'

export function getToken(): string {
  const t = wx.getStorageSync(TOKEN_KEY) as string
  return t || ''
}

export function setToken(token: string) {
  wx.setStorageSync(TOKEN_KEY, token)
}

export function clearToken() {
  wx.removeStorageSync(TOKEN_KEY)
}

function authHeader(): Record<string, string> {
  const t = getToken()
  if (!t) return {}
  const v = t.startsWith('Bearer ') ? t : `Bearer ${t}`
  return { Authorization: v }
}

/** 登录/注册不能带旧 Token，否则 JWT 过滤器会先返回 401，页面误报「登录已过期」 */
function isPublicAuthPath(url: string): boolean {
  return (
    url.indexOf('/user/user/login') !== -1 ||
    url.indexOf('/user/user/register') !== -1
  )
}

export function isApiSuccess(body: Record<string, unknown>): boolean {
  const c = body.code
  const sc = c !== undefined && c !== null ? String(c) : ''
  if (sc === '200' || sc === '1') return true
  if (c === 200) return true
  if (body.success === true) return true
  return false
}

/** 统一解析 wx.request 的 res.data：已为对象则直接用；为字符串则再 JSON.parse（兼容非标准 Content-Type） */
function normalizeRequestData(
  raw: string | WechatMiniprogram.IAnyObject | ArrayBuffer | undefined
): Record<string, unknown> | null {
  if (raw == null) {
    return null
  }
  if (typeof raw === 'string') {
    const t = raw.trim()
    if (!t) {
      return null
    }
    try {
      const o = JSON.parse(t) as unknown
      if (o !== null && typeof o === 'object' && !Array.isArray(o)) {
        return o as Record<string, unknown>
      }
    } catch (_e) {
      return null
    }
    return null
  }
  if (typeof raw === 'object' && !Array.isArray(raw) && !(raw instanceof ArrayBuffer)) {
    return raw as Record<string, unknown>
  }
  return null
}

interface RequestOptions {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: Record<string, unknown>
}

function hintForRequestFail(errMsg: string, fullUrl: string): string {
  let msg = errMsg || '网络请求失败'
  if (msg.indexOf('domain') !== -1 || msg.indexOf('合法域名') !== -1) {
    msg += '。请在开发者工具「详情-本地设置」勾选不校验合法域名，或在小程序后台配置 request 域名。'
  }
  if (msg.indexOf('fail connect') !== -1 || msg.indexOf('timeout') !== -1 || msg.indexOf('超时') !== -1) {
    msg +=
      '。请检查：1) config.ts 的 API_BASE 是否为手机能访问的 IP；2) 后端已启动且 Spring 监听 0.0.0.0；3) 手机与电脑同一 WiFi；4) 防火墙放行端口。'
  }
  if (fullUrl.indexOf('127.0.0.1') !== -1 || fullUrl.indexOf('localhost') !== -1) {
    msg += ' 真机不能使用 127.0.0.1，请改为电脑局域网 IP。'
  }
  if (API_BASE.indexOf('/user/') !== -1 || API_BASE.split('/').length > 4) {
    msg +=
      ' 提示：API_BASE 应只写到端口（如 http://IP:8080），不要包含 /user/login 等路径，否则接口地址会拼错。'
  }
  return msg
}

/** 业务成功时 resolve API 的 data 字段 */
export function request<T = unknown>(options: RequestOptions): Promise<T> {
  const base = getApiOrigin()
  const path = options.url.indexOf('/') === 0 ? options.url : `/${options.url}`
  const fullUrl = `${base}${path}`
  return new Promise((resolve, reject) => {
    wx.request({
      url: fullUrl,
      method: options.method || 'GET',
      data: options.data,
      dataType: 'json',
      header: {
        'Content-Type': 'application/json',
        ...(isPublicAuthPath(options.url) ? {} : authHeader()),
      },
      timeout: 120000,
      success(res) {
        if (res.statusCode === 401) {
          const early = normalizeRequestData(
            res.data as string | WechatMiniprogram.IAnyObject | undefined
          )
          if (isPublicAuthPath(options.url)) {
            reject(
              new Error(
                early
                  ? String(early.message || early.error || '用户名或密码错误')
                  : '用户名或密码错误'
              )
            )
            return
          }
          clearToken()
          reject(new Error('登录已过期，请重新登录'))
          return
        }
        const body = normalizeRequestData(res.data as string | WechatMiniprogram.IAnyObject | undefined)
        if (!body) {
          const sc = res.statusCode
          reject(
            new Error(
              sc >= 400
                ? `请求失败（HTTP ${sc}）`
                : '响应不是合法 JSON 对象'
            )
          )
          return
        }
        if (res.statusCode < 200 || res.statusCode >= 300) {
          const msg = String(body.message || body.error || `HTTP ${res.statusCode}`)
          reject(new Error(msg))
          return
        }
        if (!isApiSuccess(body)) {
          reject(new Error(String(body.message || '请求失败')))
          return
        }
        resolve((body.data !== undefined ? body.data : body) as T)
      },
      fail(err) {
        const raw = err.errMsg || '网络请求失败'
        console.error('[request fail]', fullUrl, raw)
        reject(new Error(hintForRequestFail(raw, fullUrl)))
      },
    })
  })
}

export interface DiagnosisResult {
  imgUrl?: string
  analysisResult?: string
  mergedImageUrl?: string | null
  binaryMaskUrl?: string | null
  createTime?: string
  detectionRecordId?: number
  memoryId?: string
  classEn?: string
  classCn?: string
  confidence?: number
  treatment?: string
}

/** 与 RiceWeb 一致：multipart，字段 file + 可选 riceVariety、symptomDesc */
export function uploadDiagnosis(
  filePath: string,
  riceVariety: string,
  symptomDesc: string
): Promise<DiagnosisResult> {
  const formData: Record<string, string> = {}
  if (riceVariety) formData.riceVariety = riceVariety
  if (symptomDesc) formData.symptomDesc = symptomDesc

  const fullUploadUrl = `${getApiOrigin()}/user/ai/diagnosis`
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: fullUploadUrl,
      filePath,
      name: 'file',
      formData,
      header: {
        ...authHeader(),
      },
      timeout: 120000,
      success(uploadRes) {
        const sc = uploadRes.statusCode
        if (sc === 401) {
          clearToken()
          reject(new Error('登录已过期，请重新登录'))
          return
        }
        let body: Record<string, unknown>
        try {
          body = JSON.parse(uploadRes.data || '{}') as Record<string, unknown>
        } catch (_e) {
          reject(new Error(sc >= 400 ? `识别失败（HTTP ${sc}）` : '服务器返回非 JSON'))
          return
        }
        if (sc < 200 || sc >= 300) {
          reject(new Error(String(body.message || body.error || `HTTP ${sc}`)))
          return
        }
        if (!isApiSuccess(body)) {
          reject(new Error(String(body.message || '识别失败')))
          return
        }
        resolve((body.data !== undefined ? body.data : body) as DiagnosisResult)
      },
      fail(err) {
        const raw = err.errMsg || '上传失败'
        console.error('[upload fail]', fullUploadUrl, raw)
        reject(new Error(hintForRequestFail(raw, fullUploadUrl)))
      },
    })
  })
}

/**
 * 上传用户头像到服务端 avatars 目录（multipart 字段名 avatar）。
 * 成功时 resolve 接口返回的 data（一般为可存库的 URL 字符串）。
 */
export function uploadAvatarFile(filePath: string): Promise<string> {
  const fullUploadUrl = `${getApiOrigin()}/common/file/upload/avatar`
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: fullUploadUrl,
      filePath,
      name: 'avatar',
      header: {
        ...authHeader(),
      },
      timeout: 120000,
      success(uploadRes) {
        const sc = uploadRes.statusCode
        if (sc === 401) {
          clearToken()
          reject(new Error('登录已过期，请重新登录'))
          return
        }
        let body: Record<string, unknown>
        try {
          body = JSON.parse(uploadRes.data || '{}') as Record<string, unknown>
        } catch (_e) {
          reject(new Error(sc >= 400 ? `上传失败（HTTP ${sc}）` : '服务器返回非 JSON'))
          return
        }
        if (sc < 200 || sc >= 300) {
          reject(new Error(String(body.message || body.error || `HTTP ${sc}`)))
          return
        }
        if (!isApiSuccess(body)) {
          reject(new Error(String(body.message || '头像上传失败')))
          return
        }
        const raw = body.data
        const url =
          typeof raw === 'string'
            ? raw
            : raw !== null && typeof raw === 'object'
              ? String((raw as { url?: string }).url || (raw as { imgUrl?: string }).imgUrl || '')
              : ''
        if (!url) {
          reject(new Error('上传成功但未返回头像地址'))
          return
        }
        resolve(url)
      },
      fail(err) {
        const raw = err.errMsg || '上传失败'
        console.error('[avatar upload fail]', fullUploadUrl, raw)
        reject(new Error(hintForRequestFail(raw, fullUploadUrl)))
      },
    })
  })
}
