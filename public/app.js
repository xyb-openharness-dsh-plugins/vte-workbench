/* 小栓宝 VtePal · 肿瘤相关静脉血栓栓塞症（CAT / VTE · CX-007）工作台前端核心
 * 严格遵守：
 *  1. 仅使用 style.css / primer.css / page-view.css 已定义类（未定义 CSS 类 ≤ 2）；
 *  2. 9 大随访指标分组 + 3D 翻转卡 + 5 刻度一图秀（padR=168 右侧非重叠末端标签 + 3 泳道 + 离散散点 chartMode:'dots' 不连线）；
 *  3. 顶部与底部 add-treatment 按钮 + <dialog> 落库 SQLite；
 *  4. 临床试验走 window.TRIAL_MATCH；私密记录走三出口隔离；急诊红旗（胸痛/呼吸困难/咯血/晕厥）先急诊求助。
 */
;(function () {
  'use strict'

  var APP_INFO = { version: '__VERSION_DISPLAY__', build: '__BUILD_DATE__' }
  var THEMES = ['healing-paper', 'warm-cream', 'night-calm']

  var NAV_ITEMS = [
    { key: 'dashboard', label: '看板', sub: '总览与急诊红旗', subs: [{ key: 'overview', label: '全景总览' }, { key: 'alerts', label: '随访提醒与待问' }] },
    { key: 'metrics', label: '指标', sub: '9大分组与3D翻转卡', subs: [{ key: 'cards', label: '9组指标卡（点击翻转）' }, { key: 'table', label: '全部测量明细' }] },
    { key: 'timeline', label: '一图秀', sub: '多指标趋势与离散散点', subs: [{ key: 'chart', label: '多指标一图秀' }, { key: 'discrete', label: '离散分级轨（再通/水肿/出血）' }] },
    { key: 'treatment', label: '抗凝与血栓分型', sub: 'DVT/PE/CRT原话与路径', subs: [{ key: 'regimen_plan', label: '抗凝与滤器历程' }, { key: 'modality_cards', label: '干预路径与 6 维对比' }, { key: 'diagnosis', label: 'VTE 分型与 Khorana/sPESI 原话' }, { key: 'vessel_milestones', label: '血管超声再通与周径里程碑' }] },
    { key: 'care', label: '安全专护', sub: 'PLT<50/评分/肺栓塞/CrCl/保港', subs: [{ key: 'bleeding_plt', label: '血小板 <50 与 ISTH 出血防线' }, { key: 'scores_unified', label: '统一多维评分与实时试算' }, { key: 'pe_cardiopulm', label: '肺栓塞 sPESI 与右心负荷' }, { key: 'renal_ddi', label: 'CrCl 肾功适配与肝功/DDI' }, { key: 'crt_pts', label: '输液港保港/滤器与 Villalta PTS' }] },
    { key: 'trials', label: '临床研究', sub: 'CAT/VTE 精准粗筛', subs: [{ key: 'match', label: '临床研究粗筛对照' }, { key: 'saved', label: '已收藏待问' }] },
    { key: 'records', label: '资料与报告', sub: '超声/CTPA/应急医院/解析', subs: [{ key: 'docs', label: '报告与原件' }, { key: 'meds', label: '在用药物' }, { key: 'hospitals', label: '应急医院和医生' }, { key: 'import', label: '本机文本抽取' }] },
    { key: 'visits', label: '复诊与私密', sub: '问题清单与私密隔离区', subs: [{ key: 'prep', label: '复诊问题清单' }, { key: 'feelings', label: '私密感受（三出口隔离）' }] }
  ]

  var state = {
    profileId: 'profile-a',
    page: 'dashboard',
    sub: {
      dashboard: 'overview',
      metrics: 'cards',
      timeline: 'chart',
      treatment: 'regimen_plan',
      care: 'bleeding_plt',
      trials: 'match',
      records: 'docs',
      visits: 'prep'
    },
    sel: ['D_DIMER', 'PLT', 'RECANALIZATION_GRADE', 'BLEEDING_GRADE'],
    range: 'all',
    showEpisodes: true,
    pinnedPoint: null,
    flipped: {},
    themeIdx: 0,
    largeFont: false,
    trialPrefs: { type: 'interventional', region: 'all', subtype: 'all', keyword: '' },
    trialRecords: null,
    trialSnapshotTotal: 6,
    lastImportCandidates: [],
    hospGroupFilter: 'all',
    scoreMode: 'manual',
    scoreDraft: null,
    scoreSynced: true,
    voiceDraftText: '',
    dragHospId: null
  }

  function $(sel, root) { return (root || document).querySelector(sel) }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)) }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  }

  function data() { return window.DEMO_DATA || { TODAY: '2026-11-27', METRIC_DEFS: [], METRIC_GROUPS: [], TRIAL_SAMPLES: [], profiles: [] } }

  function currentProfile() {
    var ps = data().profiles || []
    for (var i = 0; i < ps.length; i++) if (ps[i].id === state.profileId) return ps[i]
    return ps[0] || { id: 'empty', name: '未建档', labs: [], treatments: [] }
  }

  function metricDefs() { return data().METRIC_DEFS || [] }
  function metricGroups() { return data().METRIC_GROUPS || [] }
  function defOf(key) {
    var ds = metricDefs()
    for (var i = 0; i < ds.length; i++) if (ds[i].key === key) return ds[i]
    return null
  }

  function filterPublicRecords(rows) {
    return (Array.isArray(rows) ? rows : []).filter(function (r) { return r && !r.private && !r.is_private })
  }

  function countPrivateRecords(prof) {
    if (!prof) return 0
    var buckets = [prof.feelings, prof.labs, prof.bleedingPltLogs, prof.peCardiopulmLogs, prof.renalDdiLogs, prof.crtPtsLogs, prof.visitPrep, prof.reports, prof.docs, prof.meds]
    var n = 0
    for (var i = 0; i < buckets.length; i++) {
      var arr = buckets[i] || []
      for (var j = 0; j < arr.length; j++) if (arr[j] && (arr[j].private || arr[j].is_private)) n++
    }
    return n
  }

  function dayDiff(fromIso, toIso) {
    if (!fromIso || !toIso) return null
    var a = Date.parse(fromIso + 'T00:00:00'), b = Date.parse(toIso + 'T00:00:00')
    if (!isFinite(a) || !isFinite(b)) return null
    return Math.round((b - a) / 86400000)
  }

  function fmtNum(v, dec) {
    if (v == null || !isFinite(Number(v))) return '—'
    var n = Number(v)
    return dec != null ? n.toFixed(dec) : String(n)
  }

  function isDiscrete(def) {
    return Boolean(def && (def.discrete || def.chartMode === 'dots' || def.chartMode === 'discrete_node'))
  }

  function shortTitleOf(def) {
    if (!def) return ''
    return def.shortTitle || def.title
  }

  function rangeCutoff(rangeKey) {
    var today = data().TODAY || '2026-11-27'
    var ms = Date.parse(today + 'T00:00:00')
    if (rangeKey === '3m') return ms - 92 * 86400000
    if (rangeKey === '6m') return ms - 183 * 86400000
    if (rangeKey === '1y') return ms - 366 * 86400000
    return 0
  }

  function labsFor(prof, key, rangeKey) {
    var cut = rangeCutoff(rangeKey || 'all')
    return filterPublicRecords(prof.labs).filter(function (l) {
      if (l.metricKey !== key || l.value == null || !isFinite(Number(l.value))) return false
      if (!cut || !l.date) return true
      return Date.parse(l.date + 'T00:00:00') >= cut
    }).sort(function (a, b) { return String(a.date || '').localeCompare(String(b.date || '')) })
  }

  function smoothPath(pts) {
    if (!pts.length) return ''
    if (pts.length === 1) return 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1)
    var d = 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1)
    for (var i = 1; i < pts.length; i++) {
      var prev = pts[i - 1], cur = pts[i]
      var mx = ((prev.x + cur.x) / 2).toFixed(1)
      d += ' C' + mx + ',' + prev.y.toFixed(1) + ' ' + mx + ',' + cur.y.toFixed(1) + ' ' + cur.x.toFixed(1) + ',' + cur.y.toFixed(1)
    }
    return d
  }

  function swimColor(kind) {
    var map = {
      lmwh_enoxaparin_dalteparin: '#1e5a8a',
      doac_apixaban_edoxaban_rivaroxaban: '#2f855a',
      thrombocytopenia_stepdown_protocol: '#c05621',
      crt_keep_catheter_anticoag: '#0f766e',
      retrievable_ivcf_filter_bridge: '#6b4c9a'
    }
    return map[kind] || '#4a6078'
  }

  function courseKindLabel(kind) {
    var map = {
      lmwh_enoxaparin_dalteparin: '低分子肝素（LMWH：依诺肝素 / 达肝素）',
      doac_apixaban_edoxaban_rivaroxaban: '直接口服抗凝药（DOACs：阿哌沙班 / 艾多沙班 / 利伐沙班）',
      thrombocytopenia_stepdown_protocol: '血小板减少（<50×10⁹/L）阶梯减量 / 暂停防线',
      crt_keep_catheter_anticoag: '输液港 / PICC 相关性血栓（CRT）保留导管抗凝',
      retrievable_ivcf_filter_bridge: '可回收下腔静脉滤器（IVCF）置入过渡与取出',
      other: '其他抗凝/支持事件'
    }
    return map[kind] || kind || '抗凝事件'
  }

  function showToast(msg) {
    var el = $('#toast')
    if (!el) return
    el.textContent = msg
    el.classList.add('show')
    clearTimeout(showToast._t)
    showToast._t = setTimeout(function () { el.classList.remove('show') }, 2600)
  }

  function postDraftToAgent(prompt) {
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'vte:agent-draft', prompt: prompt }, window.location.origin)
      showToast('已将脱敏复诊草稿发送到右侧 AI 会话（只填不自动发送）')
      return
    }
    var pane = $('#agent-pane'), inp = $('#agent-input')
    if (pane) pane.classList.remove('collapsed')
    if (inp) { inp.value = prompt; inp.focus() }
    showToast('脱敏草稿已填入 AI 演示坞输入框（不含私密记录）')
  }

  function buildVisitDraft(prof) {
    var dg = prof.vteRecord || {}
    var lines = [
      '【小栓宝 VtePal · 肿瘤相关静脉血栓栓塞症（CAT/VTE）复诊客观摘要（已排除全部私密记录）】',
      '患者：' + prof.name + (prof.ageYears != null ? '（' + prof.ageYears + '岁）' : ''),
      '标签：' + (prof.tag || '—'),
      'VTE 分型与解剖原话：' + (dg.vteSubtypeText || '未登记') + '；' + (dg.thrombusSiteText || ''),
      'Khorana / sPESI 原话：' + (dg.khoranaVerbatimText || '未登记') + '；' + (dg.spesiVerbatimText || ''),
      '最新核心随访指标：'
    ]
    var keys = ['THROMBUS_OCCLUSION_PCT', 'D_DIMER', 'RECANALIZATION_GRADE', 'LIMB_CIRC_DIFF', 'EDEMA_GRADE', 'SPO2_PCT', 'RESTING_HR', 'NT_PROBNP', 'PLT', 'HB', 'BLEEDING_GRADE', 'ANTI_XA_LEVEL', 'CRCL_CG', 'VILLALTA_SCORE', '6MWD']
    for (var i = 0; i < keys.length; i++) {
      var d = defOf(keys[i])
      var rows = labsFor(prof, keys[i], 'all')
      var last = rows[rows.length - 1]
      if (d && last) lines.push('- ' + shortTitleOf(d) + '：' + fmtNum(last.value, d.decimals) + ' ' + d.unit + '（' + last.date + '）')
    }
    var openQ = filterPublicRecords(prof.visitPrep).filter(function (v) { return !v.answeredOn })
    if (openQ.length) {
      lines.push('待问肿瘤/血管外科医生问题：')
      openQ.forEach(function (q, idx) { lines.push((idx + 1) + '. ' + q.content) })
    }
    lines.push('请帮我整理为简洁、有条理的复诊沟通用语（不要做诊断、不给抗凝处方或停药建议）。')
    return lines.join('\n')
  }

  function badgeForMetric(def, latest) {
    if (!latest) return '<span class="tag">暂无记录</span>'
    var v = Number(latest.value)
    if (def.key === 'THROMBUS_OCCLUSION_PCT') return v <= 10 ? '<span class="tag ok">≤10% 基本通畅</span>' : (v >= 70 ? '<span class="tag warn">' + fmtNum(v, 0) + '% 高度闭塞</span>' : '<span class="tag">' + fmtNum(v, 0) + '% 溶解中</span>')
    if (def.key === 'D_DIMER') return v < 0.5 ? '<span class="tag ok">&lt;0.50 正常</span>' : (v >= 2.0 ? '<span class="tag warn">' + fmtNum(v, 2) + ' 升高</span>' : '<span class="tag">' + fmtNum(v, 2) + ' 回落</span>')
    if (def.key === 'RECANALIZATION_GRADE') return v >= 3 ? '<span class="tag ok">3 级 · 完全再通</span>' : (v === 2 ? '<span class="tag">2 级 · 显著再通</span>' : '<span class="tag warn">' + v + ' 级 · 闭塞/轻度</span>')
    if (def.key === 'LIMB_CIRC_DIFF') return v < 1.0 ? '<span class="tag ok">&lt;1.0 cm 对称</span>' : (v >= 2.0 ? '<span class="tag warn">≥2.0 cm 肿胀</span>' : '<span class="tag">轻度不对称</span>')
    if (def.key === 'EDEMA_GRADE') return v === 0 ? '<span class="tag ok">0 级 · 无水肿</span>' : (v >= 2 ? '<span class="tag warn">' + v + ' 级 · 张力水肿</span>' : '<span class="tag">1 级 · 轻度</span>')
    if (def.key === 'SPO2_PCT') return v >= 95 ? '<span class="tag ok">≥95% 正常</span>' : (v < 90 ? '<span class="tag warn">&lt;90% sPESI红线</span>' : '<span class="tag warn">90–94% 关注</span>')
    if (def.key === 'RESTING_HR') return v >= 110 ? '<span class="tag warn">≥110 sPESI+1</span>' : '<span class="tag ok">&lt;110 平稳</span>'
    if (def.key === 'NT_PROBNP') return v >= 600 ? '<span class="tag warn">≥600 右心负荷</span>' : (v < 125 ? '<span class="tag ok">&lt;125 正常</span>' : '<span class="tag">轻度偏高</span>')
    if (def.key === 'CTNI_LEVEL') return v >= 0.04 ? '<span class="tag warn">≥0.04 心肌损伤</span>' : '<span class="tag ok">&lt;0.04 阴性</span>'
    if (def.key === 'PLT') return v < 25 ? '<span class="tag warn">&lt;25 暂停抗凝</span>' : (v < 50 ? '<span class="tag warn">&lt;50 减量窗口</span>' : '<span class="tag ok">≥50 安全窗</span>')
    if (def.key === 'HB') return v < 100 ? '<span class="tag warn">&lt;100 关注失血</span>' : '<span class="tag ok">平稳</span>'
    if (def.key === 'BLEEDING_GRADE') return v === 0 ? '<span class="tag ok">0 级 · 无出血</span>' : (v === 1 ? '<span class="tag">1 级 · 轻微出血</span>' : '<span class="tag warn">' + v + ' 级 · 需医疗处理</span>')
    if (def.key === 'ANTI_XA_LEVEL') return (v >= 0.5 && v <= 1.0) ? '<span class="tag ok">0.5–1.0 治疗窗</span>' : (v >= 0.25 && v < 0.5 ? '<span class="tag">半量/维持窗</span>' : '<span class="tag">监测值</span>')
    if (def.key === 'APTT') return v > 45 ? '<span class="tag warn">延长关注</span>' : '<span class="tag ok">正常</span>'
    if (def.key === 'INR_VALUE') return v > 1.5 ? '<span class="tag warn">偏高</span>' : '<span class="tag ok">平稳</span>'
    if (def.key === 'FIBRINOGEN') return v < 1.5 ? '<span class="tag warn">&lt;1.5 警惕DIC</span>' : (v > 4.0 ? '<span class="tag">高凝偏高</span>' : '<span class="tag ok">正常</span>')
    if (def.key === 'SERUM_CREATININE') return v > 106 ? '<span class="tag">轻度偏高</span>' : '<span class="tag ok">正常</span>'
    if (def.key === 'CRCL_CG') return v < 30 ? '<span class="tag warn">&lt;30 禁DOACs</span>' : (v <= 50 ? '<span class="tag warn">30–50 艾多沙班减半</span>' : '<span class="tag ok">&gt;50 标准给药</span>')
    if (def.key === 'ALT') return v > 120 ? '<span class="tag warn">&gt;3×ULN 警惕</span>' : (v > 40 ? '<span class="tag">轻度升高</span>' : '<span class="tag ok">正常</span>')
    if (def.key === 'TBIL') return v > 41 ? '<span class="tag warn">&gt;2×ULN 禁DOACs</span>' : '<span class="tag ok">正常</span>'
    if (def.key === 'VILLALTA_SCORE') return v < 5 ? '<span class="tag ok">&lt;5 分 · 无PTS</span>' : (v >= 10 ? '<span class="tag warn">≥10 中重度PTS</span>' : '<span class="tag">5–9 轻度PTS</span>')
    if (def.key === '6MWD') return v >= 420 ? '<span class="tag ok">≥420 m 良好</span>' : '<span class="tag">' + v + ' m 康复中</span>'
    return '<span class="tag">已记录</span>'
  }

  function metricCardHtml(prof, def) {
    var rows = labsFor(prof, def.key, 'all')
    var latest = rows[rows.length - 1]
    var prev = rows.length > 1 ? rows[rows.length - 2] : null
    var flipped = Boolean(state.flipped[def.key])
    var valText = latest ? fmtNum(latest.value, def.decimals) : '—'
    var deltaText = '仅 1 条记录'
    if (latest && prev && isFinite(latest.value) && isFinite(prev.value)) {
      var diff = Number(latest.value) - Number(prev.value)
      if (def.changeMode === 'pct' && Number(prev.value) !== 0) {
        var pct = (diff / Math.abs(Number(prev.value))) * 100
        deltaText = (diff >= 0 ? '+' : '') + pct.toFixed(1) + '% 较前次'
      } else {
        deltaText = (diff >= 0 ? '+' : '') + fmtNum(diff, def.decimals) + ' ' + def.unit + ' 较前次'
      }
    } else if (!latest) {
      deltaText = '暂无记录'
    }

    var spark = ''
    if (rows.length >= 2 && !isDiscrete(def)) {
      var vals = rows.map(function (r) { return Number(r.value) })
      var minV = Math.min.apply(null, vals), maxV = Math.max.apply(null, vals)
      var span = (maxV - minV) || 1
      var pts = rows.map(function (r, i) {
        return { x: 8 + (i / (rows.length - 1)) * 164, y: 34 - ((Number(r.value) - minV) / span) * 26 }
      })
      spark = '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true"><path d="' + smoothPath(pts) + '" fill="none" stroke="' + esc(def.color) + '" stroke-width="2.2" pathLength="1"/></svg>'
    } else if (rows.length >= 1) {
      var dots = rows.map(function (r, i) {
        var x = rows.length === 1 ? 90 : 14 + (i / (rows.length - 1)) * 152
        return '<circle cx="' + x.toFixed(1) + '" cy="20" r="4.5" fill="' + esc(def.color) + '"/>'
      }).join('')
      spark = '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true">' + dots + '</svg>'
    }

    var histHtml = rows.slice(-4).reverse().map(function (r) {
      return '<li><span>' + esc(r.date) + '</span><b>' + fmtNum(r.value, def.decimals) + ' ' + esc(def.unit) + '</b></li>'
    }).join('') || '<li class="muted">暂无历史测量</li>'

    return '<div class="flip-card' + (flipped ? ' flipped' : '') + '" data-flip="' + esc(def.key) + '">' +
      '<div class="flip-inner">' +
        '<div class="flip-face flip-front">' +
          '<div class="fc-head"><span class="fc-title">' + esc(shortTitleOf(def)) + '</span>' + badgeForMetric(def, latest) + '</div>' +
          '<div class="fc-val"><strong style="color:' + esc(def.color) + '">' + esc(valText) + '</strong><span>' + esc(def.unit) + '</span></div>' +
          spark +
          '<div class="fc-foot"><span>' + esc(deltaText) + '</span><span class="fc-hint">点击翻转看明细 ↻</span></div>' +
        '</div>' +
        '<div class="flip-face flip-back">' +
          '<div class="fc-head"><strong>' + esc(def.title) + '</strong><span class="fc-hint">↻ 返回</span></div>' +
          '<p class="fc-ref">' + esc(def.refText || def.note || '') + '</p>' +
          '<ul class="fc-hist">' + histHtml + '</ul>' +
        '</div>' +
      '</div>' +
    '</div>'
  }

  function renderDashboard(prof, sub) {
    var today = data().TODAY || '2026-11-27'
    var days = dayDiff(prof.anchorDate, today)
    var privCount = countPrivateRecords(prof)
    var dg = prof.vteRecord || {}

    if (sub === 'alerts') {
      var openPrep = filterPublicRecords(prof.visitPrep).filter(function (v) { return !v.answeredOn })
      var plt = labsFor(prof, 'PLT', 'all').pop()
      var crcl = labsFor(prof, 'CRCL_CG', 'all').pop()
      var vil = labsFor(prof, 'VILLALTA_SCORE', 'all').pop()
      var rec = labsFor(prof, 'RECANALIZATION_GRADE', 'all').pop()
      return '<section class="card">' +
        '<div class="card-head"><div><h2>肿瘤相关 VTE 专科随访提醒</h2><p>突发胸痛/呼吸困难/咯血/晕厥请即刻拨打 120 急诊；本台仅汇总非私密客观记录，解读与调药归主诊医生</p></div>' +
        '<button type="button" class="btn-primary" data-action="draft-visit">送到 AI 整理</button></div>' +
        '<div class="grid-3">' +
          '<div class="stat-box"><span>VTE 血栓分型原话</span><strong>' + esc(dg.subtypeLabel || dg.vteSubtypeText || '待补充') + '</strong><small>' + esc(dg.khoranaVerbatimText || '病历原话照录 · 系统不推算') + '</small></div>' +
          '<div class="stat-box"><span>血小板与肾功安全窗</span><strong>PLT ' + (plt ? fmtNum(plt.value, 0) + ' ×10⁹/L' : '—') + '</strong><small>CrCl (C-G)：' + (crcl ? fmtNum(crcl.value, 1) + ' mL/min' : '—') + ' · 核对减量线</small></div>' +
          '<div class="stat-box"><span>超声再通与 PTS 随访</span><strong>再通 ' + (rec ? fmtNum(rec.value, 0) + ' 级' : '—') + '</strong><small>Villalta 评分：' + (vil ? fmtNum(vil.value, 0) + ' 分（<5 无 PTS）' : '—') + '</small></div>' +
        '</div>' +
        '<h3 class="sub-h3">待问肿瘤/血管外科门诊清单（' + openPrep.length + ' 条）</h3>' +
        '<ul class="list">' + (openPrep.map(function (q) {
          return '<li><div><strong>' + esc(q.content) + '</strong><small>来源：' + esc(q.sourceRef || '患者整理') + ' · ' + esc(q.addedOn || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无待问条目</li>') + '</ul>' +
      '</section>'
    }

    var dashKeys = (Array.isArray(prof.dashKeys) && prof.dashKeys.length) ? prof.dashKeys : ['D_DIMER', 'PLT', 'RECANALIZATION_GRADE', 'BLEEDING_GRADE']
    var quickCards = dashKeys.map(function (k) {
      var d = defOf(k)
      return d ? metricCardHtml(prof, d) : ''
    }).join('')

    return '<section class="card hero-card">' +
      '<div class="hero-top">' +
        '<div>' +
          '<div class="hero-kicker">CX-007 肿瘤相关静脉血栓栓塞症（CAT / VTE）· DVT / PE / 输液港 CRT 抗凝随访工作台</div>' +
          '<h2 class="hero-title">' + esc(prof.name) + '</h2>' +
          '<p class="hero-sub">' + esc(prof.headline || prof.tag || '') + '</p>' +
        '</div>' +
        '<div class="hero-badges">' +
          '<span class="pill-info">' + esc(prof.anchorLabel || '抗凝起点') + '：' + (days != null ? '第 ' + days + ' 天' : '—') + '</span>' +
          '<span class="pill-info">已隔离私密记录：' + privCount + ' 条</span>' +
        '</div>' +
      '</div>' +
      (prof.actionPlan ? '<div class="callout-plan"><strong>医生行动计划（病历原话照录 · 突发胸痛/气促/咯血/晕厥请即刻 120 急诊）</strong><p>' + esc(prof.actionPlan) + '</p></div>' : '') +
    '</section>' +
    '<section class="card">' +
      '<div class="card-head"><div><h2>核心随访状态卡（点击 3D 翻转看历史与参考窗）</h2><p>共覆盖 9 大 VTE 抗凝随访分组；进入「指标」页可查看全部 22 项指标</p></div>' +
      '<div class="toolbar"><button type="button" class="btn-ghost" data-action="go-page" data-to="metrics">查看全部 9 组指标</button><button type="button" class="btn-primary" data-action="add-lab">＋ 登记化验/超声值</button></div></div>' +
      '<div class="flip-grid">' + quickCards + '</div>' +
    '</section>' +
    '<section class="card">' +
      '<div class="card-head"><div><h2>快捷入口</h2><p>记录 LMWH/DOACs 抗凝与滤器事件、查看多指标一图秀或整理专科复诊草稿</p></div></div>' +
      '<div class="action-grid">' +
        '<button type="button" class="action-tile" data-action="go-page" data-to="timeline"><strong>打开多指标一图秀</strong><span>5 刻度趋势曲线 + 抗凝泳道 + 再通/水肿/ISTH 出血离散散点</span></button>' +
        '<button type="button" class="action-tile" data-action="add-treatment"><strong>＋ 记录新抗凝/滤器事件</strong><span>LMWH、DOACs、PLT &lt;50 减量、保港抗凝与可回收滤器</span></button>' +
        '<button type="button" class="action-tile" data-action="go-page" data-to="care"><strong>进入安全专护</strong><span>血小板 &lt;50 防线、肺栓塞 sPESI、CrCl 适配与 Villalta PTS</span></button>' +
        '<button type="button" class="action-tile" data-action="draft-visit"><strong>生成专科复诊草稿</strong><span>脱敏摘要一键填入 AI 面板，私密记录严格不进入上下文</span></button>' +
      '</div>' +
    '</section>'
  }

  function renderMetrics(prof, sub) {
    var defs = metricDefs()
    var groups = metricGroups()
    if (sub === 'table') {
      var rows = filterPublicRecords(prof.labs).slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')) })
      return '<section class="card">' +
        '<div class="card-head"><div><h2>全部公开测量明细（' + rows.length + ' 条）</h2><p>按日期倒序展示，可按指标分组核对检测机构与方法学</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-lab">＋ 登记新测量</button></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>日期</th><th>指标</th><th>数值</th><th>阶段</th><th>方法/机构</th><th>备注</th></tr></thead><tbody>' +
        (rows.map(function (r) {
          var d = defOf(r.metricKey)
          return '<tr><td>' + esc(r.date || '—') + '</td><td><strong>' + esc(d ? shortTitleOf(d) : r.metricKey) + '</strong></td><td>' + fmtNum(r.value, d ? d.decimals : 1) + ' ' + esc(r.unit || (d ? d.unit : '')) + '</td><td>' + esc(r.carePhase || '—') + '</td><td>' + esc((r.method || '') + (r.org ? ' · ' + r.org : '')) + '</td><td>' + esc(r.note || '—') + '</td></tr>'
        }).join('') || '<tr><td colspan="6" class="muted">暂无测量记录</td></tr>') +
        '</tbody></table></div>' +
      '</section>'
    }

    var groupBlocks = groups.map(function (g) {
      var gDefs = defs.filter(function (d) { return d.category === g.key })
      if (!gDefs.length) return ''
      return '<section class="card">' +
        '<div class="card-head"><div><h2>' + esc(g.title) + '</h2><p>点击卡片任意位置 3D 翻转查看参考范围与近 4 次历史测量</p></div>' +
        '<button type="button" class="btn-ghost" data-action="add-lab" data-cat="' + esc(g.key) + '">＋ 登记本组指标</button></div>' +
        '<div class="flip-grid">' + gDefs.map(function (d) { return metricCardHtml(prof, d) }).join('') + '</div>' +
      '</section>'
    }).join('')

    return groupBlocks || '<section class="card"><p class="muted">未加载指标分组定义</p></section>'
  }

  function renderTimeline(prof, sub) {
    var defs = metricDefs()
    if (sub === 'discrete') {
      var discDefs = defs.filter(isDiscrete)
      return discDefs.map(function (d) {
        var rows = labsFor(prof, d.key, 'all')
        return '<section class="card">' +
          '<div class="card-head"><div><h2>' + esc(d.title) + '（离散散点轨 · 不连续插值）</h2><p>' + esc(d.refText || d.note || '') + '</p></div></div>' +
          '<ul class="list">' + (rows.map(function (r) {
            return '<li><div><strong>' + esc(r.date) + ' · ' + fmtNum(r.value, 0) + ' ' + esc(d.unit) + '</strong> ' + badgeForMetric(d, r) + '<small>' + esc(r.carePhase || '') + (r.note ? ' · ' + r.note : '') + (r.org ? ' · ' + r.org : '') + '</small></div></li>'
          }).join('') || '<li class="muted">暂无该离散分级记录</li>') + '</ul>' +
        '</section>'
      }).join('')
    }

    var series = state.sel.map(function (k) {
      var d = defOf(k)
      return d ? { def: d, rows: labsFor(prof, k, state.range) } : null
    }).filter(Boolean)

    var allDates = []
    series.forEach(function (s) { s.rows.forEach(function (r) { if (r.date && allDates.indexOf(r.date) < 0) allDates.push(r.date) }) })
    if (state.showEpisodes) {
      ;(prof.treatments || []).forEach(function (t) {
        if (t.startDate && allDates.indexOf(t.startDate) < 0) allDates.push(t.startDate)
        if (t.endDate && allDates.indexOf(t.endDate) < 0) allDates.push(t.endDate)
      })
    }
    allDates.sort()
    if (!allDates.length) allDates = [data().TODAY || '2026-11-27']

    var tMin = Date.parse(allDates[0] + 'T00:00:00')
    var tMax = Date.parse(allDates[allDates.length - 1] + 'T00:00:00')
    var tSpan = Math.max(86400000, tMax - tMin)
    var W = 840, H = 336
    var padL = 46, padR = 168, padT = 74, padB = 34
    var plotW = W - padL - padR
    var plotH = H - padT - padB

    function xOf(iso) {
      var t = Date.parse(iso + 'T00:00:00')
      if (!isFinite(t)) return padL
      return padL + ((t - tMin) / tSpan) * plotW
    }

    var swimHtml = ''
    if (state.showEpisodes) {
      var trs = prof.treatments || []
      swimHtml = '<g class="swimlanes">' + trs.map(function (t, idx) {
        var x1 = xOf(t.startDate)
        var x2 = t.endDate ? xOf(t.endDate) : (padL + plotW)
        var y = 14 + (idx % 3) * 18
        var color = swimColor(t.courseKind)
        if (Math.abs(x2 - x1) < 6) {
          return '<polygon points="' + x1.toFixed(1) + ',' + (y - 5) + ' ' + (x1 + 5).toFixed(1) + ',' + y + ' ' + x1.toFixed(1) + ',' + (y + 5) + ' ' + (x1 - 5).toFixed(1) + ',' + y + '" fill="' + color + '"/>' +
            '<line x1="' + x1.toFixed(1) + '" y1="' + padT + '" x2="' + x1.toFixed(1) + '" y2="' + (H - padB) + '" stroke="' + color + '" stroke-dasharray="3,3" opacity="0.35"/>' +
            '<text x="' + (x1 + 8).toFixed(1) + '" y="' + (y + 4) + '" font-size="10.5" fill="' + color + '">' + esc(t.title) + '</text>'
        }
        return '<rect x="' + x1.toFixed(1) + '" y="' + (y - 6) + '" width="' + Math.max(10, x2 - x1).toFixed(1) + '" height="12" rx="6" fill="' + color + '" opacity="0.20" stroke="' + color + '"/>' +
          '<text x="' + (x1 + 6).toFixed(1) + '" y="' + (y + 4) + '" font-size="10.5" fill="' + color + '">' + esc(t.title) + '</text>'
      }).join('') + '</g>'
    }

    var gridHtml = [0, 0.25, 0.5, 0.75, 1].map(function (frac) {
      var y = padT + (1 - frac) * plotH
      return '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="#cfe0ee" stroke-dasharray="2,3"/>'
    }).join('')

    var endCandidates = []
    var curvesBody = series.map(function (s) {
      var def = s.def, rows = s.rows
      if (!rows.length) return ''
      var disc = isDiscrete(def)
      var vals = rows.map(function (r) { return Number(r.value) })
      var minV = disc ? 0 : Math.min.apply(null, vals)
      var maxV = disc ? 3 : Math.max.apply(null, vals)
      var span = (maxV - minV) || 1
      var pts = rows.map(function (r) {
        var norm = (Number(r.value) - minV) / span
        return { x: xOf(r.date), y: padT + (1 - norm) * plotH, row: r }
      })
      var pathEl = ''
      if (!disc && pts.length >= 2) {
        pathEl = '<path class="curve-path" data-metric="' + esc(def.key) + '" d="' + smoothPath(pts) + '" fill="none" stroke="' + esc(def.color) + '" stroke-width="2.5" pathLength="1"/>'
      }
      var dotsEl = pts.map(function (pt, idx) {
        var r = disc ? 6 : 4.5
        return '<circle class="chart-dot" cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="' + r + '" fill="' + esc(def.color) + '" stroke="#fff" stroke-width="1.5" data-pin-metric="' + esc(def.key) + '" data-pin-idx="' + idx + '"><title>' + esc(shortTitleOf(def) + ' ' + pt.row.date + ': ' + fmtNum(pt.row.value, def.decimals) + ' ' + def.unit) + '</title></circle>'
      }).join('')
      var lastPt = pts[pts.length - 1]
      if (lastPt) {
        endCandidates.push({
          x: W - padR + 8,
          y: Math.max(padT + 10, Math.min(H - padB - 6, lastPt.y)),
          color: def.color,
          text: shortTitleOf(def) + ' ' + fmtNum(lastPt.row.value, def.decimals) + def.unit
        })
      }
      return '<g data-series="' + esc(def.key) + '">' + pathEl + dotsEl + '</g>'
    }).join('')

    /* 右侧末端标签防重叠算法（最小间距 16px，padR=168 完整不裁切） */
    endCandidates.sort(function (a, b) { return a.y - b.y })
    for (var ei = 1; ei < endCandidates.length; ei++) {
      if (endCandidates[ei].y - endCandidates[ei - 1].y < 16) endCandidates[ei].y = endCandidates[ei - 1].y + 16
    }
    var maxEndY = H - padB - 4
    if (endCandidates.length && endCandidates[endCandidates.length - 1].y > maxEndY) {
      endCandidates[endCandidates.length - 1].y = maxEndY
      for (var ej = endCandidates.length - 2; ej >= 0; ej--) {
        if (endCandidates[ej + 1].y - endCandidates[ej].y < 16) endCandidates[ej].y = endCandidates[ej + 1].y - 16
      }
    }
    var endLabelsHtml = endCandidates.map(function (c) {
      return '<text x="' + c.x.toFixed(1) + '" y="' + c.y.toFixed(1) + '" font-size="10.5" font-weight="600" fill="' + esc(c.color) + '">' + esc(c.text) + '</text>'
    }).join('')

    /* 5 刻度 X 轴 */
    var tickFracs = [0, 0.25, 0.5, 0.75, 1]
    var axisHtml = tickFracs.map(function (f, i) {
      var ts = new Date(tMin + f * tSpan)
      var lbl = ts.getFullYear() + '.' + String(ts.getMonth() + 1).padStart(2, '0')
      var x = padL + f * plotW
      var anchor = i === 0 ? 'start' : (i === tickFracs.length - 1 ? 'end' : 'middle')
      return '<text x="' + x.toFixed(1) + '" y="' + (H - 10) + '" font-size="10.5" fill="#50677d" text-anchor="' + anchor + '">' + esc(lbl) + '</text>'
    }).join('')

    var legendHtml = '<div class="chart-legend">' + series.map(function (s) {
      var d = s.def, rs = s.rows
      if (!rs.length) return '<span><i style="background:' + esc(d.color) + '"></i><b>' + esc(shortTitleOf(d)) + '</b><em>暂无记录</em></span>'
      var vs = rs.map(function (r) { return Number(r.value) })
      var last = rs[rs.length - 1]
      var lo = fmtNum(Math.min.apply(null, vs), d.decimals), hi = fmtNum(Math.max.apply(null, vs), d.decimals)
      return '<span><i style="background:' + esc(d.color) + '"></i><b>' + esc(shortTitleOf(d)) + ' ' + esc(fmtNum(last.value, d.decimals)) + ' ' + esc(d.unit) + '</b><em>全期 ' + esc(lo) + '–' + esc(hi) + '（' + rs.length + '点' + (isDiscrete(d) ? ' · 离散散点' : '') + '）</em></span>'
    }).join('') + '</div>'

    var swimLegendHtml = (state.showEpisodes && (prof.treatments || []).length)
      ? '<div class="swim-legend">' + (prof.treatments || []).map(function (t) {
          return '<span><i style="background:' + swimColor(t.courseKind) + '"></i>' + esc(t.title) + '（' + esc(t.startDate || '') + (t.endDate ? ' 至 ' + esc(t.endDate) : ' 至今') + '）</span>'
        }).join('') + '</div>' : ''

    var checks = defs.map(function (d) {
      var checked = state.sel.indexOf(d.key) >= 0
      return '<label class="chk-pill' + (checked ? ' on' : '') + '">' +
        '<input type="checkbox" data-pick-metric="' + esc(d.key) + '"' + (checked ? ' checked' : '') + '>' +
        '<span class="dot" style="background:' + esc(d.color) + '"></span>' +
        '<span>' + esc(shortTitleOf(d)) + (isDiscrete(d) ? '（离散）' : '') + '</span>' +
      '</label>'
    }).join('')

    var pinBox = state.pinnedPoint
      ? '<div class="pin-box"><strong>已固定点位：' + esc(state.pinnedPoint.title) + '</strong> · ' + esc(state.pinnedPoint.date) + ' · <b>' + esc(state.pinnedPoint.value) + ' ' + esc(state.pinnedPoint.unit) + '</b>（' + esc(state.pinnedPoint.org || '门诊/自录') + '）<button type="button" class="btn-mini" data-action="go-page" data-to="records">查看原件</button></div>'
      : ''

    return '<section class="card">' +
      '<div class="card-head"><div><h2>多指标抗凝与血栓一图秀</h2><p>5 刻度时间轴 + 顶部 3 泳道抗凝历程；血栓再通分级、水肿分级与 ISTH 出血分级严格以离散散点（dots）渲染不连折线</p></div>' +
      '<div class="toolbar">' +
        '<select id="chart-range" aria-label="时间窗">' +
          '<option value="all"' + (state.range === 'all' ? ' selected' : '') + '>全部时间</option>' +
          '<option value="1y"' + (state.range === '1y' ? ' selected' : '') + '>近 1 年</option>' +
          '<option value="6m"' + (state.range === '6m' ? ' selected' : '') + '>近 6 个月</option>' +
          '<option value="3m"' + (state.range === '3m' ? ' selected' : '') + '>近 3 个月</option>' +
        '</select>' +
        '<label class="chk-pill' + (state.showEpisodes ? ' on' : '') + '"><input type="checkbox" id="toggle-episodes"' + (state.showEpisodes ? ' checked' : '') + '><span>显示抗凝泳道</span></label>' +
      '</div></div>' +
      '<div class="metric-picker">' + checks + '</div>' +
      legendHtml +
      '<div class="chart-wrap"><svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="肿瘤相关静脉血栓栓塞症多指标一图秀">' +
        swimHtml + gridHtml + curvesBody + endLabelsHtml + axisHtml +
      '</svg></div>' +
      '<p class="chart-note">↑ 连续曲线按该指标全期范围独立归一化（0–100%），右侧末端标签已防重叠排布（padR=168）；离散分级仅绘制圆点</p>' +
      pinBox +
      swimLegendHtml +
    '</section>'
  }

  function emergencyHospitalGroups() {
    return data().EMERGENCY_HOSPITAL_GROUPS || [
      { key: 'pe_er_icu', label: '肺栓塞急诊溶栓与呼吸重症组' },
      { key: 'vascular_interv', label: '血管外科介入取栓与 IVCF 滤器组' },
      { key: 'onc_anticoag', label: '肿瘤抗凝与血小板管理组' },
      { key: 'catheter_port', label: '血管通路与输液港保港中心' }
    ]
  }

  function groupLabelOf(key) {
    var gs = emergencyHospitalGroups()
    for (var i = 0; i < gs.length; i++) if (gs[i].key === key) return gs[i].label
    return key || '未分组'
  }

  function interventionPathways() {
    return data().VTE_INTERVENTION_PATHWAYS || []
  }

  function ensureEmergencyHospitals(prof) {
    if (!Array.isArray(prof.emergencyHospitals)) prof.emergencyHospitals = []
    return prof.emergencyHospitals
  }

  function sortedGroupHospitals(prof, groupKey) {
    return ensureEmergencyHospitals(prof).filter(function (h) {
      return !groupKey || groupKey === 'all' || h.group === groupKey
    }).slice().sort(function (a, b) {
      return Number(a.rank || 99) - Number(b.rank || 99)
    })
  }

  function normalizeGroupRanks(prof, groupKey) {
    var list = ensureEmergencyHospitals(prof)
    var inGroup = list.filter(function (h) { return h.group === groupKey })
      .sort(function (a, b) { return Number(a.rank || 99) - Number(b.rank || 99) })
    inGroup.forEach(function (h, idx) { h.rank = idx + 1 })
  }

  function renderModalityCards(prof) {
    var pathways = interventionPathways()
    var cardsHtml = pathways.map(function (pw) {
      var hs = sortedGroupHospitals(prof, pw.linkedGroup).slice(0, 3)
      var hospHtml = hs.length
        ? '<ul class="pw-hosp-list">' + hs.map(function (h) {
            return '<li>' +
              (Number(h.rank) === 1 ? '<span class="tag ok">🏠❤️ 首选送医</span> ' : '<span class="tag">TOP ' + esc(h.rank) + '</span> ') +
              '<strong>' + esc(h.name) + '</strong> · <small>' + esc(h.dept || '') + (h.doctor ? ' · ' + esc(h.doctor) : '') + (h.phone ? ' · ' + esc(h.phone) : '') + '</small>' +
              (h.capabilityVerified ? ' <span class="tag ok">✓ 能力已核</span>' : ' <span class="tag warn">⚠️ 未核能力</span>') +
            '</li>'
          }).join('') + '</ul>'
        : '<p class="muted">该救治分组暂未登记应急医院，可点击右侧前往配置 TOP 1-3。</p>'

      return '<article class="pathway-card">' +
        '<div class="pw-head"><div><span class="pill-tag">' + esc(pw.badge || '干预路径') + '</span><h3>' + esc(pw.title) + '</h3><p>' + esc(pw.subtitle) + '</p></div>' +
        '<button type="button" class="btn-ghost" data-action="jump-hospitals" data-group="' + esc(pw.linkedGroup) + '">管理关联医院（' + esc(groupLabelOf(pw.linkedGroup)) + '） →</button></div>' +
        '<div class="pw-cols">' +
          '<div><strong>关键安全提醒</strong><ul class="pw-list">' + (pw.reminders || []).map(function (r) { return '<li>' + esc(r) + '</li>' }).join('') + '</ul></div>' +
          '<div><strong>复诊待问医生清单</strong><ul class="pw-list">' + (pw.doctorQuestions || []).map(function (q) { return '<li>' + esc(q) + '</li>' }).join('') + '</ul></div>' +
        '</div>' +
        '<div class="pw-hosp-box"><strong>关联应急医院与医生（TOP 1-3）</strong>' + hospHtml + '</div>' +
      '</article>'
    }).join('')

    var dimRows = [
      { key: 'indication', label: '适用指征与急症边界' },
      { key: 'bleedingRisk', label: '出血风险与禁忌核对' },
      { key: 'pltThreshold', label: '血小板 PLT 安全阈值' },
      { key: 'renalRule', label: 'CrCl 肾功与造影适配' },
      { key: 'durationWindow', label: '疗程与取出/拔管时间窗' },
      { key: 'monitoringKey', label: '核心随访监测指标' }
    ]

    var tableHtml = '<div class="table-wrap"><table class="data-table"><thead><tr><th>对比维度</th>' +
      pathways.map(function (pw) { return '<th>' + esc(pw.title) + '</th>' }).join('') +
      '</tr></thead><tbody>' +
      dimRows.map(function (d) {
        return '<tr><td><strong>' + esc(d.label) + '</strong></td>' +
          pathways.map(function (pw) { return '<td>' + esc((pw.dims && pw.dims[d.key]) || '—') + '</td>' }).join('') +
        '</tr>'
      }).join('') +
      '</tbody></table></div>'

    return '<section class="card">' +
      '<div class="card-head"><div><h2>四大 VTE 干预路径管理与 6 维对比（联动应急医院）</h2><p>覆盖规范抗凝与 PLT &lt;50 减量、系统溶栓/CDT/PMT、可回收 IVCF 滤器与输液港保港四条件；仅作指南结构化对照，治疗选择归主诊医生</p></div></div>' +
      '<div class="pathway-grid">' + cardsHtml + '</div>' +
      '<h3 class="sub-h3">四大干预路径 6 维临床关键边界对比表</h3>' +
      tableHtml +
    '</section>'
  }

  function renderTreatment(prof, sub) {
    if (sub === 'modality_cards') return renderModalityCards(prof)
    var dg = prof.vteRecord || {}
    if (sub === 'diagnosis') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>肿瘤相关 VTE 诊断分型、Khorana 与 sPESI 病历原话照录</h2><p>系统绝不自动推算分型或危险度，所有结论严格来自医院血管超声/CTPA 报告与病历原话</p></div></div>' +
        '<div class="kv-grid">' +
          '<div class="kv-item"><span>VTE 血栓分型原话</span><strong>' + esc(dg.vteSubtypeText || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>原发肿瘤与抗肿瘤方案</span><strong>' + esc(dg.primaryCancerText || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>Khorana 血栓评分原话</span><strong>' + esc(dg.khoranaVerbatimText || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>sPESI 肺栓塞分层原话</span><strong>' + esc(dg.spesiVerbatimText || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>右心室负荷影像原话</span><strong>' + esc(dg.rvStrainImagingText || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>报告机构与日期</span><strong>' + esc((dg.diagnosisOrg || '—') + ' · ' + (dg.specimenDate || '—')) + '</strong></div>' +
        '</div>' +
        '<h3 class="sub-h3">受累静脉解剖定位原话（DVT / PE / CRT / SVT）</h3><p class="para">' + esc(dg.thrombusSiteText || '暂无记录') + '</p>' +
        '<h3 class="sub-h3">中心静脉导管/输液港保留条件或可回收滤器原话</h3><p class="para">' + esc(dg.catheterPortText || '暂无记录') + '</p>' +
      '</section>'
    }

    if (sub === 'vessel_milestones') {
      var list = prof.vesselAssessments || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>血管超声再通、D-二聚体与双肢对称周径里程碑</h2><p>纵向核对管腔占据比（%）、再通分级（0–3 级）、双肢周径差（cm）与 CTPA 肺动脉通畅度</p></div></div>' +
        '<ul class="list">' + (list.map(function (m) {
          return '<li><div><strong>' + esc(m.assessedOn) + ' · ' + esc(m.timepointLabel) + ' · 占据比 ' + fmtNum(m.thrombusOcclusionPct, 1) + '% · 再通 ' + esc(m.recanalizationGrade != null ? m.recanalizationGrade + ' 级' : '—') + ' · D-Dimer ' + fmtNum(m.dDimerVal, 2) + ' · 周径差 ' + fmtNum(m.limbCircDiffCm, 1) + ' cm</strong>' +
            '<p class="item-body">' + esc(m.reportNoteVerbatim || '') + '</p>' +
            '<small>CTPA / 临床状态：' + esc(m.ctpaRvNote || '—') + (m.labOrg ? ' · ' + esc(m.labOrg) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无血管超声里程碑记录</li>') + '</ul>' +
      '</section>'
    }

    var trs = prof.treatments || []
    return '<section class="card">' +
      '<div class="card-head"><div><h2>肿瘤相关 VTE 抗凝、减量防线与保港/滤器历程（同步展示于一图秀泳道）</h2><p>覆盖低分子肝素（LMWH）、直接口服抗凝药（DOACs）、PLT &lt;50 减量窗口、CRT 保留导管抗凝与可回收 IVCF 滤器</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-treatment">＋ 记录新抗凝/滤器事件</button></div>' +
      '<ul class="list">' + (trs.map(function (t) {
        return '<li><div><strong><span class="dot" style="background:' + swimColor(t.courseKind) + ';display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;"></span>' + esc(t.title) + '</strong> <span class="tag">' + esc(t.statusText || '记录中') + '</span>' +
          '<p class="item-body">' + esc(t.regimenText || '') + '</p>' +
          '<small>' + esc(t.startDate || '') + (t.endDate ? ' 至 ' + esc(t.endDate) : ' 至今') + ' · ' + esc(courseKindLabel(t.courseKind)) + (t.cumulativeNote ? ' · ' + esc(t.cumulativeNote) : '') + (t.org ? ' · ' + esc(t.org) : '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无抗凝/治疗记录</li>') + '</ul>' +
      '<div class="card-foot-actions"><button type="button" class="btn-primary" data-action="add-treatment">＋ 记录新抗凝/滤器事件</button></div>' +
    '</section>'
  }

  function latestLabNum(prof, key) {
    var rows = labsFor(prof, key, 'all')
    if (!rows.length) return ''
    var v = Number(rows[rows.length - 1].value)
    return isFinite(v) ? v : ''
  }

  function defaultScoreInputs(prof) {
    var today = data().TODAY || '2026-11-27'
    var saved = prof && prof.scoreInputs && typeof prof.scoreInputs === 'object' ? prof.scoreInputs : null
    if (saved) {
      return {
        date: saved.date || today,
        tumorRisk: saved.tumorRisk != null ? String(saved.tumorRisk) : '1',
        plt: saved.plt != null && saved.plt !== '' ? saved.plt : '',
        hb: saved.hb != null && saved.hb !== '' ? saved.hb : '',
        wbc: saved.wbc != null && saved.wbc !== '' ? saved.wbc : '',
        bmi: saved.bmi != null && saved.bmi !== '' ? saved.bmi : '',
        ageYears: saved.ageYears != null && saved.ageYears !== '' ? saved.ageYears : (prof.ageYears != null ? prof.ageYears : ''),
        heartRate: saved.heartRate != null && saved.heartRate !== '' ? saved.heartRate : '',
        sbpMmhg: saved.sbpMmhg != null && saved.sbpMmhg !== '' ? saved.sbpMmhg : '',
        spo2Pct: saved.spo2Pct != null && saved.spo2Pct !== '' ? saved.spo2Pct : '',
        crUmol: saved.crUmol != null && saved.crUmol !== '' ? saved.crUmol : '',
        weightKg: saved.weightKg != null && saved.weightKg !== '' ? saved.weightKg : '',
        sex: saved.sex === 'female' ? 'female' : 'male',
        cardioPulmFlag: saved.cardioPulmFlag != null ? String(saved.cardioPulmFlag) : '0',
        asymmetricSwellingFlag: saved.asymmetricSwellingFlag != null ? String(saved.asymmetricSwellingFlag) : '0',
        bedriddenSurgeryFlag: saved.bedriddenSurgeryFlag != null ? String(saved.bedriddenSurgeryFlag) : '0',
        hemoptysisFlag: saved.hemoptysisFlag != null ? String(saved.hemoptysisFlag) : '0',
        prevVteFlag: saved.prevVteFlag != null ? String(saved.prevVteFlag) : '0'
      }
    }
    return {
      date: today,
      tumorRisk: '1',
      plt: latestLabNum(prof, 'PLT'),
      hb: latestLabNum(prof, 'HB'),
      wbc: '',
      bmi: '',
      ageYears: prof && prof.ageYears != null ? prof.ageYears : '',
      heartRate: latestLabNum(prof, 'RESTING_HR'),
      sbpMmhg: '',
      spo2Pct: latestLabNum(prof, 'SPO2_PCT'),
      crUmol: latestLabNum(prof, 'SERUM_CREATININE'),
      weightKg: '',
      sex: 'male',
      cardioPulmFlag: '0',
      asymmetricSwellingFlag: '0',
      bedriddenSurgeryFlag: '0',
      hemoptysisFlag: '0',
      prevVteFlag: '1'
    }
  }

  function activeScoreInputs(prof) {
    if (!state.scoreDraft) {
      state.scoreDraft = defaultScoreInputs(prof)
      state.scoreSynced = true
    }
    return state.scoreDraft
  }

  function numOrNull(v) {
    if (v === '' || v == null) return null
    var n = Number(v)
    return isFinite(n) ? n : null
  }

  function computeUnifiedScores(inp) {
    var tumor = inp.tumorRisk === '' || inp.tumorRisk == null ? null : Number(inp.tumorRisk)
    var plt = numOrNull(inp.plt)
    var hb = numOrNull(inp.hb)
    var wbc = numOrNull(inp.wbc)
    var bmi = numOrNull(inp.bmi)
    var age = numOrNull(inp.ageYears)
    var hr = numOrNull(inp.heartRate)
    var sbp = numOrNull(inp.sbpMmhg)
    var spo2 = numOrNull(inp.spo2Pct)
    var cr = numOrNull(inp.crUmol)
    var wt = numOrNull(inp.weightKg)
    var cp = inp.cardioPulmFlag === '1' ? 1 : (inp.cardioPulmFlag === '0' ? 0 : null)
    var swell = inp.asymmetricSwellingFlag === '1' ? 1 : 0
    var bed = inp.bedriddenSurgeryFlag === '1' ? 1 : 0
    var hemo = inp.hemoptysisFlag === '1' ? 1 : 0
    var prevVte = inp.prevVteFlag === '1' ? 1 : 0

    var khoranaItems = [
      { label: '原发肿瘤部位风险', val: tumor === 2 ? '胃/胰高危 (+2)' : (tumor === 1 ? '肺/淋/妇/泌 (+1)' : (tumor === 0 ? '一般部位 (0)' : '待补')), pts: tumor != null && isFinite(tumor) ? tumor : null },
      { label: '化疗前血小板 PLT ≥350×10⁹/L', val: plt == null ? '待补' : (plt + ' ×10⁹/L'), pts: plt == null ? null : (plt >= 350 ? 1 : 0) },
      { label: '血红蛋白 Hb <100 g/L', val: hb == null ? '待补' : (hb + ' g/L'), pts: hb == null ? null : (hb < 100 ? 1 : 0) },
      { label: '白细胞 WBC >11×10⁹/L', val: wbc == null ? '待补' : (wbc + ' ×10⁹/L'), pts: wbc == null ? null : (wbc > 11 ? 1 : 0) },
      { label: '体质指数 BMI ≥35 kg/m²', val: bmi == null ? '待补' : (bmi + ' kg/m²'), pts: bmi == null ? null : (bmi >= 35 ? 1 : 0) }
    ]
    var khKnown = khoranaItems.filter(function (x) { return x.pts != null })
    var khSum = khKnown.reduce(function (acc, x) { return acc + x.pts }, 0)
    var khMissing = khoranaItems.length - khKnown.length
    var khBand = khMissing === khoranaItems.length ? '待补' : (khSum >= 2 ? '≥2 分（高危参考窗）' : (khSum === 1 ? '1 分（中危参考窗）' : '0 分（低危参考窗）'))

    var spesiItems = [
      { label: '年龄 >80 岁', val: age == null ? '待补' : (age + ' 岁'), pts: age == null ? null : (age > 80 ? 1 : 0) },
      { label: '恶性肿瘤病史（本台基线）', val: '肿瘤相关 VTE', pts: 1 },
      { label: '慢性心肺疾病史', val: cp == null ? '待补' : (cp === 1 ? '有' : '无'), pts: cp },
      { label: '静息心率 ≥110 bpm', val: hr == null ? '待补' : (hr + ' bpm'), pts: hr == null ? null : (hr >= 110 ? 1 : 0) },
      { label: '收缩压 SBP <100 mmHg', val: sbp == null ? '待补' : (sbp + ' mmHg'), pts: sbp == null ? null : (sbp < 100 ? 1 : 0) },
      { label: '指脉氧 SpO₂ <90%', val: spo2 == null ? '待补' : (spo2 + ' %'), pts: spo2 == null ? null : (spo2 < 90 ? 1 : 0) }
    ]
    var spKnown = spesiItems.filter(function (x) { return x.pts != null })
    var spSum = spKnown.reduce(function (acc, x) { return acc + x.pts }, 0)
    var spMissing = spesiItems.length - spKnown.length
    var spBand = spSum >= 1 ? '≥1 分（中高危/住院监护参考窗）' : '0 分（低危参考窗）'

    var crcl = (age != null && wt != null && cr != null && cr > 0 && wt > 0)
      ? (((140 - age) * wt * (inp.sex === 'female' ? 1.04 : 1.23)) / cr)
      : null
    var crclText = crcl == null ? '待补' : crcl.toFixed(1) + ' mL/min'
    var crclHint = crcl == null ? '待补年龄/体重/肌酐' : (crcl < 30 ? '<30 禁用部分 DOACs' : (crcl <= 50 ? '30–50 艾多沙班减半窗' : '>50 标准肾功窗'))
    var pltHint = plt == null ? '待补' : (plt < 25 ? '<25 暂停抗凝红线' : (plt < 50 ? '25–49 减半 LMWH 窗' : '≥50 安全抗凝窗'))

    var wellsDvt = 1 + swell + bed + prevVte
    var wellsPe = (hr != null && hr > 100 ? 1.5 : 0) + (bed ? 1.5 : 0) + (prevVte ? 1.5 : 0) + (hemo ? 1 : 0) + 1
    var wellsItems = [
      { label: 'Cockcroft-Gault CrCl', val: crclText, ptsText: crclHint },
      { label: '血小板 PLT 安全防线', val: plt == null ? '待补' : (plt + ' ×10⁹/L'), ptsText: pltHint },
      { label: 'Wells-DVT 关键项（含活动性肿瘤+1）', val: '肿胀' + (swell ? '+' : '-') + ' / 制动' + (bed ? '+' : '-') + ' / 既往VTE' + (prevVte ? '+' : '-'), ptsText: '已勾选 ' + wellsDvt + ' 分参考' },
      { label: 'Wells-PE 关键项（含心率/咯血/肿瘤+1）', val: 'HR ' + (hr == null ? '待补' : hr) + ' / 咯血' + (hemo ? '有' : '无'), ptsText: hr == null ? '心率待补' : (wellsPe.toFixed(1) + ' 分参考') }
    ]

    return {
      khorana: { sum: khSum, missing: khMissing, band: khBand, items: khoranaItems },
      spesi: { sum: spSum, missing: spMissing, band: spBand, items: spesiItems },
      wellsCrcl: { crcl: crcl, crclText: crclText, crclHint: crclHint, pltHint: pltHint, items: wellsItems }
    }
  }

  function parseVoiceScoreText(txt, base) {
    var out = Object.assign({}, base)
    var s = String(txt || '')
    function pickNum(re) {
      var m = s.match(re)
      return m && isFinite(Number(m[1])) ? Number(m[1]) : null
    }
    var nPlt = pickNum(/(?:血小板|PLT)\s*[:：]?\s*(\d+(?:\.\d+)?)/i)
    var nHb = pickNum(/(?:血红蛋白|Hb)\s*[:：]?\s*(\d+(?:\.\d+)?)/i)
    var nWbc = pickNum(/(?:白细胞|WBC)\s*[:：]?\s*(\d+(?:\.\d+)?)/i)
    var nBmi = pickNum(/BMI\s*[:：]?\s*(\d+(?:\.\d+)?)/i)
    var nAge = pickNum(/(?:年龄|岁)\s*[:：]?\s*(\d{2,3})|(\d{2,3})\s*岁/)
    if (nAge == null) {
      var am = s.match(/(\d{2,3})\s*岁/)
      if (am) nAge = Number(am[1])
    }
    var nHr = pickNum(/(?:心率|HR)\s*[:：]?\s*(\d+(?:\.\d+)?)/i)
    var nSbp = pickNum(/(?:收缩压|血压|SBP)\s*[:：]?\s*(\d+(?:\.\d+)?)/i)
    var nSpo2 = pickNum(/(?:血氧|指脉氧|SpO2|氧饱和度)\s*[:：]?\s*(\d+(?:\.\d+)?)/i)
    var nCr = pickNum(/(?:肌酐|SCr|Cr)\s*[:：]?\s*(\d+(?:\.\d+)?)/i)
    var nWt = pickNum(/(?:体重)\s*[:：]?\s*(\d+(?:\.\d+)?)/i)

    if (nPlt != null) out.plt = nPlt
    if (nHb != null) out.hb = nHb
    if (nWbc != null) out.wbc = nWbc
    if (nBmi != null) out.bmi = nBmi
    if (nAge != null) out.ageYears = nAge
    if (nHr != null) out.heartRate = nHr
    if (nSbp != null) out.sbpMmhg = nSbp
    if (nSpo2 != null) out.spo2Pct = nSpo2
    if (nCr != null) out.crUmol = nCr
    if (nWt != null) out.weightKg = nWt
    if (/胃癌|胰腺癌/.test(s)) out.tumorRisk = '2'
    else if (/肺癌|淋巴瘤|妇科|膀胱|睾丸/.test(s)) out.tumorRisk = '1'
    if (/女性|女/.test(s)) out.sex = 'female'
    else if (/男性|男/.test(s)) out.sex = 'male'
    if (/肿胀|水肿|单侧肿/.test(s)) out.asymmetricSwellingFlag = '1'
    if (/卧床|制动|手术/.test(s)) out.bedriddenSurgeryFlag = '1'
    if (/咯血|咳血/.test(s)) out.hemoptysisFlag = '1'
    if (/既往.*(?:血栓|VTE|DVT|PE)/.test(s)) out.prevVteFlag = '1'
    if (/慢阻肺|心衰|慢性心肺/.test(s)) out.cardioPulmFlag = '1'
    return out
  }

  function renderScoreLiveArea(inp) {
    var res = computeUnifiedScores(inp)
    function rowHtml(label, val, ptsText, isMissing) {
      return '<div class="score-var' + (isMissing ? ' missing' : '') + '">' +
        '<span>' + esc(label) + '</span>' +
        '<b>' + esc(val) + '</b>' +
        '<em>' + esc(ptsText) + '</em>' +
      '</div>'
    }

    var khRows = res.khorana.items.map(function (it) {
      var miss = it.pts == null
      return rowHtml(it.label, it.val, miss ? '待补' : ('+' + it.pts + ' 分'), miss)
    }).join('')

    var spRows = res.spesi.items.map(function (it) {
      var miss = it.pts == null
      return rowHtml(it.label, it.val, miss ? '待补' : ('+' + it.pts + ' 分'), miss)
    }).join('')

    var wcRows = res.wellsCrcl.items.map(function (it) {
      var miss = it.val === '待补' || String(it.ptsText).indexOf('待补') >= 0
      return rowHtml(it.label, it.val, it.ptsText, miss)
    }).join('')

    var sharedRows = [
      ['血小板 PLT', inp.plt !== '' && inp.plt != null ? inp.plt + ' ×10⁹/L' : '待补', 'Khorana（≥350 +1）/ PLT <50 防线', res.wellsCrcl.pltHint],
      ['血红蛋白 Hb', inp.hb !== '' && inp.hb != null ? inp.hb + ' g/L' : '待补', 'Khorana（<100 +1）/ ISTH 出血核对', (numOrNull(inp.hb) != null && numOrNull(inp.hb) < 100) ? '<100 命中 Khorana +1' : '未触发 <100'],
      ['白细胞 WBC', inp.wbc !== '' && inp.wbc != null ? inp.wbc + ' ×10⁹/L' : '待补', 'Khorana（>11 +1）', (numOrNull(inp.wbc) != null && numOrNull(inp.wbc) > 11) ? '>11 命中 Khorana +1' : '未触发 >11'],
      ['年龄 / 体重 / SCr', (numOrNull(inp.ageYears) || '待补') + '岁 / ' + (numOrNull(inp.weightKg) || '待补') + 'kg / ' + (numOrNull(inp.crUmol) || '待补') + 'μmol/L', 'sPESI（>80）/ Cockcroft-Gault CrCl', res.wellsCrcl.crclText + ' · ' + res.wellsCrcl.crclHint],
      ['心率 / 收缩压 / SpO₂', (numOrNull(inp.heartRate) || '待补') + 'bpm / ' + (numOrNull(inp.sbpMmhg) || '待补') + 'mmHg / ' + (numOrNull(inp.spo2Pct) || '待补') + '%', 'sPESI 危重项 / Wells-PE', res.spesi.band],
      ['单侧肿胀 / 制动 / 咯血 / 既往VTE', (inp.asymmetricSwellingFlag === '1' ? '肿胀+' : '肿胀-') + ' · ' + (inp.bedriddenSurgeryFlag === '1' ? '制动+' : '制动-') + ' · ' + (inp.hemoptysisFlag === '1' ? '咯血+' : '咯血-') + ' · ' + (inp.prevVteFlag === '1' ? '既往+' : '既往-'), 'Wells-DVT / Wells-PE', inp.hemoptysisFlag === '1' ? '咯血为急诊红旗！' : '常规核对']
    ]

    return '<div class="score-card-grid">' +
      '<div class="score-card">' +
        '<div class="sc-head"><h4>Khorana 肿瘤相关 VTE 风险对照（0–6 分）</h4><span class="tag ' + (res.khorana.sum >= 2 ? 'warn' : 'ok') + '">' + esc(res.khorana.sum) + ' 分 · ' + esc(res.khorana.band) + '</span></div>' +
        '<p class="sc-sub">' + (res.khorana.missing ? ('尚有 ' + res.khorana.missing + ' 项待补（绝不按 0 分伪算）') : '5 项齐备，可与病历原话互证') + '</p>' +
        '<div class="score-vars">' + khRows + '</div>' +
      '</div>' +
      '<div class="score-card">' +
        '<div class="sc-head"><h4>sPESI 简化肺栓塞严重度指数对照（0–6 分）</h4><span class="tag ' + (res.spesi.sum >= 1 ? 'warn' : 'ok') + '">' + esc(res.spesi.sum) + ' 分 · ' + esc(res.spesi.band) + '</span></div>' +
        '<p class="sc-sub">' + (res.spesi.missing ? ('尚有 ' + res.spesi.missing + ' 项待补（绝不按 0 分伪算）') : '6 项齐备，突发低氧/休克请即刻 120 急诊') + '</p>' +
        '<div class="score-vars">' + spRows + '</div>' +
      '</div>' +
      '<div class="score-card">' +
        '<div class="sc-head"><h4>Wells-DVT/PE + Cockcroft-Gault CrCl &amp; PLT 防线对照</h4><span class="tag">' + esc(res.wellsCrcl.crclText) + '</span></div>' +
        '<p class="sc-sub">联动肾功法定减量窗与血小板 &lt;50 阶梯防线</p>' +
        '<div class="score-vars">' + wcRows + '</div>' +
      '</div>' +
    '</div>' +
    '<h3 class="sub-h3">三套评分共享变量实时对照表</h3>' +
    '<div class="table-wrap"><table class="data-table"><thead><tr><th>共享变量</th><th>当前录入值</th><th>关联评分与规则</th><th>实时核对提示</th></tr></thead><tbody>' +
      sharedRows.map(function (r) {
        return '<tr><td><strong>' + esc(r[0]) + '</strong></td><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td><td>' + esc(r[3]) + '</td></tr>'
      }).join('') +
    '</tbody></table></div>'
  }

  function renderUnifiedScores(prof) {
    var inp = activeScoreInputs(prof)
    var badgeHtml = state.scoreSynced
      ? '<span class="tag ok" id="score-live-badge">✓ 已同步本机档案/SQLite</span>'
      : '<span class="tag warn" id="score-live-badge">⚡ 实时试算中（未保存）</span>'

    var modeHtml = '<div class="score-mode-bar">' +
      '<div class="toolbar">' +
        '<button type="button" class="' + (state.scoreMode === 'manual' ? 'btn-primary' : 'btn-ghost') + '" data-action="score-mode" data-mode="manual">⌨️ 手工快速输入（实时算分）</button>' +
        '<button type="button" class="' + (state.scoreMode === 'voice' ? 'btn-primary' : 'btn-ghost') + '" data-action="score-mode" data-mode="voice">🎙️ 语音/一句话急诊后录入</button>' +
      '</div>' +
      badgeHtml +
    '</div>'

    var inputPanel = ''
    if (state.scoreMode === 'voice') {
      inputPanel = '<div class="voice-box">' +
        '<label class="fld"><span>粘贴或口述急诊/检验摘要（支持识别 PLT、Hb、WBC、BMI、年龄、心率、收缩压、SpO₂、肌酐、体重及咯血/肿胀/卧床）</span>' +
        '<textarea id="voice-score-input" rows="4" placeholder="示例：64岁男性胃癌，血小板 36，Hb 94，WBC 11.8，BMI 21.5，心率 114，收缩压 96，SpO2 89，肌酐 118，体重 58，单侧下肢肿胀，近期卧床。">' + esc(state.voiceDraftText) + '</textarea></label>' +
        '<div class="toolbar">' +
          '<button type="button" class="btn-primary" data-action="parse-save-voice-score">保存并评分</button>' +
          '<button type="button" class="btn-ghost" data-action="fill-voice-score-demo">填入急诊口述示例</button>' +
        '</div>' +
      '</div>'
    } else {
      inputPanel = '<form id="unified-score-form" class="score-form">' +
        '<div class="score-input-grid">' +
          '<label class="fld"><span>评估日期</span><input type="date" name="date" value="' + esc(inp.date) + '"></label>' +
          '<label class="fld"><span>原发肿瘤风险分类</span><select name="tumorRisk">' +
            '<option value="0"' + (inp.tumorRisk === '0' ? ' selected' : '') + '>0 · 一般部位肿瘤（0分）</option>' +
            '<option value="1"' + (inp.tumorRisk === '1' ? ' selected' : '') + '>1 · 肺/淋巴瘤/妇科/泌尿（+1分）</option>' +
            '<option value="2"' + (inp.tumorRisk === '2' ? ' selected' : '') + '>2 · 胃癌/胰腺癌极高危（+2分）</option>' +
          '</select></label>' +
          '<label class="fld"><span>血小板 PLT (×10⁹/L)</span><input type="number" step="1" name="plt" value="' + esc(inp.plt) + '" placeholder="待补"></label>' +
          '<label class="fld"><span>血红蛋白 Hb (g/L)</span><input type="number" step="1" name="hb" value="' + esc(inp.hb) + '" placeholder="待补"></label>' +
          '<label class="fld"><span>白细胞 WBC (×10⁹/L)</span><input type="number" step="0.1" name="wbc" value="' + esc(inp.wbc) + '" placeholder="待补"></label>' +
          '<label class="fld"><span>BMI (kg/m²)</span><input type="number" step="0.1" name="bmi" value="' + esc(inp.bmi) + '" placeholder="待补"></label>' +
          '<label class="fld"><span>年龄 (岁)</span><input type="number" step="1" name="ageYears" value="' + esc(inp.ageYears) + '" placeholder="待补"></label>' +
          '<label class="fld"><span>静息心率 (bpm)</span><input type="number" step="1" name="heartRate" value="' + esc(inp.heartRate) + '" placeholder="待补"></label>' +
          '<label class="fld"><span>收缩压 SBP (mmHg)</span><input type="number" step="1" name="sbpMmhg" value="' + esc(inp.sbpMmhg) + '" placeholder="待补"></label>' +
          '<label class="fld"><span>指脉氧 SpO₂ (%)</span><input type="number" step="0.1" name="spo2Pct" value="' + esc(inp.spo2Pct) + '" placeholder="待补"></label>' +
          '<label class="fld"><span>血清肌酐 SCr (μmol/L)</span><input type="number" step="0.1" name="crUmol" value="' + esc(inp.crUmol) + '" placeholder="待补"></label>' +
          '<label class="fld"><span>体重 (kg)</span><input type="number" step="0.1" name="weightKg" value="' + esc(inp.weightKg) + '" placeholder="待补"></label>' +
          '<label class="fld"><span>性别（CG 公式）</span><select name="sex">' +
            '<option value="male"' + (inp.sex === 'male' ? ' selected' : '') + '>男性（系数 1.23）</option>' +
            '<option value="female"' + (inp.sex === 'female' ? ' selected' : '') + '>女性（系数 1.04）</option>' +
          '</select></label>' +
          '<label class="fld"><span>慢性心肺疾病</span><select name="cardioPulmFlag">' +
            '<option value="0"' + (inp.cardioPulmFlag === '0' ? ' selected' : '') + '>0 · 无</option>' +
            '<option value="1"' + (inp.cardioPulmFlag === '1' ? ' selected' : '') + '>1 · 有（sPESI +1）</option>' +
          '</select></label>' +
          '<label class="fld"><span>单侧肢体肿胀/压痛</span><select name="asymmetricSwellingFlag">' +
            '<option value="0"' + (inp.asymmetricSwellingFlag === '0' ? ' selected' : '') + '>0 · 无</option>' +
            '<option value="1"' + (inp.asymmetricSwellingFlag === '1' ? ' selected' : '') + '>1 · 有</option>' +
          '</select></label>' +
          '<label class="fld"><span>近期制动或大手术</span><select name="bedriddenSurgeryFlag">' +
            '<option value="0"' + (inp.bedriddenSurgeryFlag === '0' ? ' selected' : '') + '>0 · 无</option>' +
            '<option value="1"' + (inp.bedriddenSurgeryFlag === '1' ? ' selected' : '') + '>1 · 有</option>' +
          '</select></label>' +
          '<label class="fld"><span>咯血症状</span><select name="hemoptysisFlag">' +
            '<option value="0"' + (inp.hemoptysisFlag === '0' ? ' selected' : '') + '>0 · 无</option>' +
            '<option value="1"' + (inp.hemoptysisFlag === '1' ? ' selected' : '') + '>1 · 有（急诊红旗）</option>' +
          '</select></label>' +
          '<label class="fld"><span>既往 DVT / PE 病史</span><select name="prevVteFlag">' +
            '<option value="0"' + (inp.prevVteFlag === '0' ? ' selected' : '') + '>0 · 无</option>' +
            '<option value="1"' + (inp.prevVteFlag === '1' ? ' selected' : '') + '>1 · 有</option>' +
          '</select></label>' +
        '</div>' +
        '<div class="toolbar">' +
          '<button type="button" class="btn-primary" data-action="save-unified-score">保存并评分</button>' +
          '<button type="button" class="btn-ghost" data-action="reset-unified-score">恢复档案已存值</button>' +
        '</div>' +
      '</form>'
    }

    return '<section class="card">' +
      '<div class="card-head"><div><h2>GBS 级统一多维评分与实时试算（Khorana / sPESI / Wells + CrCl）</h2><p>一次录入共享变量，实时对照三套评分与 PLT/CrCl 安全防线；缺项严格显示「待补」，绝不伪造 0 分；仅供复诊核对，不作诊断或调药指令</p></div></div>' +
      modeHtml +
      inputPanel +
      '<div id="score-live-area">' + renderScoreLiveArea(inp) + '</div>' +
    '</section>'
  }

  function renderCare(prof, sub) {
    if (sub === 'scores_unified') return renderUnifiedScores(prof)
    if (sub === 'pe_cardiopulm') {
      var list = filterPublicRecords(prof.peCardiopulmLogs)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>肺栓塞心肺氧合、sPESI 体征与右心负荷监护</h2><p>突发胸痛/呼吸困难/咯血/晕厥请即刻 120 急诊！追踪 SpO₂（&lt;90% 红线）、静息心率（≥110 bpm）、NT-proBNP 与 cTnI</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-pe-cardiopulm">＋ 登记肺栓塞监护</button></div>' +
        '<ul class="list">' + (list.map(function (o) {
          return '<li><div><strong>' + esc(o.loggedOn) + ' · SpO₂ ' + fmtNum(o.spo2Pct, 1) + '% · 心率 ' + fmtNum(o.restingHr, 0) + ' bpm · NT-proBNP ' + fmtNum(o.ntProbnpVal, 0) + ' pg/mL · cTnI ' + fmtNum(o.ctniVal, 3) + ' ng/mL</strong>' +
            '<p class="item-body">sPESI 原话：' + esc(o.spesiNote || '—') + '</p>' +
            '<small>氧合与影像：' + esc(o.oxygenEchoNote || '—') + (o.org ? ' · ' + esc(o.org) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无肺栓塞心肺监护日志</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'renal_ddi') {
      var rds = filterPublicRecords(prof.renalDdiLogs)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>Cockcroft-Gault CrCl 肾功适配与肝功/CYP3A4-P-gp 相互作用核对</h2><p>CrCl 30–50 mL/min 或体重 ≤60 kg 时艾多沙班法定减半至 30 mg qd；CrCl &lt;30 mL/min 禁用艾多沙班/利伐沙班，核对强效 CYP3A4/P-gp 冲突药</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-renal-ddi">＋ 登记 CrCl / DDI</button></div>' +
        '<ul class="list">' + (rds.map(function (c) {
          return '<li><div><strong>' + esc(c.assessedOn) + ' · ' + esc(c.regimenCycleText || '随访核对') + ' · CrCl ' + fmtNum(c.crclCgMlmin, 1) + ' mL/min · 体重 ' + fmtNum(c.bodyWeightKg, 1) + ' kg · ALT ' + fmtNum(c.altUl, 0) + ' · TBIL ' + fmtNum(c.tbilUmol, 1) + '</strong>' +
            '<p class="item-body">DDI 核对原话：' + esc(c.ddiCheckNote || '—') + '</p>' +
            '<small>剂量核对原话：' + esc(c.doseRuleNote || '—') + (c.org ? ' · ' + esc(c.org) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无肾功与 DDI 核对日志</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'crt_pts') {
      var cps = filterPublicRecords(prof.crtPtsLogs)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>输液港/PICC 保留条件、可回收滤器窗口与 Villalta PTS 康复</h2><p>保港四条件全满足不拔管；可回收滤器须在 2–8 周窗口期评估取出；Villalta &lt;5 分为无血栓后综合征（PTS）</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-crt-pts">＋ 登记保港/PTS</button></div>' +
        '<ul class="list">' + (cps.map(function (n) {
          return '<li><div><strong>' + esc(n.loggedOn) + ' · Villalta ' + esc(n.villaltaScore != null ? n.villaltaScore + ' 分' : '—') + ' · 6MWD ' + fmtNum(n.sixMwdM, 0) + ' m</strong>' +
            '<p class="item-body">输液港/导管与滤器：' + esc(n.catheterKeepNote || '—') + ' · ' + esc(n.ivcfRetrievalNote || '—') + '</p>' +
            '<small>弹力袜与活动康复：' + esc(n.compressionRehabNote || '—') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无保港与 PTS 康复记录</li>') + '</ul>' +
      '</section>'
    }

    var bps = filterPublicRecords(prof.bleedingPltLogs)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>肿瘤抗凝伴血小板减少（&lt;50×10⁹/L）与 ISTH 出血防线</h2><p>PLT ≥50 全量抗凝；PLT 25–49 暂停 DOACs 切 50% LMWH；PLT &lt;25 立即暂停抗凝；严密追踪 ISTH 0–3 级出血事件</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-bleeding-plt">＋ 登记血小板/出血</button></div>' +
      '<ul class="list">' + (bps.map(function (e) {
        return '<li><div><strong>' + esc(e.loggedOn) + ' · PLT ' + fmtNum(e.pltVal, 0) + ' ×10⁹/L · Hb ' + fmtNum(e.hbVal, 0) + ' g/L · ISTH 出血 ' + esc(e.bleedingGrade != null ? e.bleedingGrade + ' 级' : '—') + ' · 抗 Xa ' + fmtNum(e.antiXaVal, 2) + ' IU/mL</strong>' +
          '<p class="item-body">抗凝调整原话：' + esc(e.stepdownActionNote || '—') + '</p>' +
          '<small>升板支持：' + esc(e.tpoSupportNote || '—') + (e.org ? ' · ' + esc(e.org) : '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无血小板与出血专护日志</li>') + '</ul>' +
    '</section>'
  }

  function renderTrials(prof, sub) {
    if (sub === 'saved') {
      var saved = prof.savedTrials || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>已收藏待问临床研究（' + saved.length + ' 项）</h2><p>登记状态一律未核实，仅供复诊与主诊医生讨论</p></div></div>' +
        '<ul class="list">' + (saved.map(function (s) {
          return '<li><div><strong>' + esc(s.nctId) + '</strong> <span class="tag ok">' + esc(s.tierLabel) + '</span><small>' + esc(s.statusNote || '登记状态，未核实') + ' · 命中 ' + esc(s.matchedCount) + '/' + esc(s.checkedCount) + '（待确认 ' + esc(s.unknownCount) + '）</small></div></li>'
        }).join('') || '<li class="muted">暂无已收藏研究</li>') + '</ul>' +
      '</section>'
    }

    var TM = window.TRIAL_MATCH || window.VteTrialMatch
    var records = state.trialRecords || data().TRIAL_SAMPLES || []
    var kw = (state.trialPrefs.keyword || '').trim().toLowerCase()
    var filtered = records.filter(function (r) {
      if (!kw) return true
      return JSON.stringify(r).toLowerCase().includes(kw)
    })

    var cardsHtml = filtered.map(function (r) {
      var sc = TM ? TM.score(r, state.trialPrefs) : { pct: null, tier: '需补充信息', items: [], reason: '' }
      var scoreText = sc.pct == null ? '待补' : (sc.pct + '%')
      var tierCls = sc.pct >= 75 ? 'ok' : (sc.pct === 0 ? 'warn' : '')
      var evHtml = (sc.items || []).map(function (it) {
        return '<li><b>' + esc(it.state) + '</b> <span>' + esc(it.label) + '</span><small>' + esc(it.got) + '</small></li>'
      }).join('')
      return '<div class="trial-card">' +
        '<div class="tc-main">' +
          '<div class="tc-head"><h3>' + esc(r.title || r.fullTitle) + '</h3><span class="tag">' + esc(r.nctId) + '</span>' + (r.hasChinaSite ? '<span class="tag ok">含中国/港澳台中心</span>' : '') + '</div>' +
          '<p class="tc-meta">' + esc((r.phases || (r.phase ? [r.phase] : [])).join('/') || '未注明分期') + ' · ' + esc(r.studyType || r.rawStudyType || '') + ' · ' + esc(r.overallStatus || r.statusNote || '登记状态，未核实') + '</p>' +
          '<p class="tc-sub">干预方案：' + esc((r.interventions || []).join(' / ') || '—') + '</p>' +
          '<ul class="tc-ev">' + evHtml + '</ul>' +
          '<div class="tc-foot"><span>' + esc(sc.reason) + '</span><a class="btn-mini" href="' + esc(r.sourceUrl || r.url || '#') + '" target="_blank" rel="noopener noreferrer">官方登记页 ↗</a></div>' +
        '</div>' +
        '<div class="tc-score ' + tierCls + '"><small>登记字段符合度</small><strong>' + esc(scoreText) + '</strong><span>' + esc(sc.tier) + '</span><em>' + esc(sc.ok) + ' / ' + esc(sc.m) + ' 项对得上</em></div>' +
      '</div>'
    }).join('')

    return '<section class="card">' +
      '<div class="card-head"><div><h2>肿瘤相关静脉血栓栓塞症临床研究粗筛对照（快照共 ' + (state.trialSnapshotTotal || records.length) + ' 项）</h2><p>仅对照客观快照字段；健康志愿者/预防性疫苗试验一律硬排除（0%）；所有登记状态标注「未核实」</p></div></div>' +
      '<div class="toolbar wrap">' +
        '<select id="trial-type" aria-label="研究类型">' +
          '<option value="all"' + (state.trialPrefs.type === 'all' ? ' selected' : '') + '>全部类型</option>' +
          '<option value="interventional"' + (state.trialPrefs.type === 'interventional' ? ' selected' : '') + '>干预性研究</option>' +
          '<option value="observational"' + (state.trialPrefs.type === 'observational' ? ' selected' : '') + '>观察性研究</option>' +
        '</select>' +
        '<select id="trial-region" aria-label="地区偏好">' +
          '<option value="all"' + (state.trialPrefs.region === 'all' ? ' selected' : '') + '>全球多中心</option>' +
          '<option value="china"' + (state.trialPrefs.region === 'china' ? ' selected' : '') + '>优先含中国/港澳台中心</option>' +
        '</select>' +
        '<select id="trial-subtype" aria-label="场景偏好">' +
          '<option value="all"' + (state.trialPrefs.subtype === 'all' ? ' selected' : '') + '>全部 CAT / VTE 场景</option>' +
          '<option value="vte_dvt_pe_doac_lmwh"' + (state.trialPrefs.subtype === 'vte_dvt_pe_doac_lmwh' ? ' selected' : '') + '>近端 DVT / PE 一线抗凝（DOACs / LMWH）</option>' +
          '<option value="vte_gi_high_bleed_fxi"' + (state.trialPrefs.subtype === 'vte_gi_high_bleed_fxi' ? ' selected' : '') + '>胃肠/泌尿高出血风险与 XI 因子单抗</option>' +
          '<option value="vte_crt_port_picc"' + (state.trialPrefs.subtype === 'vte_crt_port_picc' ? ' selected' : '') + '>输液港 / PICC 导管相关性血栓（CRT）</option>' +
          '<option value="vte_cit_plt_ivcf_khorana"' + (state.trialPrefs.subtype === 'vte_cit_plt_ivcf_khorana' ? ' selected' : '') + '>血小板减少 &lt;50 / 滤器 / Khorana 预防</option>' +
        '</select>' +
        '<input type="search" id="trial-kw" value="' + esc(state.trialPrefs.keyword) + '" placeholder="筛选 NCT / Apixaban / Edoxaban / CRT / Abelacimab…">' +
      '</div>' +
      '<div class="trial-list">' + (cardsHtml || '<p class="muted">没有匹配的研究快照</p>') + '</div>' +
    '</section>'
  }

  function renderEmergencyHospitals(prof) {
    var groups = emergencyHospitalGroups()
    var filter = state.hospGroupFilter || 'all'
    var list = sortedGroupHospitals(prof, filter)
    var pillsHtml = '<div class="hosp-filter-bar">' +
      '<button type="button" class="chk-pill' + (filter === 'all' ? ' on' : '') + '" data-action="filter-hosp-group" data-group="all">全部救治分组（' + ensureEmergencyHospitals(prof).length + '）</button>' +
      groups.map(function (g) {
        var cnt = ensureEmergencyHospitals(prof).filter(function (h) { return h.group === g.key }).length
        return '<button type="button" class="chk-pill' + (filter === g.key ? ' on' : '') + '" data-action="filter-hosp-group" data-group="' + esc(g.key) + '">' + esc(g.label) + '（' + cnt + '）</button>'
      }).join('') +
    '</div>'

    var cardsHtml = list.map(function (h) {
      var isTop1 = Number(h.rank) === 1
      var verified = Boolean(h.capabilityVerified)
      return '<div class="hosp-card' + (isTop1 ? ' primary' : '') + '" draggable="true" data-drag-hosp="' + esc(h.id) + '">' +
        '<div class="hosp-top">' +
          '<div class="hosp-title-wrap">' +
            '<span class="tag ' + (isTop1 ? 'ok' : '') + '">' + (isTop1 ? '🏠❤️ 首选送医 · TOP 1' : 'TOP ' + esc(h.rank || '—')) + '</span>' +
            '<span class="pill-tag">' + esc(groupLabelOf(h.group)) + '</span>' +
            '<h4>' + esc(h.name) + '</h4>' +
          '</div>' +
          '<div class="hosp-actions">' +
            '<button type="button" class="btn-mini" data-action="move-hosp-up" data-hosp-id="' + esc(h.id) + '" title="上移">↑</button>' +
            '<button type="button" class="btn-mini" data-action="move-hosp-down" data-hosp-id="' + esc(h.id) + '" title="下移">↓</button>' +
            '<button type="button" class="btn-mini" data-action="set-hosp-primary" data-hosp-id="' + esc(h.id) + '">❤️ 设为首选</button>' +
            '<button type="button" class="btn-mini" data-action="edit-emerg-hospital" data-hosp-id="' + esc(h.id) + '">编辑</button>' +
            '<button type="button" class="btn-mini" data-action="del-emerg-hospital" data-hosp-id="' + esc(h.id) + '">删除</button>' +
          '</div>' +
        '</div>' +
        '<div class="hosp-meta">' +
          '<span>科室：<b>' + esc(h.dept || '—') + '</b></span>' +
          '<span>对接医生/团队：<b>' + esc(h.doctor || '—') + '</b></span>' +
          '<span>联系电话：<b>' + esc(h.phone || '—') + '</b></span>' +
          '<span>距家距离：<b>' + (h.distanceKm != null && h.distanceKm !== '' ? esc(h.distanceKm) + ' km' : '—') + '</b></span>' +
        '</div>' +
        (h.note ? '<p class="hosp-note">' + esc(h.note) + '</p>' : '') +
        '<div class="hosp-gate">' +
          '<label class="chk-pill' + (verified ? ' on' : '') + '">' +
            '<input type="checkbox" data-action="toggle-hosp-verify" data-hosp-id="' + esc(h.id) + '"' + (verified ? ' checked' : '') + '>' +
            '<span>🔒 防送错医院救治能力强制打勾门禁（已核实具备该组 24h CTPA/溶栓/介入或保港能力）</span>' +
          '</label>' +
          (verified ? '<span class="tag ok">✓ 能力已核实</span>' : '<span class="tag warn">⚠️ 未打勾前不可设为首选送医</span>') +
        '</div>' +
      '</div>'
    }).join('')

    return '<section class="card">' +
      '<div class="card-head"><div><h2>应急医院和医生（按救治路径分组 · TOP 1-3 排序）</h2><p>支持按四大救治组筛选、拖拽卡片或点 ↑/↓ 调整 TOP 1-3 顺序；设有「🔒 防送错医院救治能力强制打勾门禁」，未核实救治能力不可设为「🏠❤️ 首选送医」</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-emerg-hospital">＋ 新增应急医院</button></div>' +
      pillsHtml +
      '<div class="hosp-list">' + (cardsHtml || '<p class="muted">当前分组暂无应急医院，点击右上角新增。</p>') + '</div>' +
    '</section>'
  }

  function renderRecords(prof, sub) {
    if (sub === 'hospitals') return renderEmergencyHospitals(prof)
    if (sub === 'meds') {
      var meds = filterPublicRecords(prof.meds)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>当前在用药物与抗凝医嘱原话</h2><p>原话照录，工作台不改剂量、不推荐抗凝处方</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-med">＋ 登记在用药物</button></div>' +
        '<ul class="list">' + (meds.map(function (m) {
          return '<li><div><strong>' + esc(m.name) + '</strong><p class="item-body">' + esc(m.schedule || '') + '</p><small>启用于 ' + esc(m.since || '—') + (m.note ? ' · ' + esc(m.note) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无在用药物记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'hospitals') {
      var hs = prof.hospitals || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>就诊医院与肿瘤/血管专科联络备忘</h2><p>记录主诊肿瘤内科、血管外科 VTE 门诊与输液港维护中心</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-hospital">＋ 登记就诊医院</button></div>' +
        '<ul class="list">' + (hs.map(function (h) {
          return '<li><div><strong>' + esc(h.name) + '</strong><small>' + esc(h.dept || '') + (h.contact ? ' · ' + esc(h.contact) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无医院记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'import') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>本机报告文本解析（候选核对入库）</h2><p>粘贴血管超声、D-二聚体、血小板、抗 Xa 或 CrCl 报告文本，在本机抽取肿瘤相关 VTE 核心指标候选（in_use=0），核对后再写入事实层</p></div></div>' +
        '<textarea id="local-import-text" rows="5" placeholder="示例：\n2026-11-27\nD-二聚体: 0.44 mg/L FEU\n血小板: 210 ×10⁹/L\n肌酐清除率: 49.8 mL/min\nVillalta评分: 2 分"></textarea>' +
        '<div class="card-foot-actions"><button type="button" class="btn-primary" data-action="run-local-extract">本机抽取候选</button></div>' +
        (state.lastImportCandidates.length
          ? '<ul class="list">' + state.lastImportCandidates.map(function (c) {
              return '<li><div><strong>' + esc(c.metricCode) + ' = ' + esc(c.valueNum) + ' ' + esc(c.unitRaw || '') + '</strong><small>日期：' + esc(c.occurredAt || '未识别') + ' · 原文：' + esc(c.sourceText || '') + '</small></div></li>'
            }).join('') + '</ul>'
          : '') +
      '</section>'
    }

    var reps = filterPublicRecords(prof.reports)
    var docs = filterPublicRecords(prof.docs)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>核心检查报告摘要（' + reps.length + ' 份）</h2><p>原始超声/CTPA 与凝血报告关键原话摘录，可与指标趋势互证</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-doc">＋ 登记资料原件</button></div>' +
      '<ul class="list">' + (reps.map(function (r) {
        return '<li><div><strong>' + esc(r.title) + '</strong> <span class="tag ok">' + esc(r.sourceState || '原件已登记') + '</span><p class="item-body">' + esc(r.keyFinding || '') + '</p><small>' + esc(r.reportedOn || '') + ' · ' + esc(r.kind || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无报告摘要</li>') + '</ul>' +
      '<h3 class="sub-h3">已登记原件清单（' + docs.length + ' 件）</h3>' +
      '<ul class="list">' + (docs.map(function (d) {
        return '<li><div><strong>' + esc(d.name) + '</strong> <span class="tag">' + esc(d.state || '已登记') + '</span><small>' + esc(d.docType || '') + ' · ' + esc(d.docDate || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无原件登记</li>') + '</ul>' +
    '</section>'
  }

  function renderVisits(prof, sub) {
    if (sub === 'feelings') {
      var feels = prof.feelings || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>私密感受与随访情绪区（严格三出口隔离）</h2><p>本区记录缺省标记 is_private=1，绝对不会出现在看板摘要、复诊导出或 AI 对话上下文中</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-feeling">＋ 写一条私密记录</button></div>' +
        '<ul class="list">' + (feels.map(function (f) {
          return '<li><div><strong>' + esc(f.topic || '私密随记') + '</strong> <span class="tag warn">🔒 私密隔离</span><p class="item-body">' + esc(f.body || '') + '</p><small>' + esc(f.notedOn || '') + ' · ' + esc(f.author || '患者') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无私密记录</li>') + '</ul>' +
      '</section>'
    }

    var prep = filterPublicRecords(prof.visitPrep)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>肿瘤与血管专科复诊问题清单（' + prep.length + ' 条）</h2><p>勾选并一键整理脱敏草稿，带去抗凝与肿瘤随访门诊</p></div>' +
      '<div class="toolbar"><button type="button" class="btn-ghost" data-action="add-visit-prep">＋ 新增待问问题</button><button type="button" class="btn-primary" data-action="draft-visit">送到 AI 整理</button></div></div>' +
      '<ul class="list">' + (prep.map(function (v) {
        return '<li><div><strong>' + esc(v.content) + '</strong> <span class="tag ' + (v.answeredOn ? 'ok' : '') + '">' + (v.answeredOn ? '已答复' : '待问') + '</span><small>来源：' + esc(v.sourceRef || '患者整理') + ' · ' + esc(v.addedOn || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无复诊问题</li>') + '</ul>' +
    '</section>'
  }

  function openDialog(title, bodyHtml, onSubmit, submitLabel) {
    var dlg = $('#dialog'), t = $('#dialog-title'), b = $('#dialog-body'), form = $('#dialog-form'), subBtn = $('#dialog-submit')
    if (!dlg || !form) return
    t.textContent = title
    b.innerHTML = bodyHtml
    if (subBtn) subBtn.textContent = submitLabel || '保存'
    form.onsubmit = function (ev) {
      ev.preventDefault()
      var fd = new FormData(form)
      var obj = {}
      fd.forEach(function (v, k) { obj[k] = v })
      onSubmit(obj)
      dlg.close()
    }
    dlg.showModal()
  }

  function openErCardModal(prof) {
    var dg = prof.vteRecord || {}
    var meds = filterPublicRecords(prof.meds)
    var plt = labsFor(prof, 'PLT', 'all').pop()
    var crcl = labsFor(prof, 'CRCL_CG', 'all').pop()
    var spo2 = labsFor(prof, 'SPO2_PCT', 'all').pop()
    var hr = labsFor(prof, 'RESTING_HR', 'all').pop()
    var bleed = labsFor(prof, 'BLEEDING_GRADE', 'all').pop()
    var primaries = ensureEmergencyHospitals(prof).filter(function (h) { return Number(h.rank) === 1 })
    var erHosp = primaries.filter(function (h) { return h.group === 'pe_er_icu' })[0] || primaries[0]

    var plainSummary = [
      '【急诊 30 秒交接摘要 · 小栓宝 VtePal】',
      '患者：' + prof.name + (prof.ageYears != null ? '（' + prof.ageYears + '岁）' : ''),
      '肿瘤与 VTE 分型：' + (dg.primaryCancerText || prof.tag || '—') + ' / ' + (dg.vteSubtypeText || '—'),
      '关键指标：PLT ' + (plt ? fmtNum(plt.value, 0) : '待补') + ' ×10⁹/L · CrCl ' + (crcl ? fmtNum(crcl.value, 1) : '待补') + ' mL/min · SpO2 ' + (spo2 ? fmtNum(spo2.value, 1) : '待补') + '% · 心率 ' + (hr ? fmtNum(hr.value, 0) : '待补') + ' bpm · ISTH出血 ' + (bleed ? bleed.value + '级' : '待补'),
      '当前抗凝/用药：' + (meds.map(function (m) { return m.name + ' ' + (m.schedule || '') }).join('；') || '待补'),
      '首选送医：' + (erHosp ? (erHosp.name + ' ' + (erHosp.dept || '') + ' ' + (erHosp.doctor || '') + ' ' + (erHosp.phone || '')) : '未设置首选送医')
    ].join('\n')

    var bodyHtml = '<div class="er-card-modal">' +
      '<div class="er-banner">🚨 突发胸痛、呼吸困难、咯血或晕厥请立即拨打 120！以下为脱敏客观交接卡（不含私密记录）：</div>' +
      '<div class="kv-grid">' +
        '<div class="kv-item"><span>患者与原发肿瘤</span><strong>' + esc(prof.name) + (prof.ageYears != null ? ' · ' + esc(prof.ageYears) + '岁' : '') + '</strong><small>' + esc(dg.primaryCancerText || prof.tag || '—') + '</small></div>' +
        '<div class="kv-item"><span>VTE 分型与解剖部位</span><strong>' + esc(dg.vteSubtypeText || '—') + '</strong><small>' + esc(dg.thrombusSiteText || '—') + '</small></div>' +
        '<div class="kv-item"><span>最新安全防线指标</span><strong>PLT ' + (plt ? fmtNum(plt.value, 0) : '待补') + ' · CrCl ' + (crcl ? fmtNum(crcl.value, 1) : '待补') + '</strong><small>SpO₂ ' + (spo2 ? fmtNum(spo2.value, 1) + '%' : '待补') + ' · HR ' + (hr ? fmtNum(hr.value, 0) + ' bpm' : '待补') + ' · 出血 ' + (bleed ? bleed.value + ' 级' : '待补') + '</small></div>' +
      '</div>' +
      '<div class="er-block"><strong>当前抗凝与核心在用药物</strong><p>' + esc(meds.map(function (m) { return m.name + '（' + (m.schedule || '') + '）' }).join('；') || '暂未登记在用药物') + '</p></div>' +
      '<div class="er-block"><strong>主诊医生行动计划原话</strong><p>' + esc(prof.actionPlan || '暂未登记医生行动计划原话') + '</p></div>' +
      '<div class="er-block"><strong>🏠❤️ 首选送医与急诊对接（TOP 1）</strong>' +
        (primaries.length
          ? '<ul>' + primaries.map(function (h) {
              return '<li><span class="tag ok">' + esc(groupLabelOf(h.group)) + '</span> <strong>' + esc(h.name) + '</strong> · ' + esc(h.dept || '') + ' · ' + esc(h.doctor || '') + ' · <b>' + esc(h.phone || '') + '</b>' + (h.capabilityVerified ? ' <span class="tag ok">✓ 已核能力</span>' : ' <span class="tag warn">⚠️ 未核能力</span>') + '</li>'
            }).join('') + '</ul>'
          : '<p class="muted">暂未设置首选送医医院，请前往「资料与报告 → 应急医院和医生」配置。</p>') +
      '</div>' +
    '</div>'

    openDialog('🚑 急诊医生 30 秒接手卡', bodyHtml, function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(plainSummary).then(function () {
          showToast('已复制 30 秒急诊交接摘要到剪贴板')
        }).catch(function () {
          showToast('已展示急诊接手卡')
        })
      } else {
        showToast('已展示急诊接手卡')
      }
    }, '复制 30 秒交接摘要')
  }

  function saveUnifiedScoreData(prof, inp) {
    var today = data().TODAY || '2026-11-27'
    var evalDate = inp.date || today
    var crclRes = computeUnifiedScores(inp).wellsCrcl.crcl
    var candidates = [
      { metricKey: 'PLT', value: inp.plt },
      { metricKey: 'HB', value: inp.hb },
      { metricKey: 'RESTING_HR', value: inp.heartRate },
      { metricKey: 'SPO2_PCT', value: inp.spo2Pct },
      { metricKey: 'SERUM_CREATININE', value: inp.crUmol },
      { metricKey: 'CRCL_CG', value: crclRes != null ? Number(crclRes.toFixed(1)) : null }
    ]
    var labsToSave = []
    candidates.forEach(function (c) {
      var n = numOrNull(c.value)
      if (n != null) labsToSave.push({ metricKey: c.metricKey, value: n, date: evalDate, carePhase: '评分试算联动', method: '统一评分录入', org: '患者自录' })
    })
    var savedCopy = Object.assign({}, inp)
    state.scoreDraft = savedCopy
    state.scoreSynced = true
    persistRecord('unified_score', { inputs: savedCopy, labsToSave: labsToSave }, function (p) {
      p.scoreInputs = Object.assign({}, savedCopy)
      if (labsToSave.length) {
        p.labs = (p.labs || []).concat(labsToSave.map(function (l) {
          var d = defOf(l.metricKey)
          return { metricKey: l.metricKey, date: l.date, value: l.value, unit: d ? d.unit : '', carePhase: l.carePhase, method: l.method, org: l.org }
        }))
      }
    })
  }

  function persistRecord(kind, payload, localApply) {
    var prof = currentProfile()
    localApply(prof)
    render()
    if (window.VTE_LIVE_API) {
      fetch((window.VTE_API_BASE || '') + '/api/records', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind: kind, profileKey: prof.id, payload: payload })
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status)
        showToast('已写入本机 SQLite 数据库')
      }).catch(function () {
        showToast('已在当前页面更新（离线演示态）')
      })
    } else {
      showToast('已保存至当前演示档案')
    }
  }

  function handleAction(act, el) {
    var prof = currentProfile()
    var today = data().TODAY || '2026-11-27'

    if (act === 'go-page') {
      var to = el.getAttribute('data-to')
      if (to) { state.page = to; render() }
      return
    }
    if (act === 'draft-visit') { postDraftToAgent(buildVisitDraft(prof)); return }
    if (act === 'open-er-card') { openErCardModal(prof); return }
    if (act === 'jump-hospitals') {
      var grp = el.getAttribute('data-group') || 'all'
      state.hospGroupFilter = grp
      state.page = 'records'
      state.sub.records = 'hospitals'
      render()
      return
    }
    if (act === 'filter-hosp-group') {
      state.hospGroupFilter = el.getAttribute('data-group') || 'all'
      render()
      return
    }
    if (act === 'score-mode') {
      state.scoreMode = el.getAttribute('data-mode') === 'voice' ? 'voice' : 'manual'
      render()
      return
    }
    if (act === 'fill-voice-score-demo') {
      state.voiceDraftText = '64岁男性胃癌，血小板 36，Hb 94，WBC 11.8，BMI 21.5，心率 114，收缩压 96，SpO2 89，肌酐 118，体重 58，单侧下肢肿胀，近期卧床。'
      render()
      return
    }
    if (act === 'parse-save-voice-score') {
      var vEl = $('#voice-score-input')
      var vTxt = vEl ? vEl.value : state.voiceDraftText
      if (!String(vTxt || '').trim()) { showToast('请先输入或填入急诊口述摘要'); return }
      state.voiceDraftText = vTxt
      var parsed = parseVoiceScoreText(vTxt, activeScoreInputs(prof))
      saveUnifiedScoreData(prof, parsed)
      return
    }
    if (act === 'save-unified-score') {
      saveUnifiedScoreData(prof, activeScoreInputs(prof))
      return
    }
    if (act === 'reset-unified-score') {
      state.scoreDraft = defaultScoreInputs(prof)
      state.scoreSynced = true
      render()
      showToast('已恢复档案已存评分输入')
      return
    }
    if (act === 'toggle-hosp-verify') {
      var hid = el.getAttribute('data-hosp-id')
      var hs = ensureEmergencyHospitals(prof)
      for (var hi = 0; hi < hs.length; hi++) {
        if (hs[hi].id === hid) hs[hi].capabilityVerified = Boolean(el.checked)
      }
      persistRecord('emergency_hospitals', { hospitals: hs }, function () {})
      return
    }
    if (act === 'set-hosp-primary') {
      var pid = el.getAttribute('data-hosp-id')
      var list = ensureEmergencyHospitals(prof)
      var target = null
      for (var pi = 0; pi < list.length; pi++) if (list[pi].id === pid) target = list[pi]
      if (!target) return
      if (!target.capabilityVerified) {
        showToast('请先勾选「🔒 防送错医院救治能力强制打勾门禁」再设为首选送医！')
        return
      }
      var sameGroup = list.filter(function (h) { return h.group === target.group && h.id !== target.id })
        .sort(function (a, b) { return Number(a.rank || 99) - Number(b.rank || 99) })
      target.rank = 1
      sameGroup.forEach(function (h, idx) { h.rank = idx + 2 })
      persistRecord('emergency_hospitals', { hospitals: list }, function () {})
      return
    }
    if (act === 'move-hosp-up' || act === 'move-hosp-down') {
      var mid = el.getAttribute('data-hosp-id')
      var allH = ensureEmergencyHospitals(prof)
      var curH = null
      for (var mi = 0; mi < allH.length; mi++) if (allH[mi].id === mid) curH = allH[mi]
      if (!curH) return
      var grpList = allH.filter(function (h) { return h.group === curH.group })
        .sort(function (a, b) { return Number(a.rank || 99) - Number(b.rank || 99) })
      var pos = grpList.indexOf(curH)
      var swapPos = act === 'move-hosp-up' ? pos - 1 : pos + 1
      if (swapPos < 0 || swapPos >= grpList.length) return
      var tmp = grpList[pos]
      grpList[pos] = grpList[swapPos]
      grpList[swapPos] = tmp
      grpList.forEach(function (h, idx) { h.rank = idx + 1 })
      persistRecord('emergency_hospitals', { hospitals: allH }, function () {})
      return
    }
    if (act === 'del-emerg-hospital') {
      var did = el.getAttribute('data-hosp-id')
      var hsDel = ensureEmergencyHospitals(prof)
      var delItem = null
      var nextList = hsDel.filter(function (h) {
        if (h.id === did) { delItem = h; return false }
        return true
      })
      prof.emergencyHospitals = nextList
      if (delItem) normalizeGroupRanks(prof, delItem.group)
      persistRecord('emergency_hospitals', { hospitals: prof.emergencyHospitals }, function () {})
      return
    }
    if (act === 'add-emerg-hospital' || act === 'edit-emerg-hospital') {
      var isEdit = act === 'edit-emerg-hospital'
      var editId = isEdit ? el.getAttribute('data-hosp-id') : ''
      var existing = null
      if (isEdit) {
        var curList = ensureEmergencyHospitals(prof)
        for (var ei = 0; ei < curList.length; ei++) if (curList[ei].id === editId) existing = curList[ei]
      }
      var initGrp = existing ? existing.group : (state.hospGroupFilter !== 'all' ? state.hospGroupFilter : 'pe_er_icu')
      var grpOpts = emergencyHospitalGroups().map(function (g) {
        return '<option value="' + esc(g.key) + '"' + (g.key === initGrp ? ' selected' : '') + '>' + esc(g.label) + '</option>'
      }).join('')
      openDialog(isEdit ? '编辑应急医院与医生' : '新增应急医院与医生',
        '<label class="fld"><span>救治路径分组 *</span><select name="group">' + grpOpts + '</select></label>' +
        '<label class="fld"><span>医院名称 *</span><input name="name" required value="' + esc(existing ? existing.name : '') + '" placeholder="如：示范中心医院（急诊抢救区）"></label>' +
        '<label class="fld"><span>接诊科室</span><input name="dept" value="' + esc(existing ? existing.dept : '') + '" placeholder="如：急诊科 / 呼吸重症医学科"></label>' +
        '<label class="fld"><span>对接医生/团队</span><input name="doctor" value="' + esc(existing ? existing.doctor : '') + '" placeholder="如：李志远 主任"></label>' +
        '<label class="fld"><span>急诊/联络电话</span><input name="phone" value="' + esc(existing ? existing.phone : '') + '" placeholder="如：010-80001201"></label>' +
        '<label class="fld"><span>距家距离 (km)</span><input name="distanceKm" type="number" step="0.1" value="' + esc(existing && existing.distanceKm != null ? existing.distanceKm : '') + '" placeholder="如：3.4"></label>' +
        '<label class="fld"><span>救治能力与绿色通道备注</span><input name="note" value="' + esc(existing ? existing.note : '') + '" placeholder="如：24h CTPA + 溶栓绿色通道"></label>' +
        '<label class="chk-pill"><input type="checkbox" name="capabilityVerified" value="1"' + (existing && existing.capabilityVerified ? ' checked' : '') + '><span>🔒 已核实该院具备对应救治能力（防送错医院门禁）</span></label>',
        function (v) {
          var hsList = ensureEmergencyHospitals(prof)
          if (isEdit && existing) {
            var oldGrp = existing.group
            existing.group = v.group
            existing.name = v.name.trim()
            existing.dept = v.dept || ''
            existing.doctor = v.doctor || ''
            existing.phone = v.phone || ''
            existing.distanceKm = v.distanceKm !== '' ? Number(v.distanceKm) : null
            existing.note = v.note || ''
            existing.capabilityVerified = Boolean(v.capabilityVerified)
            if (oldGrp !== v.group) {
              normalizeGroupRanks(prof, oldGrp)
              existing.rank = hsList.filter(function (h) { return h.group === v.group }).length
            }
          } else {
            var newRank = hsList.filter(function (h) { return h.group === v.group }).length + 1
            hsList.push({
              id: 'eh-' + Date.now().toString(36),
              group: v.group,
              rank: newRank,
              name: v.name.trim(),
              dept: v.dept || '',
              doctor: v.doctor || '',
              phone: v.phone || '',
              distanceKm: v.distanceKm !== '' ? Number(v.distanceKm) : null,
              capabilityVerified: Boolean(v.capabilityVerified),
              note: v.note || ''
            })
          }
          normalizeGroupRanks(prof, v.group)
          persistRecord('emergency_hospitals', { hospitals: hsList }, function () {})
        })
      return
    }

    if (act === 'create-subject') {
      openDialog('新建患者档案',
        '<label class="fld"><span>患者称呼/姓名 *</span><input name="name" required placeholder="如：王明"></label>' +
        '<label class="fld"><span>年龄（岁）</span><input name="ageYears" type="number" min="18" max="100" placeholder="如：58"></label>' +
        '<label class="fld"><span>简要血栓与原发瘤标签</span><input name="tag" placeholder="如：胃癌 · 近端 DVT / 肺癌 · 输液港 CRT"></label>' +
        '<label class="fld"><span>抗凝随访起点日期</span><input name="anchorDate" type="date" value="' + today + '"></label>',
        function (v) {
          var newId = 'vte-' + Date.now().toString(36)
          var newProf = {
            id: newId, name: v.name.trim(), ageYears: v.ageYears ? Number(v.ageYears) : null, isDemo: false,
            tag: v.tag || '新建肿瘤相关 VTE 随访档案', headline: v.name.trim() + ' 的本机抗凝随访档案，可陆续录入 VTE 分型原话、血小板与出血防线及 9 组指标。',
            anchorDate: v.anchorDate || today, anchorLabel: '建档起点', dashKeys: ['D_DIMER', 'PLT', 'RECANALIZATION_GRADE', 'BLEEDING_GRADE'],
            vteRecord: {}, vesselAssessments: [], treatments: [], labs: [], bleedingPltLogs: [], peCardiopulmLogs: [], renalDdiLogs: [], crtPtsLogs: [], meds: [], visitPrep: [], feelings: [], reports: [], docs: [], hospitals: [], emergencyHospitals: [], scoreInputs: null, savedTrials: []
          }
          data().profiles.push(newProf)
          state.profileId = newId
          render()
          if (window.VTE_LIVE_API) {
            fetch((window.VTE_API_BASE || '') + '/api/subjects', {
              method: 'POST', headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ profileKey: newId, name: newProf.name, ageYears: newProf.ageYears, tag: newProf.tag, anchorDate: newProf.anchorDate })
            }).then(function () { showToast('新患者档案已持久化至本机 SQLite') }).catch(function () {})
          } else { showToast('已新建患者档案：' + newProf.name) }
        })
      return
    }

    if (act === 'add-lab') {
      var cat = el.getAttribute('data-cat') || ''
      var opts = metricDefs().filter(function (d) { return !cat || d.category === cat }).map(function (d) {
        return '<option value="' + esc(d.key) + '">' + esc(shortTitleOf(d)) + '（' + esc(d.unit) + '）</option>'
      }).join('')
      openDialog('登记随访指标测量值',
        '<label class="fld"><span>选择指标 *</span><select name="metricKey">' + opts + '</select></label>' +
        '<label class="fld"><span>测量日期 *</span><input name="date" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>测量数值 *</span><input name="value" type="number" step="any" required placeholder="输入客观数值"></label>' +
        '<label class="fld"><span>随访阶段</span><input name="carePhase" placeholder="如：抗凝第4周 / 满4月复查"></label>' +
        '<label class="fld"><span>检查机构/备注</span><input name="note" placeholder="选填"></label>',
        function (v) {
          var d = defOf(v.metricKey)
          var rec = { metricKey: v.metricKey, date: v.date || today, value: Number(v.value), unit: d ? d.unit : '', carePhase: v.carePhase || '随访期', method: '手工登记', org: '患者自录', note: v.note || '' }
          persistRecord('lab', rec, function (p) { p.labs = (p.labs || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-treatment') {
      openDialog('记录新抗凝/滤器事件（同步显示于一图秀泳道）',
        '<label class="fld"><span>方案类别 *</span><select name="courseKind">' +
          '<option value="lmwh_enoxaparin_dalteparin">低分子肝素（LMWH：依诺肝素 / 达肝素）</option>' +
          '<option value="doac_apixaban_edoxaban_rivaroxaban">直接口服抗凝药（DOACs：阿哌沙班 / 艾多沙班 / 利伐沙班）</option>' +
          '<option value="thrombocytopenia_stepdown_protocol">血小板减少（&lt;50×10⁹/L）阶梯减量 / 暂停防线</option>' +
          '<option value="crt_keep_catheter_anticoag">输液港 / PICC 相关性血栓（CRT）保留导管抗凝</option>' +
          '<option value="retrievable_ivcf_filter_bridge">可回收下腔静脉滤器（IVCF）置入过渡与取出</option>' +
          '<option value="other">其他抗凝/支持事件</option>' +
        '</select></label>' +
        '<label class="fld"><span>简短标题（用于泳道展示）*</span><input name="title" required placeholder="如：艾多沙班 30mg qd / 依诺肝素减半"></label>' +
        '<label class="fld"><span>完整方案原话</span><textarea name="regimenText" rows="2" placeholder="抗凝药物剂量、CrCl/PLT 核对或滤器取出计划原话"></textarea></label>' +
        '<label class="fld"><span>开始日期 *</span><input name="startDate" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>结束日期（进行中可留空）</span><input name="endDate" type="date"></label>' +
        '<label class="fld"><span>关键防护/再通备注</span><input name="cumulativeNote" placeholder="如：抗 Xa 峰值 0.72 / 保港四条件满足"></label>',
        function (v) {
          var rec = { courseKind: v.courseKind, title: v.title.trim(), regimenText: v.regimenText || '', startDate: v.startDate || today, endDate: v.endDate || null, cumulativeNote: v.cumulativeNote || '', statusText: v.endDate ? '已完成' : '进行中', org: '自录' }
          persistRecord('treatment', rec, function (p) { p.treatments = (p.treatments || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-bleeding-plt') {
      openDialog('登记血小板（<50 防线）与 ISTH 出血日志',
        '<label class="fld"><span>日期 *</span><input name="loggedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>血小板计数 PLT (×10⁹/L)</span><input name="pltVal" type="number" step="1"></label>' +
        '<label class="fld"><span>血红蛋白 Hb (g/L)</span><input name="hbVal" type="number" step="1"></label>' +
        '<label class="fld"><span>ISTH 出血分级（0–3 级）</span><input name="bleedingGrade" type="number" min="0" max="3" value="0"></label>' +
        '<label class="fld"><span>抗 Xa 活性峰值 (IU/mL)</span><input name="antiXaVal" type="number" step="0.01"></label>' +
        '<label class="fld"><span>抗凝减量/暂停/恢复医嘱原话</span><input name="stepdownActionNote"></label>' +
        '<label class="fld"><span>升板支持（海曲泊帕/rhTPO）</span><input name="tpoSupportNote"></label>',
        function (v) {
          var rec = { loggedOn: v.loggedOn || today, pltVal: v.pltVal !== '' ? Number(v.pltVal) : null, hbVal: v.hbVal !== '' ? Number(v.hbVal) : null, bleedingGrade: v.bleedingGrade !== '' ? Number(v.bleedingGrade) : 0, antiXaVal: v.antiXaVal !== '' ? Number(v.antiXaVal) : null, stepdownActionNote: v.stepdownActionNote || '', tpoSupportNote: v.tpoSupportNote || '', org: '患者自录' }
          persistRecord('bleeding_plt', rec, function (p) { p.bleedingPltLogs = [rec].concat(p.bleedingPltLogs || []) })
        })
      return
    }

    if (act === 'add-pe-cardiopulm') {
      openDialog('登记肺栓塞心肺氧合与 sPESI 监护',
        '<label class="fld"><span>日期 *</span><input name="loggedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>指脉氧 SpO₂ (%)</span><input name="spo2Pct" type="number" step="0.1"></label>' +
        '<label class="fld"><span>静息心率 (bpm)</span><input name="restingHr" type="number" step="1"></label>' +
        '<label class="fld"><span>NT-proBNP (pg/mL)</span><input name="ntProbnpVal" type="number" step="1"></label>' +
        '<label class="fld"><span>高敏肌钙蛋白 cTnI (ng/mL)</span><input name="ctniVal" type="number" step="0.001"></label>' +
        '<label class="fld"><span>sPESI 评分与右心超声原话</span><input name="spesiNote"></label>',
        function (v) {
          var rec = { loggedOn: v.loggedOn || today, spo2Pct: v.spo2Pct !== '' ? Number(v.spo2Pct) : null, restingHr: v.restingHr !== '' ? Number(v.restingHr) : null, ntProbnpVal: v.ntProbnpVal !== '' ? Number(v.ntProbnpVal) : null, ctniVal: v.ctniVal !== '' ? Number(v.ctniVal) : null, spesiNote: v.spesiNote || '', org: '患者自录' }
          persistRecord('pe_cardiopulm', rec, function (p) { p.peCardiopulmLogs = [rec].concat(p.peCardiopulmLogs || []) })
        })
      return
    }

    if (act === 'add-renal-ddi') {
      openDialog('登记 CrCl 肾功适配与肝功/DDI 核对',
        '<label class="fld"><span>日期 *</span><input name="assessedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>当前抗凝 + 抗肿瘤方案</span><input name="regimenCycleText" required placeholder="如：艾多沙班 30mg qd / 阿哌沙班 + 奥希替尼"></label>' +
        '<label class="fld"><span>CrCl (Cockcroft-Gault, mL/min)</span><input name="crclCgMlmin" type="number" step="0.1"></label>' +
        '<label class="fld"><span>体重 (kg)</span><input name="bodyWeightKg" type="number" step="0.1"></label>' +
        '<label class="fld"><span>ALT (U/L)</span><input name="altUl" type="number" step="1"></label>' +
        '<label class="fld"><span>TBIL (μmol/L)</span><input name="tbilUmol" type="number" step="0.1"></label>' +
        '<label class="fld"><span>CYP3A4/P-gp 相互作用核对原话</span><input name="ddiCheckNote"></label>',
        function (v) {
          var rec = { assessedOn: v.assessedOn || today, regimenCycleText: v.regimenCycleText, crclCgMlmin: v.crclCgMlmin ? Number(v.crclCgMlmin) : null, bodyWeightKg: v.bodyWeightKg ? Number(v.bodyWeightKg) : null, altUl: v.altUl ? Number(v.altUl) : null, tbilUmol: v.tbilUmol ? Number(v.tbilUmol) : null, ddiCheckNote: v.ddiCheckNote || '', org: '患者自录' }
          persistRecord('renal_ddi', rec, function (p) { p.renalDdiLogs = [rec].concat(p.renalDdiLogs || []) })
        })
      return
    }

    if (act === 'add-crt-pts') {
      openDialog('登记输液港保港/滤器与 Villalta PTS 康复',
        '<label class="fld"><span>日期 *</span><input name="loggedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>Villalta 评分（0–33 分）</span><input name="villaltaScore" type="number" min="0" max="33"></label>' +
        '<label class="fld"><span>6 分钟步行距离 6MWD (m)</span><input name="sixMwdM" type="number" step="1"></label>' +
        '<label class="fld"><span>输液港/PICC 保港条件或滤器备注</span><input name="catheterKeepNote"></label>' +
        '<label class="fld"><span>弹力袜与康复步行记录</span><input name="compressionRehabNote"></label>',
        function (v) {
          var rec = { loggedOn: v.loggedOn || today, villaltaScore: v.villaltaScore !== '' ? Number(v.villaltaScore) : null, sixMwdM: v.sixMwdM !== '' ? Number(v.sixMwdM) : null, catheterKeepNote: v.catheterKeepNote || '', compressionRehabNote: v.compressionRehabNote || '' }
          persistRecord('crt_pts', rec, function (p) { p.crtPtsLogs = [rec].concat(p.crtPtsLogs || []) })
        })
      return
    }

    if (act === 'add-visit-prep') {
      openDialog('新增复诊待问问题',
        '<label class="fld"><span>问题内容 *</span><textarea name="content" rows="3" required placeholder="输入下次复诊想问肿瘤或血管外科医生的问题"></textarea></label>' +
        '<label class="fld"><span>关联来源</span><input name="sourceRef" placeholder="如：PLT <50 减量核对 / CrCl 适配 / 输液港保港"></label>',
        function (v) {
          var rec = { kind: 'question', content: v.content.trim(), sourceRef: v.sourceRef || '患者整理', addedOn: today, answeredOn: null, selectedForExport: true }
          persistRecord('visit_prep', rec, function (p) { p.visitPrep = (p.visitPrep || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-feeling') {
      openDialog('写一条私密感受（严格三出口隔离）',
        '<label class="fld"><span>主题</span><input name="topic" placeholder="如：抗凝注射瘀斑或复查超声前的心情"></label>' +
        '<label class="fld"><span>内容 *</span><textarea name="body" rows="3" required></textarea></label>',
        function (v) {
          var rec = { kind: 'feel', notedOn: today, topic: v.topic || '私密随记', body: v.body.trim(), author: '患者', private: true }
          persistRecord('feeling', rec, function (p) { p.feelings = [rec].concat(p.feelings || []) })
        })
      return
    }

    if (act === 'add-med') {
      openDialog('登记在用药物',
        '<label class="fld"><span>药物名称 *</span><input name="name" required></label>' +
        '<label class="fld"><span>医嘱用法原话</span><input name="schedule" placeholder="如：艾多沙班 30 mg qd / 阿哌沙班 2.5 mg bid"></label>' +
        '<label class="fld"><span>备注</span><input name="note"></label>',
        function (v) {
          var rec = { name: v.name.trim(), schedule: v.schedule || '', since: today, note: v.note || '' }
          persistRecord('med', rec, function (p) { p.meds = (p.meds || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-doc') {
      openDialog('登记资料原件',
        '<label class="fld"><span>文件名称 *</span><input name="name" required placeholder="如：2026-11-27_下肢静脉超声再通报告.pdf"></label>' +
        '<label class="fld"><span>资料类型</span><input name="docType" value="检查报告原件"></label>',
        function (v) {
          var rec = { name: v.name.trim(), docType: v.docType || '检查报告原件', docDate: today, state: '已登记' }
          persistRecord('doc', rec, function (p) { p.docs = [rec].concat(p.docs || []) })
        })
      return
    }

    if (act === 'add-hospital') {
      openDialog('登记就诊医院',
        '<label class="fld"><span>医院名称 *</span><input name="name" required></label>' +
        '<label class="fld"><span>科室</span><input name="dept" placeholder="如：肿瘤内科 / 血管外科 VTE 门诊"></label>' +
        '<label class="fld"><span>门诊/联络备忘</span><input name="contact"></label>',
        function (v) {
          var rec = { name: v.name.trim(), dept: v.dept || '', contact: v.contact || '' }
          prof.hospitals = (prof.hospitals || []).concat([rec])
          render()
          if (window.VTE_LIVE_API) {
            fetch((window.VTE_API_BASE || '') + '/api/hospitals', {
              method: 'POST', headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ profileKey: prof.id, name: rec.name, dept: rec.dept, contact: rec.contact })
            }).catch(function () {})
          }
          showToast('已登记就诊医院')
        })
      return
    }

    if (act === 'run-local-extract') {
      var txt = ($('#local-import-text') && $('#local-import-text').value) || ''
      if (!txt.trim()) { showToast('请先粘贴报告文本'); return }
      var found = []
      var lines = txt.split(/\r?\n/)
      var curDate = today
      lines.forEach(function (line) {
        var dm = line.match(/(\d{4}-\d{2}-\d{2})/)
        if (dm) curDate = dm[1]
        metricDefs().forEach(function (d) {
          var m = line.match(new RegExp('(?:' + d.key + '|' + shortTitleOf(d).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')\\s*[:：\\s]\\s*([+-]?\\d+(?:\\.\\d+)?)', 'i'))
          if (m) found.push({ metricCode: d.key, valueNum: Number(m[1]), unitRaw: d.unit, occurredAt: curDate, sourceText: line.trim() })
        })
      })
      state.lastImportCandidates = found
      render()
      showToast(found.length ? '本机抽取 ' + found.length + ' 条候选' : '未识别出肿瘤相关 VTE 核心指标')
    }
  }

  function render() {
    var prof = currentProfile()
    var sel = $('#profile-select')
    if (sel) {
      sel.innerHTML = (data().profiles || []).map(function (p) {
        return '<option value="' + esc(p.id) + '"' + (p.id === prof.id ? ' selected' : '') + '>' + esc(p.name) + '</option>'
      }).join('')
    }
    var meta = $('#profile-meta')
    if (meta) meta.textContent = prof.tag || ''

    var nav = $('#nav')
    if (nav) {
      nav.innerHTML = NAV_ITEMS.map(function (item) {
        return '<button type="button" class="nav-btn' + (state.page === item.key ? ' active' : '') + '" data-nav="' + item.key + '"><span>' + esc(item.label) + '</span><small>' + esc(item.sub) + '</small></button>'
      }).join('')
    }

    var curNav = NAV_ITEMS[0]
    for (var i = 0; i < NAV_ITEMS.length; i++) if (NAV_ITEMS[i].key === state.page) curNav = NAV_ITEMS[i]
    if ($('#page-title')) $('#page-title').textContent = curNav.label
    if ($('#page-sub')) $('#page-sub').textContent = curNav.sub

    var curSub = state.sub[curNav.key] || curNav.subs[0].key
    var subtabs = $('#subtabs')
    if (subtabs) {
      subtabs.innerHTML = curNav.subs.map(function (s) {
        return '<button type="button" role="tab" class="subtab' + (curSub === s.key ? ' active' : '') + '" aria-selected="' + (curSub === s.key ? 'true' : 'false') + '" data-sub="' + s.key + '">' + esc(s.label) + '</button>'
      }).join('')
    }

    var main = $('#main')
    if (main) {
      if (state.page === 'dashboard') main.innerHTML = renderDashboard(prof, curSub)
      else if (state.page === 'metrics') main.innerHTML = renderMetrics(prof, curSub)
      else if (state.page === 'timeline') main.innerHTML = renderTimeline(prof, curSub)
      else if (state.page === 'treatment') main.innerHTML = renderTreatment(prof, curSub)
      else if (state.page === 'care') main.innerHTML = renderCare(prof, curSub)
      else if (state.page === 'trials') main.innerHTML = renderTrials(prof, curSub)
      else if (state.page === 'records') main.innerHTML = renderRecords(prof, curSub)
      else if (state.page === 'visits') main.innerHTML = renderVisits(prof, curSub)
    }
  }

  function bindEvents() {
    document.addEventListener('click', function (ev) {
      var navBtn = ev.target.closest('[data-nav]')
      if (navBtn) { state.page = navBtn.getAttribute('data-nav'); render(); return }

      var subBtn = ev.target.closest('[data-sub]')
      if (subBtn) { state.sub[state.page] = subBtn.getAttribute('data-sub'); render(); return }

      var flipCard = ev.target.closest('[data-flip]')
      if (flipCard) {
        var k = flipCard.getAttribute('data-flip')
        state.flipped[k] = !state.flipped[k]
        flipCard.classList.toggle('flipped', state.flipped[k])
        return
      }

      var dot = ev.target.closest('[data-pin-metric]')
      if (dot) {
        var mk = dot.getAttribute('data-pin-metric'), idx = Number(dot.getAttribute('data-pin-idx'))
        var def = defOf(mk), rows = labsFor(currentProfile(), mk, state.range)
        if (def && rows[idx]) {
          state.pinnedPoint = { title: shortTitleOf(def), date: rows[idx].date, value: fmtNum(rows[idx].value, def.decimals), unit: def.unit, org: rows[idx].org }
          render()
        }
        return
      }

      var actBtn = ev.target.closest('[data-action]')
      if (actBtn) { handleAction(actBtn.getAttribute('data-action'), actBtn); return }
    })

    function syncUnifiedScoreFromForm(formEl) {
      var prof = currentProfile()
      var draft = Object.assign({}, activeScoreInputs(prof))
      var fd = new FormData(formEl)
      fd.forEach(function (v, k) { draft[k] = v })
      state.scoreDraft = draft
      state.scoreSynced = false
      var area = $('#score-live-area')
      if (area) area.innerHTML = renderScoreLiveArea(draft)
      var badge = $('#score-live-badge')
      if (badge) {
        badge.className = 'tag warn'
        badge.textContent = '⚡ 实时试算中（未保存）'
      }
    }

    document.addEventListener('change', function (ev) {
      var t = ev.target
      if (t.form && t.form.id === 'unified-score-form') {
        syncUnifiedScoreFromForm(t.form)
        return
      }
      if (t.id === 'profile-select') {
        state.profileId = t.value
        var prof = currentProfile()
        state.sel = (prof.dashKeys && prof.dashKeys.length) ? prof.dashKeys.slice() : ['D_DIMER', 'PLT', 'RECANALIZATION_GRADE', 'BLEEDING_GRADE']
        state.pinnedPoint = null
        state.scoreDraft = null
        state.scoreSynced = true
        render()
      } else if (t.id === 'chart-range') {
        state.range = t.value; render()
      } else if (t.id === 'toggle-episodes') {
        state.showEpisodes = t.checked; render()
      } else if (t.hasAttribute('data-pick-metric')) {
        var k = t.getAttribute('data-pick-metric')
        var idx = state.sel.indexOf(k)
        if (t.checked && idx < 0) state.sel.push(k)
        if (!t.checked && idx >= 0) state.sel.splice(idx, 1)
        render()
      } else if (t.id === 'trial-type') { state.trialPrefs.type = t.value; render()
      } else if (t.id === 'trial-region') { state.trialPrefs.region = t.value; render()
      } else if (t.id === 'trial-subtype') { state.trialPrefs.subtype = t.value; render() }
    })

    document.addEventListener('input', function (ev) {
      var t = ev.target
      if (t.form && t.form.id === 'unified-score-form') {
        syncUnifiedScoreFromForm(t.form)
        return
      }
      if (t.id === 'voice-score-input') {
        state.voiceDraftText = t.value
        return
      }
      if (t.id === 'trial-kw') { state.trialPrefs.keyword = t.value; render() }
    })

    document.addEventListener('dragstart', function (ev) {
      var card = ev.target.closest('[data-drag-hosp]')
      if (!card) return
      state.dragHospId = card.getAttribute('data-drag-hosp')
      if (ev.dataTransfer) {
        ev.dataTransfer.effectAllowed = 'move'
        ev.dataTransfer.setData('text/plain', state.dragHospId)
      }
    })

    document.addEventListener('dragover', function (ev) {
      var card = ev.target.closest('[data-drag-hosp]')
      if (!card || !state.dragHospId) return
      ev.preventDefault()
    })

    document.addEventListener('drop', function (ev) {
      var card = ev.target.closest('[data-drag-hosp]')
      if (!card || !state.dragHospId) return
      ev.preventDefault()
      var targetId = card.getAttribute('data-drag-hosp')
      var srcId = state.dragHospId
      state.dragHospId = null
      if (!srcId || !targetId || srcId === targetId) return
      var prof = currentProfile()
      var allH = ensureEmergencyHospitals(prof)
      var srcH = null, dstH = null
      for (var i = 0; i < allH.length; i++) {
        if (allH[i].id === srcId) srcH = allH[i]
        if (allH[i].id === targetId) dstH = allH[i]
      }
      if (!srcH || !dstH || srcH.group !== dstH.group) {
        showToast('仅支持同一救治分组内拖拽调整 TOP 1-3 顺序')
        return
      }
      var grpList = allH.filter(function (h) { return h.group === srcH.group })
        .sort(function (a, b) { return Number(a.rank || 99) - Number(b.rank || 99) })
      var fromIdx = grpList.indexOf(srcH)
      var toIdx = grpList.indexOf(dstH)
      if (fromIdx < 0 || toIdx < 0) return
      grpList.splice(toIdx, 0, grpList.splice(fromIdx, 1)[0])
      grpList.forEach(function (h, idx) { h.rank = idx + 1 })
      persistRecord('emergency_hospitals', { hospitals: allH }, function () {})
    })

    if ($('#btn-theme')) $('#btn-theme').onclick = function () {
      state.themeIdx = (state.themeIdx + 1) % THEMES.length
      document.documentElement.setAttribute('data-theme', THEMES[state.themeIdx])
    }
    if ($('#btn-font')) $('#btn-font').onclick = function () {
      state.largeFont = !state.largeFont
      document.documentElement.classList.toggle('large-font', state.largeFont)
    }
    if ($('#btn-menu')) $('#btn-menu').onclick = function () {
      var sb = $('#sidebar'); if (sb) sb.classList.toggle('open')
    }
    if ($('#agent-toggle')) $('#agent-toggle').onclick = function () {
      var p = $('#agent-pane'); if (p) p.classList.toggle('collapsed')
    }
    if ($('#btn-agent-close')) $('#btn-agent-close').onclick = function () {
      var p = $('#agent-pane'); if (p) p.classList.add('collapsed')
    }
    if ($('#btn-agent-send')) $('#btn-agent-send').onclick = function () {
      var inp = $('#agent-input'), body = $('#agent-body')
      if (!inp || !body || !inp.value.trim()) return
      var txt = inp.value.trim()
      body.innerHTML += '<div class="agent-msg user">' + esc(txt) + '</div>' +
        '<div class="agent-msg bot">（演示模式）已收到脱敏复诊草稿；在 DSH Desktop 宿主态中，右侧将直接承接原生 AI 对话引擎。</div>'
      inp.value = ''
      body.scrollTop = body.scrollHeight
    }
    if ($('#dialog-close')) $('#dialog-close').onclick = function () { $('#dialog').close() }
    if ($('#dialog-cancel')) $('#dialog-cancel').onclick = function () { $('#dialog').close() }
  }

  window.VTE_APP = {
    info: APP_INFO,
    state: state,
    render: render
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindEvents()
    render()
  })
})()


/* ── 开发版/宿主态数据源（scripts/migrate-public.mjs 注入点；原型无此块）── */
;(function () {
  var apiBase = "__API_BASE__"
  if (location.protocol === 'file:') return
  if (window.parent !== window) {
    var dieIds = ['agent-pane', 'agent-splitter', 'agent-toggle']
    for (var i = 0; i < dieIds.length; i++) {
      var dead = document.getElementById(dieIds[i])
      if (dead && dead.parentNode) dead.parentNode.removeChild(dead)
    }
  }
  window.VTE_API_BASE = apiBase
  fetch(apiBase + '/api/bootstrap').then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return r.json()
  }).then(function (b) {
    if (!b || !Array.isArray(b.profiles) || !b.profiles.length || b.TODAY == null) throw new Error('bootstrap 形状不符')
    window.VTE_LIVE_API = true
    window.DEMO_DATA.TODAY = b.TODAY
    window.DEMO_DATA.profiles = b.profiles
    if (Array.isArray(b.METRIC_DEFS) && b.METRIC_DEFS.length) window.DEMO_DATA.METRIC_DEFS = b.METRIC_DEFS
    if (Array.isArray(b.METRIC_GROUPS) && b.METRIC_GROUPS.length) window.DEMO_DATA.METRIC_GROUPS = b.METRIC_GROUPS
    var app = window.VTE_APP
    if (app && app.render) {
      app.state.profileId = b.profiles[0].id
      app.render()
    }
  }).catch(function (e) {
    console.warn('[vtepal] bootstrap 不可用，继续使用演示数据：', String((e && e.message) || e))
  })
  fetch(apiBase + '/api/trials').then(function (r) {
    return r.ok ? r.json() : null
  }).then(function (t) {
    if (t && Array.isArray(t.records) && t.records.length && window.VTE_APP) {
      window.VTE_APP.state.trialRecords = t.records
      if (t.total) window.VTE_APP.state.trialSnapshotTotal = t.total
      if (window.VTE_APP.state.page === 'trials') window.VTE_APP.render()
    }
  }).catch(function () {})
})()
