export interface DiagnosisContext {
  memoryId: string
  detectionRecordId?: number
  classCn?: string
  confidence?: number
  riceVariety?: string
  symptomDesc?: string
  treatmentSummary?: string
  /** 数据库中的完整分析报告（Markdown），首条提问时拼到 question 前作为 AI 上下文 */
  analysisResult?: string
}

interface AppWithCtx {
  globalData: Record<string, unknown>
}

const KEY = 'lastDiagnosisContext'

function appData(): Record<string, unknown> {
  const app = getApp<AppWithCtx>()
  if (!app.globalData) app.globalData = {}
  return app.globalData
}

export function setDiagnosisContext(ctx: DiagnosisContext): void {
  appData()[KEY] = ctx
}

export function popDiagnosisContext(memoryId: string): DiagnosisContext | null {
  const data = appData()
  const v = data[KEY] as DiagnosisContext | undefined
  if (!v || v.memoryId !== memoryId) return null
  delete data[KEY]
  return v
}

export function buildDefaultPrompt(ctx: DiagnosisContext): string {
  if (ctx.analysisResult) {
    return '请基于上述识别报告，给出田间管理与用药防治建议。'
  }
  const parts: string[] = []
  if (ctx.classCn) {
    const conf =
      ctx.confidence != null ? `（置信度 ${(ctx.confidence * 100).toFixed(1)}%）` : ''
    parts.push(`刚才识别结果显示：${ctx.classCn}${conf}`)
  }
  if (ctx.riceVariety) parts.push(`水稻品种：${ctx.riceVariety}`)
  if (ctx.symptomDesc) parts.push(`症状描述：${ctx.symptomDesc}`)
  parts.push('请帮我进一步判断病因，并给出在田管理与用药防治建议。')
  return parts.join('\n')
}

/** 给 AI 用的上下文前缀：包含完整 analysisResult 时，让 AI 基于报告回答 */
export function buildContextPrefix(ctx: DiagnosisContext): string {
  if (ctx.analysisResult) {
    const meta: string[] = []
    if (ctx.detectionRecordId != null) meta.push(`记录ID：${ctx.detectionRecordId}`)
    if (ctx.riceVariety) meta.push(`品种：${ctx.riceVariety}`)
    if (ctx.symptomDesc) meta.push(`症状描述：${ctx.symptomDesc}`)
    const head = meta.length ? meta.join('；') + '\n\n' : ''
    return (
      `以下是本次水稻叶片识别的完整分析报告，请基于该报告回答我接下来的问题：\n\n` +
      head +
      `${ctx.analysisResult}\n\n---\n\n用户问题：`
    )
  }
  const parts: string[] = []
  if (ctx.classCn) {
    const conf =
      ctx.confidence != null ? `（置信度 ${(ctx.confidence * 100).toFixed(1)}%）` : ''
    parts.push(`本次识别结果：${ctx.classCn}${conf}`)
  }
  if (ctx.riceVariety) parts.push(`品种：${ctx.riceVariety}`)
  if (ctx.symptomDesc) parts.push(`症状描述：${ctx.symptomDesc}`)
  if (ctx.treatmentSummary) parts.push(`系统给出的初步建议：${ctx.treatmentSummary}`)
  if (!parts.length) return ''
  return parts.join('\n') + '\n\n---\n\n用户问题：'
}
