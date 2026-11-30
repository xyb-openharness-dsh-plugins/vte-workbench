/**
 * 小栓宝 VtePal · 真实 SQLite 持久化层（对应 schema/schema.sql & 0001_initial.sql）
 *
 * 硬约束：
 *  1. 迁移只增不改（schema/00*.sql 按编号执行并记录 sha256 账本）；
 *  2. 裸 SELECT 一律 ORDER BY rowid 保证读序确定；
 *  3. 演示种子直接同源读取 public/demo-data.js（开发态回退 prototypes/v0.1/demo-data.js），杜绝两套数据漂移；
 *  4. 三出口私密隔离走 lib/privacy.mjs 的 filterPublicRecords / stripPrivateFromBootstrap；
 *  5. 全部事实写入支持版本字段 ver，新建真实档案写 is_demo = 0 与 A/B 演示档案并存。
 */
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { filterPublicRecords, stripPrivateFromBootstrap, countPrivateRecords } from './privacy.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
export const ROOT_DIR = join(HERE, '..')
export const SCHEMA_DIR = join(ROOT_DIR, 'schema')

export function migrationFiles(dir = SCHEMA_DIR) {
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter((f) => /^\d{4}_.*\.sql$/.test(f)).sort()
}

export function sha256(text) {
  return createHash('sha256').update(text).digest('hex')
}

export function openStore(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
  const db = new DatabaseSync(file)
  db.exec('PRAGMA foreign_keys = ON;')
  db.exec('PRAGMA journal_mode = WAL;')
  migrate(db)
  return db
}

