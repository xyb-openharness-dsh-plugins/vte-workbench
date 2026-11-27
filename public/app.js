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
    { key: 'treatment', label: '抗凝与血栓分型', sub: 'DVT/PE/CRT原话与方案', subs: [{ key: 'regimen_plan', label: '抗凝与滤器历程' }, { key: 'diagnosis', label: 'VTE 分型与 Khorana/sPESI 原话' }, { key: 'vessel_milestones', label: '血管超声再通与周径里程碑' }] },
    { key: 'care', label: '安全专护', sub: 'PLT<50/出血/肺栓塞/CrCl/保港', subs: [{ key: 'bleeding_plt', label: '血小板 <50 与 ISTH 出血防线' }, { key: 'pe_cardiopulm', label: '肺栓塞 sPESI 与右心负荷' }, { key: 'renal_ddi', label: 'CrCl 肾功适配与肝功/DDI' }, { key: 'crt_pts', label: '输液港保港/滤器与 Villalta PTS' }] },
    { key: 'trials', label: '临床研究', sub: 'CAT/VTE 精准粗筛', subs: [{ key: 'match', label: '临床研究粗筛对照' }, { key: 'saved', label: '已收藏待问' }] },
    { key: 'records', label: '资料与报告', sub: '超声/CTPA/用药/解析', subs: [{ key: 'docs', label: '报告与原件' }, { key: 'meds', label: '在用药物' }, { key: 'hospitals', label: '就诊医院' }, { key: 'import', label: '本机文本抽取' }] },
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
    lastImportCandidates: []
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

  function renderTreatment(prof, sub) {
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

  function renderCare(prof, sub) {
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

  function renderRecords(prof, sub) {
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

  function openDialog(title, bodyHtml, onSubmit) {
    var dlg = $('#dialog'), t = $('#dialog-title'), b = $('#dialog-body'), form = $('#dialog-form')
    if (!dlg || !form) return
    t.textContent = title
    b.innerHTML = bodyHtml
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
            vteRecord: {}, vesselAssessments: [], treatments: [], labs: [], bleedingPltLogs: [], peCardiopulmLogs: [], renalDdiLogs: [], crtPtsLogs: [], meds: [], visitPrep: [], feelings: [], reports: [], docs: [], hospitals: [], savedTrials: []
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

    document.addEventListener('change', function (ev) {
      var t = ev.target
      if (t.id === 'profile-select') {
        state.profileId = t.value
        var prof = currentProfile()
        state.sel = (prof.dashKeys && prof.dashKeys.length) ? prof.dashKeys.slice() : ['D_DIMER', 'PLT', 'RECANALIZATION_GRADE', 'BLEEDING_GRADE']
        state.pinnedPoint = null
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
      if (ev.target.id === 'trial-kw') { state.trialPrefs.keyword = ev.target.value; render() }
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
