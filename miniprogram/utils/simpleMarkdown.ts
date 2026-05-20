import { localizeAnalysisReport } from './analysisReportZh'

/**
 * 将常见 Markdown 结构拆成行，供详情页排版（避免整段纯文本难以阅读）。
 * 仅做轻量解析，不追求完整 Markdown 语法；兼容真机 ES5 目标。
 */
export type MdLineType = 'h1' | 'h2' | 'h3' | 'li' | 'quote' | 'p' | 'spacer'

export interface MdLine {
  type: MdLineType
  text: string
  /** 列表渲染用，同一次 parse 内自增 */
  id?: number
}

function stripInlineMd(s: string): string {
  return s
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/`(.+?)`/g, '$1')
}

/**
 * AI 常把标题/列表粘在一段里不换行，先插入换行再 parse，分段才明显。
 */
export function expandInlineMarkdownBreaks(s: string): string {
  let t = (s || '').replace(/\r\n/g, '\n')
  // 标题紧跟前文：…文### 标题
  t = t.replace(/([^\n#])(#{1,6}\s)/g, '$1\n\n$2')
  // 句号/叹号后接有序列表 1. 2.
  t = t.replace(/([。！？；])(\s*)(\d+\.\s+)/g, '$1$2\n$3')
  // 句号后接无序列表
  t = t.replace(/([。！？；])(\s*[-*]\s+)/g, '$1\n$2')
  // 句号后接常见分段词
  t = t.replace(
    /([。！？])(\s*(?:首先|其次|再者|再次|另外|此外|最后|总之|综上|建议|注意|提示)[：:])/g,
    '$1\n\n$2',
  )
  t = t.replace(/\n{4,}/g, '\n\n\n')
  return t
}

/** 农技对话气泡：可流式增量解析，与 parseSimpleMarkdown 输出一致；与检测详情一致做报告中文与去括号 */
export function parseAssistantChatMarkdown(md: string): MdLine[] {
  const localized = localizeAnalysisReport(md || '')
  return parseSimpleMarkdown(expandInlineMarkdownBreaks(localized))
}

export function parseSimpleMarkdown(md: string): MdLine[] {
  const result: MdLine[] = []
  if (md == null || md === '') {
    return result
  }
  const lines = md.split(/\r?\n/)
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]
    let line = raw.replace(/\s+$/g, '')
    const trimmed = line.trim()
    if (trimmed === '') {
      result.push({ type: 'spacer', text: '', id: result.length })
      continue
    }
    line = trimmed
    let type: MdLineType = 'p'
    let text = line
    if (/^###\s+/.test(line)) {
      type = 'h3'
      text = line.replace(/^###\s+/, '')
    } else if (/^##\s+/.test(line)) {
      type = 'h2'
      text = line.replace(/^##\s+/, '')
    } else if (/^#\s+/.test(line)) {
      type = 'h1'
      text = line.replace(/^#\s+/, '')
    } else if (/^[-*]\s+/.test(line)) {
      type = 'li'
      text = line.replace(/^[-*]\s+/, '')
    } else if (/^\d+\.\s+/.test(line)) {
      type = 'li'
      text = line.replace(/^\d+\.\s+/, '')
    } else if (/^>\s+/.test(line)) {
      type = 'quote'
      text = line.replace(/^>\s+/, '')
    }
    if (type === 'p') {
      text = stripInlineMd(line)
    } else {
      text = stripInlineMd(text)
    }
    result.push({ type: type, text: text, id: result.length })
  }
  return result
}
