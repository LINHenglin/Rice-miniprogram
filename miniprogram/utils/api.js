const { request, uploadFile } = require("./request")

const userApi = {
  login(data) {
    return request({
      url: "/user/user/login",
      method: "POST",
      data
    })
  },
  getUserInfo() {
    return request({
      url: "/user/user/getUserInfo",
      method: "GET"
    })
  },
  updateUser(data) {
    return request({
      url: "/user/user/updateUser",
      method: "POST",
      data
    })
  }
}

const aiApi = {
  diagnosis(filePath, riceVariety, symptomDesc) {
    const formData = {}
    if (riceVariety) formData.riceVariety = riceVariety
    if (symptomDesc) formData.symptomDesc = symptomDesc
    return uploadFile("/user/ai/diagnosis", filePath, "file", formData)
  },
  chat(memoryId, question) {
    return request({
      url: "/user/ai/chat",
      method: "POST",
      data: { memoryId, question }
    })
  },
  chatRecodePageQuery(page, pageSize) {
    return request({
      url: "/user/ai/chatRecodePageQuery",
      method: "POST",
      data: { page, pageSize }
    })
  },
  getDetectionRecords(page, pageSize) {
    return request({
      url: "/user/ai/detectionRecodePageQuery",
      method: "POST",
      data: { page, pageSize }
    })
  }
}

const adminApi = {
  getStats() {
    return request({
      url: "/admin/stats",
      method: "GET"
    })
  },
  getUserPage(page, pageSize, keyword) {
    return request({
      url: "/admin/user/pageQuery",
      method: "POST",
      data: { page, pageSize, keyword: keyword || "" }
    })
  },
  setUserStatus(userId, disabled) {
    return request({
      url: "/admin/user/status",
      method: "POST",
      data: { userId, disabled }
    })
  }
}

module.exports = {
  userApi,
  aiApi,
  adminApi
}
