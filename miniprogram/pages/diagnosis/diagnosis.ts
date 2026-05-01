import { requireLogin } from '../../utils/auth'
import { uploadDiagnosis, type DiagnosisResult } from '../../utils/request'
import { setDiagnosisContext } from '../../utils/diagnosisContext'

Page({
  data: {
    riceVariety: '',
    symptomDesc: '',
    imagePath: '',
    loading: false,
    result: null as DiagnosisResult | null,
  },
  onVariety(e: WechatMiniprogram.Input) {
    this.setData({ riceVariety: e.detail.value })
  },
  onSymptom(e: WechatMiniprogram.Input) {
    this.setData({ symptomDesc: e.detail.value })
  },
  chooseImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const f = res.tempFiles[0]
        if (!f || !f.tempFilePath) return
        this.setData({ imagePath: f.tempFilePath, result: null })
      },
    })
  },
  clearImage() {
    this.setData({ imagePath: '', result: null })
  },
  async startDiagnosis() {
    if (!requireLogin()) return
    const { imagePath, riceVariety, symptomDesc } = this.data
    if (!imagePath) {
      wx.showToast({ title: '请先选择叶片图片', icon: 'none' })
      return
    }
    this.setData({ loading: true })
    try {
      const result = await uploadDiagnosis(imagePath, riceVariety, symptomDesc)
      this.setData({ result })
      wx.showToast({ title: '识别完成', icon: 'success' })
    } catch (e) {
      wx.showToast({
        title: e instanceof Error ? e.message : '识别失败',
        icon: 'none',
        duration: 2500,
      })
    } finally {
      this.setData({ loading: false })
    }
  },
  goDetail() {
    const id = this.data.result && this.data.result.detectionRecordId
    if (id == null) return
    wx.navigateTo({
      url: `/pages/detection-detail/detection-detail?id=${id}`,
    })
  },
  goChat() {
    const r = this.data.result
    const mid = r && r.memoryId
    if (!r || !mid) {
      wx.showToast({ title: '本次诊断未返回会话 ID', icon: 'none' })
      wx.navigateTo({ url: '/pages/chat/chat' })
      return
    }
    setDiagnosisContext({
      memoryId: mid,
      detectionRecordId: r.detectionRecordId,
      classCn: r.classCn,
      confidence: r.confidence,
      riceVariety: this.data.riceVariety,
      symptomDesc: this.data.symptomDesc,
      treatmentSummary: r.treatment,
      analysisResult: r.analysisResult,
    })
    wx.navigateTo({
      url: `/pages/chat/chat?memoryId=${encodeURIComponent(mid)}&from=diagnosis`,
    })
  },
})
