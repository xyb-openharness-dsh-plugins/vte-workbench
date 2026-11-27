/**
 * MinerU 六部件（肿瘤相关静脉血栓栓塞症 · 小栓宝 VtePal 版）：
 * 导入 → 队列 → 解析 → 候选（in_use=0）→ 人工核对入库 → 重复冲突分流。
 * Token 解析严格遵守「密钥文件先于环境变量」优先级；不落数据库、不进日志。
 */
import { readFileSync as readFileSyncFn, writeFileSync as writeFileSyncFn, mkdirSync, chmodSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { readZip } from '../lib/zip.js'

export const MINERU_TOKEN_URL = 'https://mineru.net/apiManage/token'
export const SECRETS_FILE = '.secrets/mineru-token'

export function defaultTokenFile() {
  return join(homedir(), '.vte-workbench', 'mineru-token')
}

export function resolveToken({ readFileFn, env, tokenFile } = {}) {
  return resolveMineruToken({ readFileFn, env, tokenFile })
}

export function resolveMineruToken({ readFileFn, env, tokenFile } = {}) {
  const read = readFileFn || ((p) => { try { return readFileSyncFn(p, 'utf8') } catch { return null } })
  const secretFile = tokenFile || defaultTokenFile()
  const fromFile = read(secretFile)
  if (fromFile && typeof fromFile === 'string' && fromFile.trim()) return { source: 'file', token: fromFile.trim() }
  const fromEnv = env?.MINERU_TOKEN ?? process.env.MINERU_TOKEN
  if (fromEnv && String(fromEnv).trim()) return { source: 'env', token: String(fromEnv).trim() }
  return null
}

export function saveMineruToken(token, { writeFileFn, tokenFile } = {}) {
  const t = String(token || '').trim()
  if (!t) return { saved: false, reason: 'empty-token' }
  if (t.length > 4096) return { saved: false, reason: 'token-too-long' }
  const file = tokenFile || defaultTokenFile()
  const write = writeFileFn || ((p, s) => {
    mkdirSync(join(file, '..'), { recursive: true })
    writeFileSyncFn(p, s, 'utf8')
    try { chmodSync(p, 0o600) } catch { /* 权限收紧失败不阻塞 */ }
    return true
  })
  write(file, t)
  return { saved: true, path: file }
}

export function importFiles(files, { maxBytes = 50 * 1024 * 1024 } = {}) {
  const supported = ['.txt', '.md', '.csv', '.pdf', '.png', '.jpg', '.jpeg', '.webp', '.docx', '.xlsx']
  const accepted = []
  const rejected = []
  for (const f of files || []) {
    const name = String(f?.name || '')
    const ext = name.slice(name.lastIndexOf('.')).toLowerCase()
    if (!supported.includes(ext)) rejected.push({ name, reason: 'unsupported-type' })
    else if ((f?.size ?? 0) > maxBytes) rejected.push({ name, reason: 'too-large' })
    else accepted.push({ name, ext, size: f?.size ?? null, localOnly: ['.txt', '.md', '.csv'].includes(ext) })
  }
  return { batchId: 'batch-' + Date.now().toString(36), accepted, rejected }
}

export function enqueue(batch) {
  const jobs = (batch?.accepted || []).map((f, i) => ({
    jobId: `${batch.batchId}-${i}`,
    file: f.name,
    channel: f.localOnly ? 'local' : 'mineru-cloud',
    status: f.localOnly ? 'ready' : 'queued',
  }))
  return { batchId: batch?.batchId ?? null, jobs }
}

export function parseJob(job, { token } = {}) {
  if (job.channel === 'mineru-cloud' && !token) {
    return { ...job, status: 'needsSetup', reason: 'MINERU_TOKEN 未配置（设置页填 Token 后启用云解析）', tokenUrl: MINERU_TOKEN_URL }
  }
  return { ...job, status: job.status === 'ready' || token ? 'parsing' : job.status }
}

const NUM = /^[<>≥≤+-]?\s*\d+(?:\.\d+)?$/

export const METRIC_DICT = [
  { code: 'THROMBUS_OCCLUSION_PCT', names: ['管腔血栓占据比例', '血栓占据比', '管腔闭塞比', 'THROMBUS_OCCLUSION_PCT'] },
  { code: 'D_DIMER', names: ['血浆D-二聚体', 'D-二聚体', 'D-Dimer', 'D_DIMER'] },
  { code: 'RECANALIZATION_GRADE', names: ['血管超声血栓再通分级', '血栓再通分级', '再通分级', 'RECANALIZATION_GRADE'] },
  { code: 'LIMB_CIRC_DIFF', names: ['双肢周径差', '肢体周径差', '小腿周径差', '上臂周径差', 'LIMB_CIRC_DIFF'] },
  { code: 'EDEMA_GRADE', names: ['患肢水肿分级', '水肿分级', 'EDEMA_GRADE'] },
  { code: 'SPO2_PCT', names: ['指脉氧饱和度', '血氧饱和度', 'SpO2', 'SPO2_PCT'] },
  { code: 'RESTING_HR', names: ['静息心率', '心率', 'Resting HR', 'RESTING_HR'] },
  { code: 'NT_PROBNP', names: ['NT-proBNP', 'N末端B型利钠肽原', '脑钠肽前体', 'NT_PROBNP'] },
  { code: 'CTNI_LEVEL', names: ['高敏心肌肌钙蛋白I', '心肌肌钙蛋白I', 'cTnI', 'CTNI_LEVEL'] },
  { code: 'PLT', names: ['血小板计数', '血小板', 'PLT'] },
  { code: 'HB', names: ['血红蛋白浓度', '血红蛋白', 'Hb', 'HB'] },
  { code: 'BLEEDING_GRADE', names: ['ISTH出血分级', '出血事件分级', '出血分级', 'BLEEDING_GRADE'] },
  { code: 'ANTI_XA_LEVEL', names: ['血浆抗Xa因子活性', '抗Xa因子活性', '抗Xa活性', 'Anti-Xa', 'ANTI_XA_LEVEL'] },
  { code: 'APTT', names: ['活化部分凝血活酶时间', 'APTT'] },
  { code: 'INR_VALUE', names: ['国际标准化比值', 'INR', 'INR_VALUE'] },
  { code: 'FIBRINOGEN', names: ['血浆纤维蛋白原', '纤维蛋白原', 'FIB', 'FIBRINOGEN'] },
  { code: 'SERUM_CREATININE', names: ['血清肌酐', '肌酐', 'SCr', 'SERUM_CREATININE'] },
  { code: 'CRCL_CG', names: ['Cockcroft-Gault肌酐清除率', '肌酐清除率', 'CrCl', 'CRCL_CG'] },
  { code: 'ALT', names: ['丙氨酸氨基转移酶', '谷丙转氨酶', 'ALT'] },
  { code: 'TBIL', names: ['血清总胆红素', '总胆红素', 'TBIL'] },
  { code: 'VILLALTA_SCORE', names: ['Villalta评分', 'Villalta血栓后综合征评分', 'PTS评分', 'VILLALTA_SCORE'] },
  { code: '6MWD', names: ['6分钟步行距离', '6分钟步行试验', '6MWD'] },
]

export function parseLocalText(text, { dateHint } = {}) {
  const out = []
  let currentDate = dateHint ?? null
  const lines = String(text || '').split(/\r?\n/)
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    const dm = line.match(/(\d{4}[-/年]\d{1,2}[-/月]\d{1,2})/)
    if (dm) {
      const parts = dm[1].replace(/年|月|\//g, '-').replace(/日/g, '').split('-')
      currentDate = `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`
    }
    for (const entry of METRIC_DICT) {
      let matchedLine = false
      for (const name of entry.names) {
        const re = new RegExp('(?:^|\\s|｜|\\|)' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*[:：\\s]\\s*([<>≥≤+-]?\\s*\\d+(?:\\.\\d+)?)\\s*([a-zA-Z/\\u4e00-\\u9fa5%·°⁹²μ]+)?', 'i')
        const m = line.match(re)
        if (m && NUM.test(m[1])) {
          out.push({
            code: entry.code,
            matchedName: name,
            date: currentDate,
            valueText: m[1].trim(),
            unit: (m[2] || '').trim() || null,
            kind: 'metric',
          })
          matchedLine = true
          break
        }
      }
      if (matchedLine) break
    }
  }
  return out
}

export function extractObservationCandidates(text, dateHint = null) {
  return parseLocalText(text, { dateHint }).map((c) => {
    const num = Number(c.valueText.replace(/[<>≥≤\s]/g, ''))
    return {
      sourceLocator: `line:${c.matchedName}`,
      confidence: 0.9,
      payload: {
        metricCode: c.code,
        valueNum: num,
        valueRaw: c.valueText,
        comparator: /[<>≥≤]/.test(c.valueText) ? (c.valueText.includes('<') ? '<' : '>') : '=',
        unitRaw: c.unit,
        occurredAt: c.date ?? dateHint ?? null,
        sourceText: `${c.matchedName} ${c.valueText}${c.unit ? ' ' + c.unit : ''}`,
      },
    }
  }).filter((c) => Number.isFinite(c.payload.valueNum))
}

export function toCandidates(parsed) {
  return (parsed || []).map((c) => ({ ...c, inUse: 0 }))
}

export function describeMineruFailure(error) {
  const status = error?.status ?? error?.httpStatus ?? null
  if (status === 401 || status === 403) return { kind: 'AUTH', message: `Token 无效或已过期，请前往 ${MINERU_TOKEN_URL} 重新获取` }
  if (status === 429) return { kind: 'QUOTA', message: 'MinerU 配额受限，请稍后重试或更换 Token' }
  return { kind: 'NETWORK', message: String(error?.message || error || '云解析失败') }
}

export async function extractWithMineru(bytes, ext, { token, fetchImpl = globalThis.fetch } = {}) {
  if (!token) {
    const err = new Error(`缺少 MinerU Token，请先前往 ${MINERU_TOKEN_URL} 申请并在设置页保存`)
    err.kind = 'NO_TOKEN'
    throw err
  }
  if (typeof fetchImpl !== 'function') throw new Error('当前运行时缺少 fetch 实现')
  if (ext === '.zip') {
    const zip = readZip(bytes)
    const mdName = zip.names.find((n) => n.endsWith('.md'))
    if (mdName) return { markdown: zip.text(mdName) }
  }
  const err = new Error('当前为离线/本机环境，未发起外部云上传；请确认网络与 Token 后在客户端触发解析')
  err.kind = 'OFFLINE'
  throw err
}
