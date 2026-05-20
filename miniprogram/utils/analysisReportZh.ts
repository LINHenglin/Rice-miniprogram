/** 将后端返回的分析报告 Markdown 中的英文病害名、常见英文标题等转为中文展示 */

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** 英文类别 slug → 中文（按 slug 长度降序，避免短串误伤长串） */
const DISEASE_SLUG_TO_ZH: [string, string][] = [
  ['bacterial_leaf_blight', '白叶枯病'],
  ['bacterial_leaf_streak', '细菌性条斑病'],
  ['brown_leaf_spot', '褐斑病'],
  ['narrow_brown_leaf_spot', '窄条斑叶枯病'],
  ['bacterial_panicle_blight', '细菌性穗腐病'],
  ['sheath_rot', '鞘腐病'],
  ['sheath_blight', '纹枯病'],
  ['neck_blast', '穗颈瘟'],
  ['leaf_blast', '叶瘟'],
  ['panicle_blast', '穗瘟'],
  ['false_smut', '稻曲病'],
  ['leaf_scald', '叶烧病'],
  ['brown_spot', '胡麻斑病'],
  ['narrow_brown_spot', '窄褐斑病'],
  ['grassy_stunt', '草丛矮缩病'],
  ['ragged_stunt', '齿叶矮缩病'],
  ['rice_tungro', '东格鲁病'],
  ['tungro', '东格鲁病'],
  ['root_rot', '根腐病'],
  ['seedling_blight', '苗瘟'],
  ['stem_rot', '茎腐病'],
  ['healthy', '健康'],
]

const PHRASES: [RegExp, string][] = [
  [/Top\s*5/gi, '前五类'],
  [/Top\s*10/gi, '前十类'],
  [/Deep\s*Learning\s*Model/gi, '深度学习模型'],
  [/Deep\s*Learning/gi, '深度学习'],
  [/\bConfidence\b/gi, '置信度'],
  [/\bProbabilities\b/gi, '各类别概率'],
  [/\bProbability\b/gi, '概率'],
  [/\bPrediction\b/gi, '预测'],
  [/\bPredicted\b/gi, '预测'],
  [/\bCategory\b/gi, '类别'],
  [/\bCategories\b/gi, '类别'],
  [/\bReport\b/gi, '报告'],
  [/\bResult\b/gi, '结果'],
  [/\bModel\b/gi, '模型'],
]

/** Markdown 图片/链接中的 () 不参与「去括号」 */
function shieldMarkdownLinks(s: string, tokens: string[]): string {
  return s.replace(/!?\[[^\]]*\]\([^)]*\)/g, (m) => {
    const i = tokens.length
    tokens.push(m)
    return `@@MDLINK_${i}@@`
  })
}

function unshieldMarkdownLinks(s: string, tokens: string[]): string {
  let t = s
  for (let i = tokens.length - 1; i >= 0; i--) {
    t = t.split(`@@MDLINK_${i}@@`).join(tokens[i])
  }
  return t
}

/** 去掉全角/半角括号及其中的全部内容（含空格），支持多层括号 */
function stripParentheticalGroups(s: string): string {
  const linkTokens: string[] = []
  let t = shieldMarkdownLinks(s, linkTokens)
  let prev = ''
  while (t !== prev) {
    prev = t
    t = t.replace(/（[^（）]*）/g, '')
    t = t.replace(/\([^()]*\)/g, '')
  }
  t = unshieldMarkdownLinks(t, linkTokens)
  return t
    .split('\n')
    .map((line) => line.replace(/^[ \t]+/g, '').replace(/[ \t]+$/g, ''))
    .join('\n')
}

export function localizeAnalysisReport(text: string): string {
  let t = text
  // 不向用户展示检测记录主键（旧会话里模型可能复述「记录ID：x」）
  t = t.replace(/基于记录ID[:：]\s*\d+\s*的/g, '基于')
  t = t.replace(/记录ID[:：]\s*\d+/g, '')
  t = t.replace(/检测记录(?:编号|ID)?[:：]\s*\d+/gi, '')
  for (const [re, zh] of PHRASES) {
    t = t.replace(re, zh)
  }
  t = stripParentheticalGroups(t)
  const sorted = [...DISEASE_SLUG_TO_ZH].sort((a, b) => b[0].length - a[0].length)
  for (const [slug, zh] of sorted) {
    t = t.replace(new RegExp(`\\b${escapeRe(slug)}\\b`, 'gi'), zh)
  }
  return t
}
