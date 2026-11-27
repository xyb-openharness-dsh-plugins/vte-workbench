/* 35 号 · 肿瘤相关静脉血栓栓塞症临床试验粗筛纯函数（小栓宝 VtePal · 仅展示层计算）
 * 红线约束：
 *   1. 判据只来自快照真实字段（title/conditions/studyType/overallStatus/hasChinaSite/healthyVolunteers）；未结构化项标 '?' 不进已对照分母；
 *   2. 可对照项不足 2 条不出百分数（pct = null，归入「需补充信息」）；
 *   3. 待确认（'?'）按 0 符合计，不进已对照分母；
 *   4. 受试人群红线：健康人群 / 预防性疫苗试验一律判「硬性条件不满足」（pct: 0）；
 *   5. 符合度 pct 只在展示层计算，不写判读列、不称"入选资格"或"疗效预测"；
 *   6. 登记状态一律标注「未核实，以官方登记页与主诊医生为准 · 快照 2026-11-27」。
 */
;(function (global) {
  'use strict'

  var RELEVANT = /venous\s+thromboembol|deep\s+vein\s+thrombos|pulmonary\s+embol|catheter[-\s]?related\s+thrombos|cancer[-\s]?associated\s+thrombos|splanchnic\s+vein\s+thrombos|portal\s+vein\s+thrombos|\bvte\b|\bdvt\b|\bcrt\b|spesi|khorana|villalta|post[-\s]?thrombotic|apixaban|edoxaban|rivaroxaban|enoxaparin|dalteparin|low[-\s]?molecular[-\s]?weight\s+heparin|\blmwh\b|\bdoacs?\b|abelacimab|factor\s+xi|vena\s+cava\s+filter|\bivcf\b|静脉血栓|深静脉血栓|肺栓塞|肺血栓栓塞|导管相关.*血栓|输液港.*血栓|门静脉血栓|内脏静脉血栓|血栓后综合征|阿哌沙班|艾多沙班|利伐沙班|依诺肝素|达肝素|低分子肝素|阿贝西单抗|腔静脉滤器/i

  function items(facts, prefs) {
    var out = []
    var title = String((facts && (facts.fullTitle || facts.title)) || '')
    var conds = Array.isArray(facts && facts.conditions) ? facts.conditions.join(' / ') : String((facts && facts.conditions) || '')
    var haystack = title + ' ' + conds
    var rawType = String((facts && (facts.rawStudyType || facts.studyType)) || '')
    var status = String((facts && (facts.overallStatus || facts.status)) || '')
    var hasChina = Boolean(facts && facts.hasChinaSite)
    var prefType = prefs && prefs.type ? String(prefs.type) : 'all'
    var prefRegion = prefs && prefs.region ? String(prefs.region) : 'all'
    var prefSubtype = prefs && prefs.subtype ? String(prefs.subtype) : 'all'

    /* ① 疾病相关性（硬性条件） */
    var relOk = Boolean(facts && facts.isVteSpecific) || RELEVANT.test(haystack)
    out.push({
      state: relOk ? '✓' : '✕',
      label: '与本台疾病相关（肿瘤相关静脉血栓栓塞症 VTE：DVT / PE / 导管血栓 CRT / 内脏静脉血栓 SVT）',
      hard: true,
      got: '题目「' + (title.length > 48 ? title.slice(0, 48) + '…' : title) + '」',
      req: '登记题目或适应症字段包含 Venous Thromboembolism / DVT / PE / CRT / Apixaban / Edoxaban / LMWH / Abelacimab 相关词条'
    })

    /* ①b 受试人群红线：健康人群 / 预防性疫苗试验不是肿瘤相关 VTE 患者治疗试验 */
    var healthyPop = Boolean(facts && facts.healthyVolunteers) ||
      /healthy\s+(volunteer|participant|female|male|adult|child|subject|women|men)s?|健康(人群|志愿者|受试者)/i.test(haystack + ' ' + title)
    var prophVaccine = /vaccin|疫苗/i.test(haystack + ' ' + title) &&
      /immunogenicity|prophylactic|preventive|phase\s*1\s*healthy|免疫原性|预防性/i.test(haystack + ' ' + title) &&
      !/therapeutic|treatment of|thrombos|embolism|治疗性|血栓|栓塞/i.test(title)
    if (healthyPop || prophVaccine) {
      out.push({
        state: '✕',
        label: '受试人群为肿瘤相关静脉血栓栓塞症（VTE/DVT/PE/CRT）患者（非健康人群 / 预防性疫苗试验）',
        hard: true,
        got: '题目/入排字段提示：接受健康志愿者或属于预防性疫苗研究',
        req: '本台只对照肿瘤相关静脉血栓栓塞症患者抗凝治疗/预防/随访类研究；健康人群或预防性疫苗试验不适用已确诊患者'
      })
    }

    /* ② 研究类型偏好 */
    if (prefType !== 'all') {
      var wantInterv = prefType === 'interventional'
      var isInterv = /INTERVENTIONAL|干预|介入/i.test(rawType)
      var isObs = /OBSERVATIONAL|观察/i.test(rawType)
      var typeKnown = isInterv || isObs
      out.push({
        state: !typeKnown ? '?' : ((wantInterv && isInterv) || (!wantInterv && isObs) ? '✓' : '✕'),
        label: '研究类型与偏好一致',
        hard: false,
        got: rawType ? '快照字段 studyType：「' + rawType + '」' : '快照未填 studyType（待核原登记页）',
        req: '建档偏好：' + (wantInterv ? '干预性研究（INTERVENTIONAL）' : '观察性研究（OBSERVATIONAL）')
      })
    } else if (rawType) {
      out.push({
        state: /INTERVENTIONAL|OBSERVATIONAL|干预|观察/i.test(rawType) ? '✓' : '?',
        label: '已登记明确研究类型',
        hard: false,
        got: '快照字段 studyType：「' + rawType + '」',
        req: '登记库具备明确研究类型字段'
      })
    }

    /* ③ 地区/中国中心偏好 */
    if (prefRegion === 'china') {
      out.push({
        state: hasChina ? '✓' : '✕',
        label: '登记信息含中国/港澳台研究中心',
        hard: false,
        got: hasChina ? '快照地区字段含中国/港澳台中心（待核实地开组状态）' : '快照地区字段未见中国中心',
        req: '建档偏好：优先查看含中国/港澳台中心的登记研究'
      })
    }

    /* ④ 肿瘤相关 VTE 亚型与抗凝场景精准偏好 */
    if (prefSubtype === 'vte_dvt_pe_doac_lmwh') {
      var mDvt = /deep\s+vein|pulmonary\s+embol|\bdvt\b|\bpe\b|caravaggio|hokusai|apixaban|edoxaban|rivaroxaban|dalteparin|enoxaparin|深静脉血栓|肺栓塞|阿哌沙班|艾多沙班|利伐沙班|低分子肝素/i.test(haystack)
      out.push({
        state: mDvt ? '✓' : '?',
        label: '登记词条涉及近端/远端 DVT 或肺栓塞（PE）一线 DOACs（阿哌沙班/艾多沙班/利伐沙班）或低分子肝素（LMWH）抗凝',
        hard: false,
        got: mDvt ? '标题/适应症含 DVT/PE、DOACs 或 LMWH 抗凝相关词条' : '快照摘要未结构化标注 DVT/PE 抗凝要求，标为待确认',
        req: '档案关注近端 DVT 或 PE 一线抗凝研究，以方案原文为准'
      })
    } else if (prefSubtype === 'vte_gi_high_bleed_fxi') {
      var mGi = /gastrointestinal|genitourinary|\bgi\b|bleeding\s+risk|abelacimab|factor\s+xi|aster|magnolia|hokusai|dalteparin|胃肠|消化道|泌尿|出血风险|阿贝西单抗|因子\s*xi/i.test(haystack)
      out.push({
        state: mGi ? '✓' : '?',
        label: '登记词条涉及胃肠道/泌尿道高出血风险肿瘤抗凝或新型 XI 因子抑制剂（Abelacimab）',
        hard: false,
        got: mGi ? '标题/适应症含胃肠/泌尿高出血风险、阿贝西单抗或 XI 因子抑制相关词条' : '快照摘要未结构化标注高出血风险要求，标为待确认',
        req: '档案关注胃肠道/泌尿道高出血风险肿瘤抗凝与新型抗凝药研究'
      })
    } else if (prefSubtype === 'vte_crt_port_picc') {
      var mCrt = /catheter|port\b|picc|upper\s+extremity|\bcrt\b|导管|输液港|上肢深静脉/i.test(haystack)
      out.push({
        state: mCrt ? '✓' : '?',
        label: '登记词条涉及中心静脉导管/输液港相关性血栓（CRT）与保留导管抗凝',
        hard: false,
        got: mCrt ? '标题/适应症含 PICC/输液港 CRT 或保留导管抗凝相关词条' : '快照摘要未结构化标注 CRT 要求，标为待确认',
        req: '档案关注 PICC / 输液港相关性血栓保留导管抗凝研究，以方案原文为准'
      })
    } else if (prefSubtype === 'vte_cit_plt_ivcf_khorana') {
      var mCit = /thrombocytopen|platelet|plt|filter|ivcf|khorana|avert|prophylaxis|血小板减少|滤器|预防/i.test(haystack)
      out.push({
        state: mCit ? '✓' : '?',
        label: '登记词条涉及血小板减少（PLT <50×10⁹/L）减量抗凝、可回收下腔静脉滤器（IVCF）或 Khorana ≥2 分高危一级预防',
        hard: false,
        got: mCit ? '标题/适应症含血小板减少抗凝、滤器或 Khorana 高危预防词条' : '快照摘要未结构化标注血小板减少/滤器/预防要求，标为待确认',
        req: '档案关注伴血小板减少阶梯抗凝、可回收滤器或高危门诊预防研究'
      })
    }

    /* ⑤ 招募状态（硬口径：登记状态未核实，始终标待确认 '?' 不进分母） */
    out.push({
      state: '?',
      label: '当前招募与入排资格（待核官方登记页）',
      hard: false,
      got: '快照登记状态：' + (status || '未知') + '（登记状态一律未核实，条目无法结构化替代入排审核，标为待确认，需核方案原文 · 快照 2026-11-27）',
      req: '实时在招且符合全部原发灶出血评估、血小板/CrCl 阈值与入排标准——以 ClinicalTrials.gov 官方登记页与主诊医师核实为准'
    })

    return out
  }

  function score(itemListOrFacts, prefs) {
    var list = Array.isArray(itemListOrFacts) ? itemListOrFacts : items(itemListOrFacts || {}, prefs || {})
    var hardFail = list.some(function (i) { return i.hard && i.state === '✕' })
    var comparable = list.filter(function (i) { return i.state !== '?' })
    var unknown = list.filter(function (i) { return i.state === '?' }).length
    if (hardFail) {
      var failReason = '未满足硬性条件（疾病相关性或受试人群为肿瘤相关静脉血栓栓塞症患者）；仅作粗筛参考，登记状态未核实 · 快照 2026-11-27'
      return {
        items: list,
        pct: 0,
        ok: 0,
        matched: 0,
        m: comparable.length,
        checked: comparable.length,
        unknown: unknown,
        tier: '硬性条件不满足',
        reason: failReason,
        note: failReason
      }
    }
    if (comparable.length < 2) {
      var okLow = comparable.filter(function (i) { return i.state === '✓' }).length
      var lowReason = '可对照项不足 2 条，暂不出粗筛百分数；待确认项按 0 符合计，需核方案原文 · 快照 2026-11-27'
      return {
        items: list,
        pct: null,
        ok: okLow,
        matched: okLow,
        m: comparable.length,
        checked: comparable.length,
        unknown: unknown,
        tier: '需补充信息',
        reason: lowReason,
        note: lowReason
      }
    }
    var ok = comparable.filter(function (i) { return i.state === '✓' }).length
    var pct = Math.round((ok / comparable.length) * 100)
    var okReason = '粗筛符合度仅反映已对照字段命中比例，不是入组资格，也不代表效果；登记状态未核实 · 快照 2026-11-27'
    return {
      items: list,
      pct: pct,
      ok: ok,
      matched: ok,
      m: comparable.length,
      checked: comparable.length,
      unknown: unknown,
      tier: tierOf(pct),
      reason: okReason,
      note: okReason
    }
  }

  function tierOf(pct) {
    if (pct == null) return '需补充信息'
    if (pct >= 75) return '字段都对得上'
    if (pct >= 40) return '部分对得上'
    if (pct >= 1) return '需补充信息'
    return '硬性条件不满足'
  }

  function tierLabel(pct) {
    if (pct == null) return '需补充信息（可对照不足 2 条）'
    if (pct >= 75) return '高 · 字段都对得上'
    if (pct >= 40) return '中 · 部分对得上'
    if (pct >= 1) return '低 · 少数对得上'
    return '硬性条件不满足'
  }

  var api = {
    items: items,
    score: score,
    tier: tierOf,
    tierLabel: tierLabel,
    RELEVANT: RELEVANT
  }

  global.TRIAL_MATCH = api
  global.VteTrialMatch = api
})(typeof window !== 'undefined' ? window : globalThis)
