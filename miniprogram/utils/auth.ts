import { getToken } from './request'
import { PAGE_LOGIN } from './routes'

export function requireLogin(): boolean {
  if (getToken()) return true
  wx.navigateTo({ url: PAGE_LOGIN })
  return false
}
