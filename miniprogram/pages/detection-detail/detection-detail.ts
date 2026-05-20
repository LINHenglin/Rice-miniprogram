import { resolveRemoteAssetUrl } from '../../config'
import { openRecordDetectionPage } from '../../utils/historyRoute'
import { requireLogin } from '../../utils/auth'
import { request, type DiagnosisResult } from '../../utils/request'
import { formatTimeLabel } from '../../utils/format'
import { setDiagnosisContext } from '../../utils/diagnosisContext'
import { localizeAnalysisReport } from '../../utils/analysisReportZh'
import { parseSimpleMarkdown, type MdLine } from '../../utils/simpleMarkdown'

Page({
  data: {
    id: '',
    detail: null as DiagnosisResult | null,
    timeLabel: '',
    loading: true,
    analysisLines: [] as MdLine[],
  },
  onLoad(query: Record<string, string | undefined>) {
    if (!requireLogin()) {
      return
    }
    const id = query.id || ''
    this.setData({ id })
    if (!id) {
      this.setData({ loading: false, analysisLines: [] })
      wx.showToast({ title: '缺少记录 ID', icon: 'none' })
      return
    }
    this.fetchDetail(id)
  },
  async fetchDetail(id: string) {
    this.setData({ loading: true })
    try {
      const raw = await request<DiagnosisResult>({
        url: `/user/ai/detectionRecodeDetail/${id}`,
        method: 'GET',
      })
      const detail: DiagnosisResult = {
        ...raw,
        imgUrl: raw.imgUrl ? resolveRemoteAssetUrl(raw.imgUrl) : raw.imgUrl,
        mergedImageUrl: raw.mergedImageUrl ? resolveRemoteAssetUrl(raw.mergedImageUrl) : raw.mergedImageUrl,
        binaryMaskUrl: raw.binaryMaskUrl ? resolveRemoteAssetUrl(raw.binaryMaskUrl) : raw.binaryMaskUrl,
      }
      const rawAnalysis = detail.analysisResult ? String(detail.analysisResult) : ''
      const analysisText = rawAnalysis ? localizeAnalysisReport(rawAnalysis) : ''
      const analysisLines = analysisText ? parseSimpleMarkdown(analysisText) : []
      this.setData({
        detail,
        timeLabel: formatTimeLabel(detail.createTime),
        analysisLines,
      })
    } catch (e) {
      this.setData({ analysisLines: [] })
      wx.showToast({
        title: e instanceof Error ? e.message : '加载失败',
        icon: 'none',
      })
    } finally {
      this.setData({ loading: false })
    }
  },
  goChat() {
    const d = this.data.detail
    const mid = d && d.memoryId
    if (!d || !mid) {
      wx.showToast({ title: '该记录无关联会话', icon: 'none' })
      wx.navigateTo({ url: '/pages/chat/chat' })
      return
    }
    setDiagnosisContext({
      memoryId: mid,
      detectionRecordId: d.detectionRecordId,
      classCn: d.classCn,
      confidence: d.confidence,
      treatmentSummary: d.treatment,
      analysisResult: d.analysisResult,
    })
    wx.navigateTo({
      url: `/pages/chat/chat?memoryId=${encodeURIComponent(mid)}&from=record`,
    })
  },
  goList() {
    wx.navigateBack({
      fail: () => {
        openRecordDetectionPage()
      },
    })
  },
})
