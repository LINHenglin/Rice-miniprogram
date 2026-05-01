const { BASE_URL } = require("./config")

function request(options) {
  const token = wx.getStorageSync("token") || ""
  const headers = options.header || {}
  const authHeader = token ? (token.startsWith("Bearer ") ? token : `Bearer ${token}`) : ""

  return new Promise((resolve, reject) => {
    wx.request({
      url: `${BASE_URL}${options.url}`,
      method: options.method || "GET",
      data: options.data || {},
      timeout: options.timeout || 60000,
      header: {
        "Content-Type": "application/json",
        ...(authHeader ? { Authorization: authHeader } : {}),
        ...headers
      },
      success(res) {
        const payload = res.data || {}
        const code = String(payload.code)
        if (res.statusCode === 200 && (code === "200" || code === "1" || payload.success === true)) {
          resolve({
            success: true,
            data: payload.data || payload
          })
          return
        }

        if (res.statusCode === 401) {
          wx.removeStorageSync("token")
          wx.showToast({ title: "登录已过期", icon: "none" })
          wx.reLaunch({ url: "/package-auth/login/login" })
          return
        }

        reject(new Error(payload.message || `请求失败(${res.statusCode})`))
      },
      fail(err) {
        reject(new Error(err.errMsg || "网络异常"))
      }
    })
  })
}

function uploadFile(url, filePath, fieldName = "file", formData = {}) {
  const token = wx.getStorageSync("token") || ""
  const authHeader = token ? (token.startsWith("Bearer ") ? token : `Bearer ${token}`) : ""

  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: `${BASE_URL}${url}`,
      filePath,
      name: fieldName,
      formData,
      header: {
        ...(authHeader ? { Authorization: authHeader } : {})
      },
      success(res) {
        try {
          const payload = JSON.parse(res.data || "{}")
          const code = String(payload.code)
          if (res.statusCode === 200 && (code === "200" || code === "1" || payload.success === true)) {
            resolve({
              success: true,
              data: payload.data || payload
            })
            return
          }
          reject(new Error(payload.message || "上传失败"))
        } catch (e) {
          reject(new Error("解析上传响应失败"))
        }
      },
      fail(err) {
        reject(new Error(err.errMsg || "上传失败"))
      }
    })
  })
}

module.exports = {
  request,
  uploadFile
}
