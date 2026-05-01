/**
 * 仅填写「协议 + 主机 + 端口」，不要带具体接口路径。
 * 错误示例：http://192.168.x.x:8080/user/login  （会导致拼成 .../user/login/user/user/login）
 * 正确示例：http://192.168.x.x:8080
 * 真机请用电脑局域网 IP，不要用 127.0.0.1。
 */
export const API_BASE = 'http://192.168.31.3:8080'

/** 去掉末尾斜杠，供拼接接口路径 */
export function getApiOrigin(): string {
  return API_BASE.replace(/\/+$/, '')
}

/**
 * 后端常返回相对路径（如 /upload/xxx.jpg）。浏览器会自动拼当前站点域名，
 * 小程序里 `<image src>` 不会拼你的 API 主机，真机上往往直接加载失败，需补成绝对地址。
 * 已是 http(s)://、data:、wxfile:// 的则原样返回。
 */
export function resolveRemoteAssetUrl(raw: string | null | undefined): string {
  if (raw == null) {
    return ''
  }
  const u = String(raw).trim()
  if (u === '') {
    return ''
  }
  if (u.indexOf('data:') === 0 || u.indexOf('wxfile://') === 0) {
    return u
  }
  if (u.indexOf('http://') === 0 || u.indexOf('https://') === 0) {
    return u
  }
  if (u.indexOf('//') === 0) {
    const origin = getApiOrigin()
    if (origin.indexOf('https://') === 0) {
      return 'https:' + u
    }
    return 'http:' + u
  }
  if (u.indexOf('/') === 0) {
    return getApiOrigin() + u
  }
  return getApiOrigin() + '/' + u
}
