
export const API_BASE = 'http://43.136.131.30:api'

export function getApiOrigin(): string {
  return API_BASE.replace(/\/+$/, '')
}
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