export function migrate(db, dir = SCHEMA_DIR) {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    migration TEXT PRIMARY KEY,
    sha256 TEXT NOT NULL,
    applied_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`)
  const applied = new Set(
    db.prepare('SELECT migration FROM schema_migrations ORDER BY rowid').all().map((r) => r.migration),
  )
  const files = migrationFiles(dir)
  let ran = 0
  for (const f of files) {
    if (applied.has(f)) continue
    const sql = readFileSync(join(dir, f), 'utf8')
    db.exec('BEGIN')
    try {
      db.exec(sql)
      db.prepare('INSERT INTO schema_migrations (migration, sha256) VALUES (?,?)').run(f, sha256(sql))
      db.exec('COMMIT')
      ran += 1
    } catch (error) {
      db.exec('ROLLBACK')
      throw new Error(`迁移 ${f} 失败：${error.message}`)
    }
  }
  return { ran, total: files.length }
}

export function closeStore(db) {
  try { db?.close?.() } catch { /* 已关闭 */ }
}

export function tableNames(db) {
  return db.prepare(`SELECT name FROM sqlite_master WHERE type='table'
    AND name NOT LIKE 'sqlite_%' AND name <> 'schema_migrations' ORDER BY name`).all().map((r) => r.name)
}

let _cachedSeed = null
export function loadDemoSeed() {
  if (_cachedSeed) return _cachedSeed
  const cands = [
    join(ROOT_DIR, 'public', 'demo-data.js'),
    join(ROOT_DIR, 'prototypes', 'v0.1', 'demo-data.js'),
  ]
  const file = cands.find((p) => existsSync(p))
  if (!file) throw new Error('找不到 demo-data.js（既无 public/ 也无 prototypes/v0.1/）')
  const code = readFileSync(file, 'utf8')
  const sandbox = { window: {} }
  sandbox.globalThis = sandbox.window
  runInNewContext(code, sandbox, { filename: file })
  if (!sandbox.window.DEMO_DATA) throw new Error('demo-data.js 未导出 DEMO_DATA')
  _cachedSeed = sandbox.window.DEMO_DATA
  return _cachedSeed
}

export function hasDemoData(db) {
  const row = db.prepare('SELECT COUNT(*) AS n FROM subjects WHERE is_demo = 1').get()
  return Number(row?.n || 0) > 0
}

const CHILD_TABLES = [
  'lab_results', 'vte_diagnosis', 'vessel_assessments', 'treatment_courses',
  'bleeding_plt_logs', 'pe_cardiopulm_logs', 'renal_ddi_logs',
  'crt_pts_logs', 'feelings_logs', 'visit_prep_items', 'trials_matches',
  'viewpoints', 'reports', 'hospitals', 'documents', 'meds', 'profile_facts',
  'section_titles', 'metric_group_titles',
]

export const DEFAULT_METRIC_GROUPS = [
  { key: 'thrombus_burden_recanal', title: '1. 血栓溶解与血管超声负荷' },
  { key: 'limb_circ_edema', title: '2. 双肢对称周径差与水肿' },
  { key: 'pe_cardiopulmonary_strain', title: '3. 肺栓塞心肺氧合与右心负荷' },
  { key: 'thrombocytopenia_safety', title: '4. 肿瘤抗凝伴血小板减少防线' },
  { key: 'isth_bleeding_events', title: '5. 出血风险与 ISTH 出血事件' },
  { key: 'anticoag_pk_coag', title: '6. 抗凝药代与凝血功能' },
  { key: 'renal_crcl_dosing', title: '7. 肾小球滤过率与 DOACs/LMWH 适配' },
  { key: 'hepatic_ddi_safety', title: '8. 抗肿瘤-抗凝相互作用与肝功' },
  { key: 'pts_villalta_function', title: '9. 血栓后综合征 PTS 与活动' },
]

export function seedDemoData(db, { force = false } = {}) {
  if (!force && hasDemoData(db)) {
    const n = db.prepare('SELECT COUNT(*) AS n FROM subjects').get().n
    return { skipped: true, profiles: Number(n) }
  }
  const seed = loadDemoSeed()
  db.exec('BEGIN')
  try {
    if (force) {
      const demoKeys = db.prepare('SELECT profile_key FROM subjects WHERE is_demo = 1 ORDER BY rowid').all().map((r) => r.profile_key)
      for (const k of demoKeys) {
        for (const t of CHILD_TABLES) db.prepare(`DELETE FROM ${t} WHERE profile_key = ?`).run(k)
        db.prepare('DELETE FROM subjects WHERE profile_key = ?').run(k)
      }
    }

    const insMetric = db.prepare(`INSERT OR REPLACE INTO metric_defs
      (key, title, category, unit, decimals, chart_mode, change_mode, color, ctcae_term, note, ord)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    ;(seed.METRIC_DEFS || []).forEach((m, idx) => {
      insMetric.run(
        m.key, m.title, m.category, m.unit, m.decimals ?? 1,
        m.chartMode || 'curve', m.changeMode || 'pct',
        m.color || '#1e5a8a', m.ctcaeTerm ?? null, m.note ?? null, idx,
      )
    })

    const insSubject = db.prepare(`INSERT OR REPLACE INTO subjects
      (profile_key, name, age_years, meta, headline, anchor_date, anchor_label, action_plan, dash_keys, created_on, is_demo)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    const insGroupTitle = db.prepare(`INSERT OR REPLACE INTO metric_group_titles
      (profile_key, category, title, ord) VALUES (?,?,?,?)`)
    const insDiag = db.prepare(`INSERT INTO vte_diagnosis
      (profile_key, specimen_date, thrombus_site_text, vte_subtype_text, primary_cancer_text,
       khorana_verbatim_text, spesi_verbatim_text, rv_strain_imaging_text, catheter_port_text,
       diagnosis_org, report_ref, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insVessel = db.prepare(`INSERT INTO vessel_assessments
      (profile_key, assessed_on, timepoint_label, thrombus_occlusion_pct, recanalization_grade,
       d_dimer_val, limb_circ_diff_cm, edema_grade, ctpa_rv_note, report_note_verbatim, lab_org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insTreat = db.prepare(`INSERT INTO treatment_courses
      (profile_key, course_kind, title, regimen_text, start_date, end_date, dose_adjust_cnt,
       cycle_count, cumulative_note, status_text, org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insLab = db.prepare(`INSERT INTO lab_results
      (profile_key, metric_key, measured_on, care_phase, value, value_text, unit, ref_low, ref_high, method, org, report_id, is_private, note, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insBleedPlt = db.prepare(`INSERT INTO bleeding_plt_logs
      (profile_key, logged_on, plt_val, hb_val, bleeding_grade, anti_xa_val,
       stepdown_action_note, tpo_support_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insPeCardio = db.prepare(`INSERT INTO pe_cardiopulm_logs
      (profile_key, logged_on, spo2_pct, resting_hr, nt_probnp_val, ctni_val,
       spesi_note, oxygen_echo_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insRenalDdi = db.prepare(`INSERT INTO renal_ddi_logs
      (profile_key, assessed_on, regimen_cycle_text, scr_umol, crcl_cg_mlmin, alt_ul, tbil_umol,
       body_weight_kg, ddi_check_note, dose_rule_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insCrtPts = db.prepare(`INSERT INTO crt_pts_logs
      (profile_key, logged_on, villalta_score, six_mwd_m, catheter_keep_note, ivcf_retrieval_note,
       compression_rehab_note, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,1)`)
    const insMed = db.prepare(`INSERT INTO meds
      (profile_key, name, schedule_text, since_on, note, is_private, ver)
      VALUES (?,?,?,?,?,?,1)`)
    const insVisit = db.prepare(`INSERT INTO visit_prep_items
      (profile_key, item_kind, content, source_ref, selected_for_export, added_on, answered_on, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,1)`)
    const insFeel = db.prepare(`INSERT INTO feelings_logs
      (profile_key, kind, noted_on, topic, body, author, is_private, ver)
      VALUES (?,?,?,?,?,?,?,1)`)
    const insReport = db.prepare(`INSERT INTO reports
      (profile_key, report_key, title, kind, reported_on, source_state, key_finding, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,1,?)`)
    const insDoc = db.prepare(`INSERT INTO documents
      (profile_key, name, doc_type, doc_date, state, file_path, is_private, created_on)
      VALUES (?,?,?,?,?,?,?,?)`)
    const insHosp = db.prepare(`INSERT INTO hospitals
      (profile_key, name, dept, contact, ver, created_on)
      VALUES (?,?,?,?,?,?)`)
    const insTrial = db.prepare(`INSERT OR REPLACE INTO trials_matches
      (profile_key, nct_id, record_id, snapshot_date, tier_label, matched_count, checked_count, unknown_count,
       evidence_json, status_note, is_saved, user_track_state, saved_on, note)
      VALUES (?,?,?,?,?,?,?,?,?,?,1,'准备问',?,NULL)`)
    const insFact = db.prepare(`INSERT OR REPLACE INTO profile_facts
      (profile_key, fact_key, fact_value, fact_date, is_private, ver)
      VALUES (?,?,?,?,0,1)`)

    const groups = Array.isArray(seed.METRIC_GROUPS) && seed.METRIC_GROUPS.length ? seed.METRIC_GROUPS : DEFAULT_METRIC_GROUPS

    for (const p of seed.profiles || []) {
      const dashKeys = Array.isArray(p.dashKeys) && p.dashKeys.length
        ? p.dashKeys
        : ['D_DIMER', 'PLT', 'RECANALIZATION_GRADE', 'BLEEDING_GRADE']
      insSubject.run(
        p.id, p.name, p.ageYears ?? null, p.tag ?? null, p.headline ?? null,
        p.anchorDate ?? null, p.anchorLabel ?? null, p.actionPlan ?? null,
        JSON.stringify(dashKeys), seed.TODAY, p.isDemo ? 1 : 0,
      )
      groups.forEach((g, idx) => insGroupTitle.run(p.id, g.key, g.title, idx))

      if (p.vteRecord && p.vteRecord.vteSubtypeText) {
        const dg = p.vteRecord
        insDiag.run(
          p.id, dg.specimenDate ?? null, dg.thrombusSiteText || '', dg.vteSubtypeText,
          dg.primaryCancerText ?? null, dg.khoranaVerbatimText ?? null, dg.spesiVerbatimText ?? null,
          dg.rvStrainImagingText ?? null, dg.catheterPortText ?? null,
          dg.diagnosisOrg ?? null, dg.reportRef ?? null, seed.TODAY,
        )
        if (dg.subtypeLabel) insFact.run(p.id, 'vte_subtype_label', dg.subtypeLabel, seed.TODAY)
      }
      for (const va of p.vesselAssessments || []) {
        insVessel.run(
          p.id, va.assessedOn, va.timepointLabel || 'followup', va.thrombusOcclusionPct ?? null,
          va.recanalizationGrade ?? null, va.dDimerVal ?? null, va.limbCircDiffCm ?? null,
          va.edemaGrade ?? null, va.ctpaRvNote ?? null, va.reportNoteVerbatim ?? null,
          va.labOrg ?? null, va.note ?? null, seed.TODAY,
        )
      }
      for (const t of p.treatments || []) {
        insTreat.run(
          p.id, t.courseKind, t.title, t.regimenText ?? null, t.startDate, t.endDate ?? null,
          t.doseAdjustCnt ?? null, t.cycleCount ?? null, t.cumulativeNote ?? null,
          t.statusText ?? null, t.org ?? null, t.note ?? null, seed.TODAY,
        )
      }
      for (const l of p.labs || []) {
        insLab.run(
          p.id, l.metricKey, l.date ?? null, l.carePhase ?? null, l.value ?? null, l.valueText ?? null,
          l.unit ?? null, l.refLow ?? null, l.refHigh ?? null, l.method ?? null,
          l.org ?? null, l.reportId ?? null, l.private ? 1 : 0, l.note ?? null,
        )
      }
      for (const bp of p.bleedingPltLogs || []) {
        insBleedPlt.run(
          p.id, bp.loggedOn, bp.pltVal ?? null, bp.hbVal ?? null, bp.bleedingGrade ?? null,
          bp.antiXaVal ?? null, bp.stepdownActionNote ?? null, bp.tpoSupportNote ?? null,
          bp.org ?? null, bp.note ?? null, bp.private ? 1 : 0,
        )
      }
      for (const pc of p.peCardiopulmLogs || []) {
        insPeCardio.run(
          p.id, pc.loggedOn, pc.spo2Pct ?? null, pc.restingHr ?? null,
          pc.ntProbnpVal ?? null, pc.ctniVal ?? null, pc.spesiNote ?? null,
          pc.oxygenEchoNote ?? null, pc.org ?? null, pc.note ?? null, pc.private ? 1 : 0,
        )
      }
      for (const rd of p.renalDdiLogs || []) {
        insRenalDdi.run(
          p.id, rd.assessedOn, rd.regimenCycleText ?? null, rd.scrUmol ?? null,
          rd.crclCgMlmin ?? null, rd.altUl ?? null, rd.tbilUmol ?? null,
          rd.bodyWeightKg ?? null, rd.ddiCheckNote ?? null, rd.doseRuleNote ?? null,
          rd.org ?? null, rd.note ?? null, rd.private ? 1 : 0,
        )
      }
      for (const cp of p.crtPtsLogs || []) {
        insCrtPts.run(
          p.id, cp.loggedOn, cp.villaltaScore ?? null, cp.sixMwdM ?? null,
          cp.catheterKeepNote ?? null, cp.ivcfRetrievalNote ?? null,
          cp.compressionRehabNote ?? null, cp.note ?? null, cp.private ? 1 : 0,
        )
      }
      for (const m of p.meds || []) {
        insMed.run(p.id, m.name, m.schedule ?? null, m.since ?? null, m.note ?? null, m.private ? 1 : 0)
      }
      for (const v of p.visitPrep || []) {
        insVisit.run(
          p.id, v.kind || 'question', v.content, v.sourceRef ?? null,
          v.selectedForExport === false ? 0 : 1, v.addedOn ?? seed.TODAY, v.answeredOn ?? null, v.private ? 1 : 0,
        )
      }
      for (const f of p.feelings || []) {
        insFeel.run(p.id, f.kind || 'feel', f.notedOn, f.topic ?? null, f.body, f.author ?? '患者', f.private === false ? 0 : 1)
      }
      for (const r of p.reports || []) {
        insReport.run(p.id, r.reportKey ?? null, r.title, r.kind ?? null, r.reportedOn ?? null, r.sourceState ?? '原件已登记', r.keyFinding ?? null, r.private ? 1 : 0, seed.TODAY)
      }
      for (const d of p.docs || []) {
        insDoc.run(p.id, d.name, d.docType ?? null, d.docDate ?? null, d.state ?? '已登记', d.filePath ?? null, d.private ? 1 : 0, seed.TODAY)
      }
      for (const h of p.hospitals || []) {
        insHosp.run(p.id, h.name, h.dept ?? null, h.contact ?? null, 1, seed.TODAY)
      }
      for (const tr of p.savedTrials || []) {
        insTrial.run(
          p.id, tr.nctId, tr.recordId || `CTGOV:${tr.nctId}`, seed.TODAY,
          tr.tierLabel || '字段都对得上', tr.matchedCount ?? 3, tr.checkedCount ?? 3, tr.unknownCount ?? 1,
          JSON.stringify(tr.evidence || []), tr.statusNote || '登记状态，未核实', seed.TODAY,
        )
      }
      if (Array.isArray(p.emergencyHospitals) && p.emergencyHospitals.length) {
        insFact.run(p.id, 'emergency_hospitals_v2', JSON.stringify(p.emergencyHospitals), seed.TODAY)
      }
      if (p.scoreInputs && typeof p.scoreInputs === 'object') {
        insFact.run(p.id, 'unified_score_inputs_v2', JSON.stringify(p.scoreInputs), seed.TODAY)
      }
    }

    db.exec('COMMIT')
    return { skipped: false, profiles: (seed.profiles || []).length }
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export function readMetricDefs(db) {
  return db.prepare('SELECT * FROM metric_defs ORDER BY ord, rowid').all().map((r) => ({
    key: r.key,
    title: r.title,
    category: r.category,
    unit: r.unit,
    decimals: r.decimals,
    chartMode: r.chart_mode,
    discrete: r.chart_mode === 'dots' || r.chart_mode === 'discrete_node',
    changeMode: r.change_mode,
    color: r.color,
    ctcaeTerm: r.ctcae_term,
    note: r.note,
  }))
}

export function readMetricGroups(db) {
  const rows = db.prepare('SELECT DISTINCT category, title, ord FROM metric_group_titles ORDER BY ord, rowid').all()
  if (!rows.length) return DEFAULT_METRIC_GROUPS
  const seen = new Set()
  const out = []
  for (const r of rows) {
    if (seen.has(r.category)) continue
    seen.add(r.category)
    out.push({ key: r.category, title: r.title })
  }
  return out
}

export function readSubject(db, profileKey) {
  const s = db.prepare('SELECT * FROM subjects WHERE profile_key = ?').get(profileKey)
  if (!s) return null
  const parseJson = (str, fallback) => { try { return str ? JSON.parse(str) : fallback } catch { return fallback } }
  const diagRow = db.prepare('SELECT * FROM vte_diagnosis WHERE profile_key = ? ORDER BY rowid DESC LIMIT 1').get(profileKey)
  const subtypeFact = db.prepare("SELECT fact_value FROM profile_facts WHERE profile_key = ? AND fact_key = 'vte_subtype_label' ORDER BY ver DESC LIMIT 1").get(profileKey)
  const vteRecord = diagRow ? {
    specimenDate: diagRow.specimen_date,
    thrombusSiteText: diagRow.thrombus_site_text,
    vteSubtypeText: diagRow.vte_subtype_text,
    primaryCancerText: diagRow.primary_cancer_text,
    khoranaVerbatimText: diagRow.khorana_verbatim_text,
    spesiVerbatimText: diagRow.spesi_verbatim_text,
    rvStrainImagingText: diagRow.rv_strain_imaging_text,
    catheterPortText: diagRow.catheter_port_text,
    diagnosisOrg: diagRow.diagnosis_org,
    reportRef: diagRow.report_ref,
    subtypeLabel: subtypeFact?.fact_value || diagRow.vte_subtype_text || '',
  } : null

  const vesselAssessments = db.prepare('SELECT * FROM vessel_assessments WHERE profile_key = ? ORDER BY assessed_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    assessedOn: r.assessed_on,
    timepointLabel: r.timepoint_label,
    thrombusOcclusionPct: r.thrombus_occlusion_pct,
    recanalizationGrade: r.recanalization_grade,
    dDimerVal: r.d_dimer_val,
    limbCircDiffCm: r.limb_circ_diff_cm,
    edemaGrade: r.edema_grade,
    ctpaRvNote: r.ctpa_rv_note,
    reportNoteVerbatim: r.report_note_verbatim,
    labOrg: r.lab_org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const treatments = db.prepare('SELECT * FROM treatment_courses WHERE profile_key = ? ORDER BY start_date, rowid').all(profileKey).map((r) => ({
    id: r.id,
    courseKind: r.course_kind,
    title: r.title,
    regimenText: r.regimen_text,
    startDate: r.start_date,
    endDate: r.end_date,
    doseAdjustCnt: r.dose_adjust_cnt,
    cycleCount: r.cycle_count,
    cumulativeNote: r.cumulative_note,
    statusText: r.status_text,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const labs = db.prepare('SELECT * FROM lab_results WHERE profile_key = ? ORDER BY measured_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    metricKey: r.metric_key,
    date: r.measured_on,
    carePhase: r.care_phase,
    value: r.value,
    valueText: r.value_text,
    unit: r.unit,
    refLow: r.ref_low,
    refHigh: r.ref_high,
    method: r.method,
    org: r.org,
    reportId: r.report_id,
    private: Boolean(r.is_private),
    note: r.note,
  }))

  const bleedingPltLogs = db.prepare('SELECT * FROM bleeding_plt_logs WHERE profile_key = ? ORDER BY logged_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    loggedOn: r.logged_on,
    pltVal: r.plt_val,
    hbVal: r.hb_val,
    bleedingGrade: r.bleeding_grade,
    antiXaVal: r.anti_xa_val,
    stepdownActionNote: r.stepdown_action_note,
    tpoSupportNote: r.tpo_support_note,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const peCardiopulmLogs = db.prepare('SELECT * FROM pe_cardiopulm_logs WHERE profile_key = ? ORDER BY logged_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    loggedOn: r.logged_on,
    spo2Pct: r.spo2_pct,
    restingHr: r.resting_hr,
    ntProbnpVal: r.nt_probnp_val,
    ctniVal: r.ctni_val,
    spesiNote: r.spesi_note,
    oxygenEchoNote: r.oxygen_echo_note,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const renalDdiLogs = db.prepare('SELECT * FROM renal_ddi_logs WHERE profile_key = ? ORDER BY assessed_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    assessedOn: r.assessed_on,
    regimenCycleText: r.regimen_cycle_text,
    scrUmol: r.scr_umol,
    crclCgMlmin: r.crcl_cg_mlmin,
    altUl: r.alt_ul,
    tbilUmol: r.tbil_umol,
    bodyWeightKg: r.body_weight_kg,
    ddiCheckNote: r.ddi_check_note,
    doseRuleNote: r.dose_rule_note,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const crtPtsLogs = db.prepare('SELECT * FROM crt_pts_logs WHERE profile_key = ? ORDER BY logged_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    loggedOn: r.logged_on,
    villaltaScore: r.villalta_score,
    sixMwdM: r.six_mwd_m,
    catheterKeepNote: r.catheter_keep_note,
    ivcfRetrievalNote: r.ivcf_retrieval_note,
    compressionRehabNote: r.compression_rehab_note,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const meds = db.prepare('SELECT * FROM meds WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    id: r.id,
    name: r.name,
    schedule: r.schedule_text,
    since: r.since_on,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const visitPrep = db.prepare('SELECT * FROM visit_prep_items WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    id: r.id,
    kind: r.item_kind,
    content: r.content,
    sourceRef: r.source_ref,
    selectedForExport: Boolean(r.selected_for_export),
    addedOn: r.added_on,
    answeredOn: r.answered_on,
    private: Boolean(r.is_private),
  }))

  const feelings = db.prepare('SELECT * FROM feelings_logs WHERE profile_key = ? ORDER BY noted_on DESC, rowid DESC').all(profileKey).map((r) => ({
    id: r.id,
    kind: r.kind,
    notedOn: r.noted_on,
    topic: r.topic,
    body: r.body,
    author: r.author,
    private: Boolean(r.is_private),
  }))

  const reports = db.prepare('SELECT * FROM reports WHERE profile_key = ? ORDER BY reported_on DESC, rowid DESC').all(profileKey).map((r) => ({
    id: r.id,
    reportKey: r.report_key,
    title: r.title,
    kind: r.kind,
    reportedOn: r.reported_on,
    sourceState: r.source_state,
    keyFinding: r.key_finding,
    private: Boolean(r.is_private),
  }))

  const docs = db.prepare('SELECT * FROM documents WHERE profile_key = ? ORDER BY doc_date DESC, rowid DESC').all(profileKey).map((r) => ({
    id: r.id,
    name: r.name,
    docType: r.doc_type,
    docDate: r.doc_date,
    state: r.state,
    filePath: r.file_path,
    private: Boolean(r.is_private),
  }))

  const hospitals = db.prepare('SELECT * FROM hospitals WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    id: r.id,
    name: r.name,
    dept: r.dept,
    contact: r.contact,
  }))

  const emergHospFact = db.prepare("SELECT fact_value FROM profile_facts WHERE profile_key = ? AND fact_key = 'emergency_hospitals_v2' ORDER BY ver DESC, rowid DESC LIMIT 1").get(profileKey)
  const scoreInputsFact = db.prepare("SELECT fact_value FROM profile_facts WHERE profile_key = ? AND fact_key = 'unified_score_inputs_v2' ORDER BY ver DESC, rowid DESC LIMIT 1").get(profileKey)

  const savedTrials = db.prepare('SELECT * FROM trials_matches WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    nctId: r.nct_id,
    recordId: r.record_id,
    snapshotDate: r.snapshot_date,
    tierLabel: r.tier_label,
    matchedCount: r.matched_count,
    checkedCount: r.checked_count,
    unknownCount: r.unknown_count,
    evidence: parseJson(r.evidence_json, []),
    statusNote: r.status_note,
    userTrackState: r.user_track_state,
    savedOn: r.saved_on,
  }))

  const profile = {
    id: s.profile_key,
    name: s.name,
    ageYears: s.age_years,
    tag: s.meta || '',
    headline: s.headline || '',
    anchorDate: s.anchor_date,
    anchorLabel: s.anchor_label || '',
    actionPlan: s.action_plan,
    dashKeys: parseJson(s.dash_keys, ['D_DIMER', 'PLT', 'RECANALIZATION_GRADE', 'BLEEDING_GRADE']),
    isDemo: Boolean(s.is_demo),
    vteRecord,
    vesselAssessments,
    treatments,
    labs,
    bleedingPltLogs,
    peCardiopulmLogs,
    renalDdiLogs,
    crtPtsLogs,
    meds,
    visitPrep,
    feelings,
    reports,
    docs,
    hospitals,
    emergencyHospitals: parseJson(emergHospFact?.fact_value, []),
    scoreInputs: parseJson(scoreInputsFact?.fact_value, null),
    savedTrials,
  }
  profile.privateCount = countPrivateRecords(profile)
  return profile
}

export function readBootstrap(db) {
  const keys = db.prepare('SELECT profile_key FROM subjects ORDER BY is_demo DESC, rowid ASC').all().map((r) => r.profile_key)
  const profiles = keys.map((k) => readSubject(db, k)).filter(Boolean)
  const seed = (() => { try { return loadDemoSeed() } catch { return { TODAY: '2026-11-27' } } })()
  return {
    TODAY: seed.TODAY || '2026-11-27',
    METRIC_DEFS: readMetricDefs(db),
    METRIC_GROUPS: readMetricGroups(db),
    profiles,
  }
}

export function bootstrapForExit(db, exit = 'export') {
  const raw = readBootstrap(db)
  if (exit === 'raw') return raw
  return stripPrivateFromBootstrap(raw)
}

export function readDerivedStatus(db, profileKey, today = '2026-11-27') {
  const p = readSubject(db, profileKey)
  if (!p) return null
  const publicLabs = filterPublicRecords(p.labs)
  const latestByKey = {}
  for (const l of publicLabs) latestByKey[l.metricKey] = l
  const anchorDays = p.anchorDate ? Math.round((Date.parse(today + 'T00:00:00') - Date.parse(p.anchorDate + 'T00:00:00')) / 86400000) : null
  return {
    profileKey: p.id,
    name: p.name,
    anchorDate: p.anchorDate,
    anchorDays,
    privateCount: countPrivateRecords(p),
    latest: latestByKey,
  }
}

export function listSubjects(db) {
  return db.prepare('SELECT profile_key, name, age_years, meta, is_demo, created_on FROM subjects ORDER BY is_demo DESC, rowid ASC').all()
}

export function createSubject(db, input = {}) {
  const name = String(input.name || '').trim()
  if (!name) throw new Error('患者姓名/称呼不能为空')
  const key = String(input.profileKey || ('vte-' + Date.now().toString(36))).replace(/[^a-zA-Z0-9_-]/g, '')
  const today = new Date().toISOString().slice(0, 10)
  const ageYears = input.ageYears != null && input.ageYears !== '' ? Number(input.ageYears) : null
  const meta = String(input.meta || input.tag || '新建肿瘤相关 VTE 随访档案').trim()
  const headline = String(input.headline || `${name} 的本机抗凝随访档案，可在各模块陆续登记 DVT/PE/CRT 诊断原话、血小板与出血防线、CrCl 肾功适配与复诊清单。`).trim()
  const anchorDate = input.anchorDate ? String(input.anchorDate).trim() : today
  const anchorLabel = String(input.anchorLabel || '首次建档随访起点').trim()

  db.prepare(`INSERT INTO subjects
    (profile_key, name, age_years, meta, headline, anchor_date, anchor_label, action_plan, dash_keys, created_on, is_demo)
    VALUES (?,?,?,?,?,?,?,NULL,?,?,0)`)
    .run(key, name, Number.isFinite(ageYears) ? ageYears : null, meta, headline, anchorDate, anchorLabel, JSON.stringify(['D_DIMER', 'PLT', 'RECANALIZATION_GRADE', 'BLEEDING_GRADE']), today)

  const insGroupTitle = db.prepare('INSERT OR REPLACE INTO metric_group_titles (profile_key, category, title, ord) VALUES (?,?,?,?)')
  DEFAULT_METRIC_GROUPS.forEach((g, idx) => insGroupTitle.run(key, g.key, g.title, idx))

  if (input.vteSubtypeText || input.thrombusSiteText || input.primaryCancerText) {
    db.prepare(`INSERT INTO vte_diagnosis
      (profile_key, specimen_date, thrombus_site_text, vte_subtype_text, primary_cancer_text, khorana_verbatim_text, created_on)
      VALUES (?,?,?,?,?,?,?)`)
      .run(key, anchorDate, String(input.thrombusSiteText || '待补充'), String(input.vteSubtypeText || '待补充 VTE 分型原话'), input.primaryCancerText ?? null, input.khoranaVerbatimText ?? null, today)
  }
  return { ok: true, profileKey: key, profile: readSubject(db, key) }
}

export function deleteSubject(db, profileKey) {
  const key = String(profileKey || '').trim()
  if (!key) throw new Error('缺少 profileKey')
  const row = db.prepare('SELECT is_demo FROM subjects WHERE profile_key = ?').get(key)
  if (!row) throw new Error('档案不存在：' + key)
  db.exec('BEGIN')
  try {
    for (const t of CHILD_TABLES) db.prepare(`DELETE FROM ${t} WHERE profile_key = ?`).run(key)
    const batches = db.prepare('SELECT id FROM import_batches WHERE profile_key = ?').all(key).map((b) => b.id)
    for (const bid of batches) {
      db.prepare('DELETE FROM import_conflicts WHERE batch_id = ?').run(bid)
      db.prepare('DELETE FROM import_candidates WHERE batch_id = ?').run(bid)
    }
    db.prepare('DELETE FROM import_batches WHERE profile_key = ?').run(key)
    db.prepare('DELETE FROM subjects WHERE profile_key = ?').run(key)
    db.exec('COMMIT')
    return { ok: true, deleted: key }
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export function saveHospital(db, input = {}) {
  const key = String(input.profileKey || '').trim()
  const name = String(input.name || '').trim()
  if (!key || !name) throw new Error('缺少 profileKey 或医院名称')
  const today = new Date().toISOString().slice(0, 10)
  const info = db.prepare('INSERT INTO hospitals (profile_key, name, dept, contact, ver, created_on) VALUES (?,?,?,?,1,?)')
    .run(key, name, input.dept ? String(input.dept).trim() : null, input.contact ? String(input.contact).trim() : null, today)
  return { ok: true, id: Number(info.lastInsertRowid) }
}

export function addRecord(db, input = {}) {
  const kind = String(input.kind || '').trim()
  const key = String(input.profileKey || '').trim()
  const p = input.payload || {}
  if (!key) throw new Error('缺少 profileKey')
  if (!db.prepare('SELECT 1 FROM subjects WHERE profile_key = ?').get(key)) throw new Error('档案不存在：' + key)
  const today = new Date().toISOString().slice(0, 10)

  if (kind === 'lab') {
    const metricKey = String(p.metricKey || '').trim()
    if (!metricKey) throw new Error('缺少指标代码 metricKey')
    const val = p.value !== undefined && p.value !== null && p.value !== '' ? Number(p.value) : null
    const info = db.prepare(`INSERT INTO lab_results
      (profile_key, metric_key, measured_on, care_phase, value, value_text, unit, ref_low, ref_high, method, org, report_id, is_private, note, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, metricKey, p.date || today, p.carePhase || '随访期',
        Number.isFinite(val) ? val : null, p.valueText ?? null, p.unit ?? null,
        p.refLow != null ? Number(p.refLow) : null, p.refHigh != null ? Number(p.refHigh) : null,
        p.method || '手工登记', p.org || '患者自录', p.reportId ?? null, p.private ? 1 : 0, p.note ?? null,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'treatment') {
    const title = String(p.title || '').trim()
    if (!title) throw new Error('抗凝/治疗名称不能为空')
    const info = db.prepare(`INSERT INTO treatment_courses
      (profile_key, course_kind, title, regimen_text, start_date, end_date, dose_adjust_cnt, cycle_count, cumulative_note, status_text, org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,1,?)`)
      .run(
        key, p.courseKind || 'other', title, p.regimenText ?? null, p.startDate || today,
        p.endDate || null, p.doseAdjustCnt ? Number(p.doseAdjustCnt) : null, p.cycleCount ? Number(p.cycleCount) : null,
        p.cumulativeNote ?? null, p.statusText || '进行中', p.org ?? null, p.note ?? null, p.private ? 1 : 0, today,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'bleeding_plt') {
    const info = db.prepare(`INSERT INTO bleeding_plt_logs
      (profile_key, logged_on, plt_val, hb_val, bleeding_grade, anti_xa_val, stepdown_action_note, tpo_support_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, p.loggedOn || today,
        p.pltVal != null && p.pltVal !== '' ? Number(p.pltVal) : null,
        p.hbVal != null && p.hbVal !== '' ? Number(p.hbVal) : null,
        p.bleedingGrade != null && p.bleedingGrade !== '' ? Number(p.bleedingGrade) : null,
        p.antiXaVal != null && p.antiXaVal !== '' ? Number(p.antiXaVal) : null,
        p.stepdownActionNote ?? null, p.tpoSupportNote ?? null, p.org ?? null, p.note ?? null, p.private ? 1 : 0,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'pe_cardiopulm') {
    const info = db.prepare(`INSERT INTO pe_cardiopulm_logs
      (profile_key, logged_on, spo2_pct, resting_hr, nt_probnp_val, ctni_val, spesi_note, oxygen_echo_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, p.loggedOn || today,
        p.spo2Pct != null && p.spo2Pct !== '' ? Number(p.spo2Pct) : null,
        p.restingHr != null && p.restingHr !== '' ? Number(p.restingHr) : null,
        p.ntProbnpVal != null && p.ntProbnpVal !== '' ? Number(p.ntProbnpVal) : null,
        p.ctniVal != null && p.ctniVal !== '' ? Number(p.ctniVal) : null,
        p.spesiNote ?? null, p.oxygenEchoNote ?? null, p.org ?? null, p.note ?? null, p.private ? 1 : 0,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'renal_ddi') {
    const info = db.prepare(`INSERT INTO renal_ddi_logs
      (profile_key, assessed_on, regimen_cycle_text, scr_umol, crcl_cg_mlmin, alt_ul, tbil_umol, body_weight_kg, ddi_check_note, dose_rule_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, p.assessedOn || today, p.regimenCycleText ?? null,
        p.scrUmol != null && p.scrUmol !== '' ? Number(p.scrUmol) : null,
        p.crclCgMlmin != null && p.crclCgMlmin !== '' ? Number(p.crclCgMlmin) : null,
        p.altUl != null && p.altUl !== '' ? Number(p.altUl) : null,
        p.tbilUmol != null && p.tbilUmol !== '' ? Number(p.tbilUmol) : null,
        p.bodyWeightKg != null && p.bodyWeightKg !== '' ? Number(p.bodyWeightKg) : null,
        p.ddiCheckNote ?? null, p.doseRuleNote ?? null, p.org ?? null, p.note ?? null, p.private ? 1 : 0,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'crt_pts') {
    const info = db.prepare(`INSERT INTO crt_pts_logs
      (profile_key, logged_on, villalta_score, six_mwd_m, catheter_keep_note, ivcf_retrieval_note, compression_rehab_note, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, p.loggedOn || today,
        p.villaltaScore != null && p.villaltaScore !== '' ? Number(p.villaltaScore) : null,
        p.sixMwdM != null && p.sixMwdM !== '' ? Number(p.sixMwdM) : null,
        p.catheterKeepNote ?? null, p.ivcfRetrievalNote ?? null, p.compressionRehabNote ?? null, p.note ?? null, p.private ? 1 : 0,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'visit_prep') {
    const content = String(p.content || '').trim()
    if (!content) throw new Error('复诊问题内容不能为空')
    const info = db.prepare(`INSERT INTO visit_prep_items
      (profile_key, item_kind, content, source_ref, selected_for_export, added_on, answered_on, is_private, ver)
      VALUES (?,?,?,?,1,?,NULL,?,1)`)
      .run(key, p.itemKind || 'question', content, p.sourceRef ?? null, p.addedOn || today, p.private ? 1 : 0)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'feeling') {
    const body = String(p.body || '').trim()
    if (!body) throw new Error('感受内容不能为空')
    const info = db.prepare(`INSERT INTO feelings_logs
      (profile_key, kind, noted_on, topic, body, author, is_private, ver)
      VALUES (?,?,?,?,?,?,?,1)`)
      .run(key, p.kind || 'feel', p.notedOn || today, p.topic ?? null, body, p.author || '患者', p.private === false ? 0 : 1)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'med') {
    const name = String(p.name || '').trim()
    if (!name) throw new Error('药物名称不能为空')
    const info = db.prepare('INSERT INTO meds (profile_key, name, schedule_text, since_on, note, is_private, ver) VALUES (?,?,?,?,?,?,1)')
      .run(key, name, p.schedule ?? null, p.since || today, p.note ?? null, p.private ? 1 : 0)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'doc') {
    const name = String(p.name || '').trim()
    if (!name) throw new Error('资料名称不能为空')
    const info = db.prepare('INSERT INTO documents (profile_key, name, doc_type, doc_date, state, file_path, is_private, created_on) VALUES (?,?,?,?,?,?,?,?)')
      .run(key, name, p.docType || '病历/检查原件', p.docDate || today, p.state || '已登记', p.filePath ?? null, p.private ? 1 : 0, today)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'emergency_hospitals') {
    const list = Array.isArray(p.hospitals) ? p.hospitals : (Array.isArray(p) ? p : [])
    const info = db.prepare(`INSERT OR REPLACE INTO profile_facts
      (profile_key, fact_key, fact_value, fact_date, is_private, ver)
      VALUES (?,?,?,?,0,1)`)
      .run(key, 'emergency_hospitals_v2', JSON.stringify(list), p.date || today)
    return { ok: true, kind, id: Number(info.lastInsertRowid), count: list.length }
  }

  if (kind === 'unified_score') {
    const inputs = p.inputs && typeof p.inputs === 'object' ? p.inputs : p
    const info = db.prepare(`INSERT OR REPLACE INTO profile_facts
      (profile_key, fact_key, fact_value, fact_date, is_private, ver)
      VALUES (?,?,?,?,0,1)`)
      .run(key, 'unified_score_inputs_v2', JSON.stringify(inputs), inputs.date || today)
    const labsToSave = Array.isArray(p.labsToSave) ? p.labsToSave : []
    const insLab = db.prepare(`INSERT INTO lab_results
      (profile_key, metric_key, measured_on, care_phase, value, value_text, unit, ref_low, ref_high, method, org, report_id, is_private, note, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
    const hasMetric = db.prepare('SELECT unit FROM metric_defs WHERE key = ?')
    let savedLabs = 0
    for (const l of labsToSave) {
      if (!l || !l.metricKey) continue
      const numVal = l.value !== undefined && l.value !== null && l.value !== '' ? Number(l.value) : null
      if (numVal == null || !Number.isFinite(numVal)) continue
      const defRow = hasMetric.get(l.metricKey)
      if (!defRow) continue
      insLab.run(
        key, l.metricKey, l.date || inputs.date || today, l.carePhase || '评分试算联动',
        numVal, null, l.unit ?? defRow.unit ?? null,
        null, null, l.method || '统一评分录入', l.org || '患者自录', null, 0, l.note ?? null,
      )
      savedLabs += 1
    }
    return { ok: true, kind, id: Number(info.lastInsertRowid), savedLabs }
  }

  throw new Error('不支持的记录类型：' + kind)
}
