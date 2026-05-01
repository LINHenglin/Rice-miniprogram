import { getToken } from './utils/request'

App<IAppOption>({
  globalData: {},
  onLaunch() {
    if (!getToken()) {
      console.log('[RICE] 未登录，部分功能需先登录')
    }
  },
})
