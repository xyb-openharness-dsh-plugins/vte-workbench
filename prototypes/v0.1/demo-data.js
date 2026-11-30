/* 小栓宝 VtePal · 肿瘤相关静脉血栓栓塞症（CAT / VTE · CX-007）演示数据（prototypes/v0.1 & SQLite 唯一同源种子）
 * 诚实声明：0 患者访谈 · 0 临床审核；以下双档案均为高度贴合 NCCN / ASCO / ISTH / ESC 指南的虚构合成随访示例。
 */
;(function (global) {
  'use strict'

  var TODAY = '2026-11-27'

  var METRIC_GROUPS = [
    { key: 'thrombus_burden_recanal', title: '1. 血栓溶解与血管超声负荷' },
    { key: 'limb_circ_edema', title: '2. 双肢对称周径差与水肿' },
    { key: 'pe_cardiopulmonary_strain', title: '3. 肺栓塞心肺氧合与右心负荷' },
    { key: 'thrombocytopenia_safety', title: '4. 肿瘤抗凝伴血小板减少防线' },
    { key: 'isth_bleeding_events', title: '5. 出血风险与 ISTH 出血事件' },
    { key: 'anticoag_pk_coag', title: '6. 抗凝药代与凝血功能' },
    { key: 'renal_crcl_dosing', title: '7. 肾小球滤过率与 DOACs/LMWH 适配' },
    { key: 'hepatic_ddi_safety', title: '8. 抗肿瘤-抗凝相互作用与肝功' },
    { key: 'pts_villalta_function', title: '9. 血栓后综合征 PTS 与活动' }
  ]

  var METRIC_DEFS = [
    /* 组 1：血栓溶解与血管超声负荷 */
    {
      key: 'THROMBUS_OCCLUSION_PCT',
      title: '超声责任静脉管腔血栓占据比例',
      shortTitle: '管腔占据比',
      category: 'thrombus_burden_recanal',
      unit: '%',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#1e5a8a',
      ctcaeTerm: 'Deep Vein Thrombosis',
      note: '<10% 为基本完全再通，≥80%–100% 为急性完全/次全闭塞；加压超声（CUS）动态追踪血栓溶解与机化。'
    },
    {
      key: 'D_DIMER',
      title: '血浆 D-二聚体定量（FEU）',
      shortTitle: 'D-二聚体',
      category: 'thrombus_burden_recanal',
      unit: 'mg/L FEU',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#2b6cb0',
      ctcaeTerm: null,
      note: '正常 <0.50 mg/L FEU；急性 VTE 显著升高，抗凝有效时呈指数级回落；若再次陡升 >2.0 警惕血栓复发。'
    },
    {
      key: 'RECANALIZATION_GRADE',
      title: '血管超声血栓再通分级（0–3 级）',
      shortTitle: '再通分级',
      category: 'thrombus_burden_recanal',
      unit: '级',
      decimals: 0,
      chartMode: 'dots',
      discrete: true,
      changeMode: 'abs',
      color: '#0f766e',
      ctcaeTerm: null,
      note: '离散散点（0–3 级）：0=完全闭塞(90–100%) · 1=轻度部分再通(<50%) · 2=显著部分再通(50–89%) · 3=完全再通(≥90%)。'
    },

    /* 组 2：双肢对称周径差与水肿 */
    {
      key: 'LIMB_CIRC_DIFF',
      title: '患侧与健侧肢体对称位置周径差',
      shortTitle: '双肢周径差',
      category: 'limb_circ_edema',
      unit: 'cm',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#b7791f',
      ctcaeTerm: 'Edema limbs',
      note: '下肢取髌下 10cm/髌上 15cm，上肢取鹰嘴上 10cm；正常 <1.0 cm，≥2.0 cm 提示显著深静脉回流受阻。'
    },
    {
      key: 'EDEMA_GRADE',
      title: '患肢水肿临床分级（0–3 级）',
      shortTitle: '水肿分级',
      category: 'limb_circ_edema',
      unit: '级',
      decimals: 0,
      chartMode: 'dots',
      discrete: true,
      changeMode: 'abs',
      color: '#d69e2e',
      ctcaeTerm: 'Edema limbs',
      note: '离散散点（0–3 级）：0=无水肿 · 1=轻度踝/手背凹陷水肿 · 2=中度小腿/上臂张力水肿 · 3=重度全肢肿胀（警惕股青肿）。'
    },

    /* 组 3：肺栓塞心肺氧合与右心负荷 */
    {
      key: 'SPO2_PCT',
      title: '静息不吸氧指脉氧饱和度（SpO₂）',
      shortTitle: '指脉氧SpO₂',
      category: 'pe_cardiopulmonary_strain',
      unit: '%',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#0b7285',
      ctcaeTerm: 'Hypoxia',
      note: '正常 95%–100%；<90% 为 sPESI 肺栓塞危重阳性项（+1 分），突发下降需即刻急诊救治。'
    },
    {
      key: 'RESTING_HR',
      title: '静息心率（sPESI 核心项）',
      shortTitle: '静息心率',
      category: 'pe_cardiopulmonary_strain',
      unit: 'bpm',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#c05621',
      ctcaeTerm: 'Sinus tachycardia',
      note: '正常 60–99 bpm；≥110 bpm 触发 sPESI 阳性（+1 分），窦性心动过速常为急性肺栓塞最早客观体征。'
    },
    {
      key: 'NT_PROBNP',
      title: 'N 末端 B 型利钠肽原（NT-proBNP）',
      shortTitle: 'NT-proBNP',
      category: 'pe_cardiopulmonary_strain',
      unit: 'pg/mL',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#9c4221',
      ctcaeTerm: null,
      note: '正常 <125 pg/mL；急性 PE 右心室后负荷骤增时 ≥600 pg/mL 提示右心室负荷过重。'
    },
    {
      key: 'CTNI_LEVEL',
      title: '高敏心肌肌钙蛋白 I（cTnI）',
      shortTitle: '肌钙蛋白cTnI',
      category: 'pe_cardiopulmonary_strain',
      unit: 'ng/mL',
      decimals: 3,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#c53030',
      ctcaeTerm: 'Troponin I increased',
      note: '正常 <0.040 ng/mL；≥0.040 ng/mL 提示右心室缺血微损伤，联合 RV/LV ≥1.0 定为中高危 PE。'
    },

    /* 组 4：肿瘤抗凝伴血小板减少防线 */
    {
      key: 'PLT',
      title: '血小板计数（<50×10⁹/L 抗凝减量/暂停窗口）',
      shortTitle: '血小板PLT',
      category: 'thrombocytopenia_safety',
      unit: '×10⁹/L',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#6b4c9a',
      ctcaeTerm: 'Platelet count decreased',
      note: '肿瘤抗凝第一生死红线：≥50 全量抗凝；25–49 暂停 DOACs 切 50% LMWH；<25 立即暂停抗凝（必要时可回收滤器过渡）。'
    },
    {
      key: 'HB',
      title: '血红蛋白浓度（隐匿失血与 Khorana 项）',
      shortTitle: '血红蛋白Hb',
      category: 'thrombocytopenia_safety',
      unit: 'g/L',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#805ad5',
      ctcaeTerm: 'Anemia',
      note: '正常 120–160 g/L；基线 <100 g/L 为 Khorana +1 分；抗凝期无故骤降 ≥20 g/L 高度提示 ISTH 大出血。'
    },

    /* 组 5：出血风险与 ISTH 出血事件 */
    {
      key: 'BLEEDING_GRADE',
      title: 'ISTH 出血事件分级（0–3 级）',
      shortTitle: 'ISTH出血分级',
      category: 'isth_bleeding_events',
      unit: '级',
      decimals: 0,
      chartMode: 'dots',
      discrete: true,
      changeMode: 'abs',
      color: '#e53e3e',
      ctcaeTerm: 'Hemorrhage',
      note: '离散散点（ISTH 0–3 级）：0=无出血 · 1=轻微出血(注射小瘀斑) · 2=CRNMB 临床相关非大出血 · 3=ISTH 大出血(Hb降≥20或关键部位)。'
    },

    /* 组 6：抗凝药代与凝血功能 */
    {
      key: 'ANTI_XA_LEVEL',
      title: '血浆抗 Xa 因子活性（LMWH/DOACs 峰值）',
      shortTitle: '抗Xa活性',
      category: 'anticoag_pk_coag',
      unit: 'IU/mL',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2f855a',
      ctcaeTerm: null,
      note: '依诺肝素全量 q12h 给药后 4h 峰值目标 0.50–1.00 IU/mL；血小板减少半量期目标 0.25–0.45 IU/mL。'
    },
    {
      key: 'APTT',
      title: '活化部分凝血活酶时间（APTT）',
      shortTitle: 'APTT',
      category: 'anticoag_pk_coag',
      unit: 's',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#38a169',
      ctcaeTerm: 'Activated partial thromboplastin time prolonged',
      note: '正常 25.0–37.0 s；使用普通肝素（UFH）静脉泵入时目标 1.5–2.5× 基线。'
    },
    {
      key: 'INR_VALUE',
      title: '凝血酶原时间国际标准化比值（INR）',
      shortTitle: 'INR比值',
      category: 'anticoag_pk_coag',
      unit: '比值',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2c7a7b',
      ctcaeTerm: 'INR increased',
      note: '未用华法林正常 0.85–1.15；DOACs 可致轻度非特异波动 1.1–1.4，不作调量依据。'
    },
    {
      key: 'FIBRINOGEN',
      title: '血浆纤维蛋白原浓度（FIB）',
      shortTitle: '纤维蛋白原',
      category: 'anticoag_pk_coag',
      unit: 'g/L',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#319795',
      ctcaeTerm: 'Fibrinogen decreased',
      note: '正常 2.00–4.00 g/L；肿瘤高凝期常 >4.5 g/L，骤降 <1.5 g/L 伴 PLT 下降警惕肿瘤相关 DIC。'
    },

    /* 组 7：肾小球滤过率与 DOACs/LMWH 适配 */
    {
      key: 'SERUM_CREATININE',
      title: '血清肌酐（SCr）',
      shortTitle: '血清肌酐',
      category: 'renal_crcl_dosing',
      unit: 'μmol/L',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#2b6cb0',
      ctcaeTerm: 'Creatinine increased',
      note: '正常 44–106 μmol/L；顺铂/奥沙利铂化疗、造影剂或脱水时重点监测。'
    },
    {
      key: 'CRCL_CG',
      title: 'Cockcroft-Gault 肌酐清除率（CrCl）',
      shortTitle: '肌酐清除率CrCl',
      category: 'renal_crcl_dosing',
      unit: 'mL/min',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#1a365d',
      ctcaeTerm: null,
      note: '抗凝法定剂量公式：30–50 mL/min 艾多沙班必须减半至 30 mg qd；<30 mL/min 禁用艾多沙班/利伐沙班，依诺肝素改 q24h。'
    },

    /* 组 8：抗肿瘤-抗凝相互作用与肝功 */
    {
      key: 'ALT',
      title: '丙氨酸氨基转移酶（ALT）',
      shortTitle: 'ALT谷丙酶',
      category: 'hepatic_ddi_safety',
      unit: 'U/L',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#b7791f',
      ctcaeTerm: 'Alanine aminotransferase increased',
      note: '正常 7–40 U/L；>3×ULN 或伴 Child-Pugh B/C 级肝功不全时禁用 DOACs，优先低分子肝素。'
    },
    {
      key: 'TBIL',
      title: '血清总胆红素（TBIL）',
      shortTitle: '总胆红素TBIL',
      category: 'hepatic_ddi_safety',
      unit: 'μmol/L',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#975a16',
      ctcaeTerm: 'Blood bilirubin increased',
      note: '正常 3.4–20.5 μmol/L；TBIL >2×ULN 伴凝血障碍为 DOACs 禁忌，同时核对 CYP3A4/P-gp 强效抑制/诱导剂。'
    },

    /* 组 9：血栓后综合征 PTS 与活动 */
    {
      key: 'VILLALTA_SCORE',
      title: 'Villalta 血栓后综合征（PTS）评分',
      shortTitle: 'Villalta评分',
      category: 'pts_villalta_function',
      unit: '分',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#4c51bf',
      ctcaeTerm: null,
      note: '0–33 分（5 项症状+6 项体征）：<5 分 = 无 PTS · 5–9 轻度 · 10–14 中度 · ≥15 或溃疡为重度 PTS。'
    },
    {
      key: '6MWD',
      title: '6 分钟步行距离（6MWD）',
      shortTitle: '6分钟步行',
      category: 'pts_villalta_function',
      unit: 'm',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2b6cb0',
      ctcaeTerm: null,
      note: '健康成人 >450–550 m；急性近端 DVT/PE 期禁剧烈活动，待抗凝稳定、血栓机化附壁后循序恢复步行康复。'
    }
  ]

  function buildSeries(dates, phases, org, map) {
    var out = []
    var defMap = {}
    for (var i = 0; i < METRIC_DEFS.length; i++) defMap[METRIC_DEFS[i].key] = METRIC_DEFS[i]
    Object.keys(map).forEach(function (k) {
      var spec = map[k]
      var def = defMap[k] || {}
      for (var j = 0; j < dates.length; j++) {
        out.push({
          metricKey: k,
          date: dates[j],
          carePhase: phases[j],
          value: spec.vals[j],
          unit: def.unit || '',
          refLow: spec.refLow != null ? spec.refLow : null,
          refHigh: spec.refHigh != null ? spec.refHigh : null,
          method: spec.method || '标准检验/影像',
          org: org,
          note: (spec.notes && spec.notes[j]) || ''
        })
      }
    })
    return out
  }

  var DATES_A = ['2026-06-12', '2026-07-10', '2026-08-14', '2026-10-09', '2026-11-20']
  var PHASES_A = ['急性 DVT+PE 确诊基线', '抗凝第4周（PLT 36 减半窗口）', '抗凝第8周（恢复全量 LMWH）', '抗凝满4月（转艾多沙班30mg）', '抗凝满5.5月（完全再通）']

  var DATES_B = ['2026-06-18', '2026-07-16', '2026-08-20', '2026-10-15', '2026-11-22']
  var PHASES_B = ['输液港 CRT 确诊基线', '保港抗凝第4周（阿哌沙班5mg）', '保港抗凝第8周', '满4月（锁骨下完全再通）', '满5月（2.5mg延长维持）']

  var TRIAL_SAMPLES = [
    {
      nctId: 'NCT03045406',
      recordId: 'CTGOV:NCT03045406',
      title: '阿哌沙班（Apixaban）对比达肝素（Dalteparin）用于肿瘤相关急性 DVT/PE 治疗的 III 期随机研究（CARAVAGGIO）',
      fullTitle: 'Apixaban for the Treatment of Venous Thromboembolism in Patients With Cancer: A Multinational Randomized Phase III Trial (CARAVAGGIO)',
      conditions: ['Cancer-Associated Venous Thromboembolism (CAT)', 'Deep Vein Thrombosis (DVT)', 'Pulmonary Embolism (PE)'],
      interventions: ['Apixaban 10 mg BID × 7d -> 5 mg BID × 6m', 'Dalteparin 200 IU/kg QD -> 150 IU/kg QD'],
      studyType: 'INTERVENTIONAL',
      phase: 'PHASE3',
      overallStatus: 'COMPLETED（登记状态，未核实）',
      hasChinaSite: false,
      healthyVolunteers: false,
      isVteSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT03045406',
      summary: '成人活动期恶性肿瘤合并新确诊近端下肢 DVT 或 PE（PLT ≥75×10⁹/L，CrCl ≥30 mL/min），证实阿哌沙班抗复发非劣于达肝素且未增加包括消化道在内的 ISTH 大出血风险。'
    },
    {
      nctId: 'NCT02073682',
      recordId: 'CTGOV:NCT02073682',
      title: 'LMWH 导入后口服艾多沙班（Edoxaban，含 CrCl 30–50 或体重 ≤60kg 减半 30mg）对比达肝素治疗 CAT（Hokusai VTE Cancer）',
      fullTitle: 'Edoxaban for the Treatment of Cancer-Associated Venous Thromboembolism: The Hokusai VTE Cancer Randomized Phase III Trial',
      conditions: ['Cancer-Associated Thrombosis', 'Acute Symptomatic or Incidental DVT and PE', 'Renal-Adjusted Edoxaban Dosing'],
      interventions: ['LMWH Lead-in (>=5d) -> Edoxaban 60 mg QD (or 30 mg QD if CrCl 30-50 mL/min or Weight <=60 kg)', 'Dalteparin'],
      studyType: 'INTERVENTIONAL',
      phase: 'PHASE3',
      overallStatus: 'COMPLETED（登记状态，未核实）',
      hasChinaSite: true,
      healthyVolunteers: false,
      isVteSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT02073682',
      summary: '确立了 CrCl 30–50 mL/min 或体重 ≤60 kg 患者艾多沙班法定减半至 30 mg qd 的国际标准，并提示未切除上消化道癌患者首选 LMWH 规避黏膜出血。'
    },
    {
      nctId: 'NCT05171049',
      recordId: 'CTGOV:NCT05171049',
      title: '阿贝西单抗（Abelacimab，抗凝血因子 XI 单抗，每月 1 次）对比阿哌沙班/达肝素用于 CAT 含胃肠/泌尿高出血风险（ASTER / MAGNOLIA）',
      fullTitle: 'A Multicenter Phase III Study Comparing Abelacimab (Anti-Factor XI Monoclonal Antibody) With Apixaban or Dalteparin for the Treatment of Cancer-Associated Venous Thromboembolism (ASTER / MAGNOLIA)',
      conditions: ['Cancer-Associated Venous Thromboembolism', 'GI and Genitourinary Cancer With High Bleeding Risk', 'Factor XI Inhibition'],
      interventions: ['Abelacimab 150 mg IV Loading -> 150 mg SC Monthly', 'Apixaban 5 mg BID or Dalteparin'],
      studyType: 'INTERVENTIONAL',
      phase: 'PHASE3',
      overallStatus: 'ACTIVE_NOT_RECRUITING（登记状态，未核实）',
      hasChinaSite: true,
      healthyVolunteers: false,
      isVteSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT05171049',
      summary: '纳入活动期实体瘤（特别包含未切除胃癌、结直肠癌、胰腺癌、膀胱癌等高黏膜出血风险患者）新发近端 DVT 或 PE，特异性抑制凝血因子 XI 实现抗栓与止血解耦。'
    },
    {
      nctId: 'NCT02048865',
      recordId: 'CTGOV:NCT02048865',
      title: '阿哌沙班 2.5 mg bid 用于 Khorana 评分 ≥2 分中高危门诊化疗恶性肿瘤患者一级预防 VTE（AVERT 研究）',
      fullTitle: 'Apixaban to Prevent Venous Thromboembolism in Ambulatory Cancer Patients at Intermediate-to-High Risk (Khorana Score >=2) Starting Chemotherapy (AVERT Trial)',
      conditions: ['Primary VTE Prophylaxis in Ambulatory Cancer Patients', 'Khorana Score >= 2', 'High-Risk Solid Tumors and Lymphoma'],
      interventions: ['Apixaban 2.5 mg BID × 180 days', 'Placebo'],
      studyType: 'INTERVENTIONAL',
      phase: 'PHASE3',
      overallStatus: 'COMPLETED（登记状态，未核实）',
      hasChinaSite: false,
      healthyVolunteers: false,
      isVteSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT02048865',
      summary: '针对启动门诊化疗且 Khorana ≥2 分（如胃癌/胰腺癌，或肺癌/淋巴瘤合并基线 PLT ≥350、Hb <100、WBC >11）患者，显著降低 6 个月症状性 VTE 发生率。'
    },
    {
      nctId: 'NCT04354155',
      recordId: 'CTGOV:NCT04354155',
      title: '肿瘤患者 PICC / 植入式输液港（Port）相关性上肢深静脉血栓（CRT）保留导管条件下 DOACs 或 LMWH 抗凝再通多中心研究',
      fullTitle: 'Prospective Multicenter Study of Catheter-Related Upper Extremity Deep Vein Thrombosis (CRT) Management With Catheter Retention and Anticoagulation (DOACs or LMWH) in Oncology Patients With PICC or Implanted Port',
      conditions: ['Catheter-Related Thrombosis (CRT)', 'Upper Extremity Deep Vein Thrombosis', 'PICC and Implanted Venous Port in Cancer'],
      interventions: ['Catheter Retention + Apixaban / Rivaroxaban or Enoxaparin >=3 Months'],
      studyType: 'INTERVENTIONAL',
      phase: 'PHASE2',
      overallStatus: 'RECRUITING（登记状态，未核实）',
      hasChinaSite: true,
      healthyVolunteers: false,
      isVteSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT04354155',
      summary: '纳入满足 NCCN 保留导管 4 条件（仍需输液、功能良好、尖端位置正常、无导管感染）的 PICC/输液港 CRT 肿瘤患者，评估 12 周导管保全率、超声再通分级与 ISTH 出血率。'
    },
    {
      nctId: 'NCT03581877',
      recordId: 'CTGOV:NCT03581877',
      title: '肿瘤合并急性 VTE 伴严重血小板减少症（PLT <50×10⁹/L）阶梯减量 LMWH 50% 对比暂停抗凝/可回收滤器前瞻队列（TROVE）',
      fullTitle: 'Management of Cancer-Associated Venous Thromboembolism With Concurrent Thrombocytopenia (Platelet Count < 50x10^9/L): Modified-Dose LMWH and ISTH Bleeding / Recurrent VTE Registry',
      conditions: ['Cancer-Associated VTE With Thrombocytopenia', 'Chemotherapy-Induced Thrombocytopenia (PLT < 50x10^9/L)', 'Retrievable IVC Filter'],
      interventions: ['50% Reduced-Dose LMWH (Enoxaparin 0.5 mg/kg Q12H for PLT 25-49)', 'Temporary Hold for PLT <25 ± Retrievable IVCF'],
      studyType: 'OBSERVATIONAL',
      phase: 'PROSPECTIVE',
      overallStatus: 'ACTIVE_NOT_RECRUITING（登记状态，未核实）',
      hasChinaSite: true,
      healthyVolunteers: false,
      isVteSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT03581877',
      summary: '追踪肿瘤合并 VTE 且血小板跌破 <50×10⁹/L 患者的减半剂量 LMWH 安全性、ISTH 出血事件、血栓复发率及可回收下腔静脉滤器（IVCF）窗口期取出率。'
    }
  ]

  var profiles = [
    {
      id: 'profile-a',
      name: '周建平（模拟档案 A）',
      ageYears: 63,
      tag: '63岁男 · 胃癌IV期 Khorana 4分 · 左下肢近端DVT+肺栓塞 sPESI 2分 · LMWH减量→艾多沙班30mg',
      headline: '胃窦低分化腺癌 SOX 化疗期并发左下肢近端股腘 DVT + 双下肺动脉 PE（sPESI 2 分）；未切除胃原发灶首选依诺肝素，经 PLT 36×10⁹/L 减半护航，胃术后按 CrCl 46.5 mL/min + 58 kg 精准转换艾多沙班 30 mg qd，已达 3 级完全再通且 Villalta 2 分无 PTS。',
      anchorDate: '2026-06-12',
      anchorLabel: '急性近端 DVT+PE 确诊与依诺肝素启治',
      actionPlan: '【主诊医生原话照录】1）继续口服艾多沙班 30 mg qd（匹配 CrCl 46.5 mL/min 与体重 58 kg 法定减量指征）满 6 个月后复评延长抗凝；2）每 4 周复查血常规（严守 PLT <50×10⁹/L 立即停 DOACs 切半量 LMWH 红线）、大便潜血及 CrCl；3）日常穿戴二级医用减压弹力袜，如突发胸痛、呼吸困难、咯血或黑便立即急诊。',
      dashKeys: ['D_DIMER', 'PLT', 'RECANALIZATION_GRADE', 'BLEEDING_GRADE'],
      isDemo: true,
      vteRecord: {
        specimenDate: '2026-06-12',
        thrombusSiteText: '左侧股总静脉远段、股浅静脉全段至腘静脉急性完全闭塞性深静脉血栓（管腔占据比 95.0%）；CTPA 示右肺下叶基底干及左肺下叶后基底段肺动脉充盈缺损',
        vteSubtypeText: '肿瘤相关近端下肢深静脉血栓形成（Proximal DVT）合并中低危肺血栓栓塞症（PE）',
        subtypeLabel: '近端 DVT + 肺栓塞 PE（未切除胃癌首选 LMWH → 术后转艾多沙班 30 mg）',
        primaryCancerText: '胃窦低分化腺癌 cT4aN2M1 IV 期（HER2 阴性，pMMR），一线 SOX（替吉奥+奥沙利铂）转化化疗后于 2026-09 顺利行腹腔镜远端胃癌根治术',
        khoranaVerbatimText: 'Khorana 血栓风险评分 = 4 分（极高危）：胃癌原发部位（+2 分）+ 化疗前 PLT 365×10⁹/L ≥350（+1 分）+ 化疗前 Hb 96 g/L <100（+1 分）',
        spesiVerbatimText: 'sPESI = 2 分（高危分层组）：活动期恶性肿瘤病史（+1 分）+ 静息心率 114 bpm ≥110（+1 分）；收缩压 126/78 mmHg ≥100、SpO₂ 92% ≥90%',
        rvStrainImagingText: '急诊超声心动图示右室/左室短轴比值 RV/LV = 0.92（<1.0），室间隔无明显 D 字征；NT-proBNP 860 pg/mL 轻度升高，cTnI 0.028 ng/mL 阴性',
        catheterPortText: '未留置中心静脉导管；全程规范抗凝未出现绝对禁忌，未置入下腔静脉滤器（IVCF）',
        diagnosisOrg: '示范中心医院 · 肿瘤内科与血管外科 MDT',
        reportRef: 'CUS-2026-0612-01 / CTPA-2026-0612-02'
      },
      vesselAssessments: [
        { assessedOn: '2026-06-12', timepointLabel: '急性确诊基线', thrombusOcclusionPct: 95.0, recanalizationGrade: 0, dDimerVal: 12.80, limbCircDiffCm: 4.6, edemaGrade: 3, ctpaRvNote: 'CTPA 示双下肺动脉段分支充盈缺损，RV/LV 0.92', reportNoteVerbatim: '左侧股总远段至腘静脉管腔低回声实性血栓完全填满，加压不可压缩，CDFI 无血流信号', labOrg: '示范中心医院超声科' },
        { assessedOn: '2026-07-10', timepointLabel: '抗凝第4周', thrombusOcclusionPct: 62.0, recanalizationGrade: 1, dDimerVal: 3.45, limbCircDiffCm: 2.4, edemaGrade: 2, ctpaRvNote: '心率回落至 86 bpm，SpO₂ 96%，无胸痛咯血', reportNoteVerbatim: '血栓回声增强机化附壁，无漂浮尾端，管腔边缘可见细条状血流信号（轻度部分再通）', labOrg: '示范中心医院超声科' },
        { assessedOn: '2026-08-14', timepointLabel: '抗凝第8周', thrombusOcclusionPct: 32.0, recanalizationGrade: 2, dDimerVal: 1.18, limbCircDiffCm: 1.4, edemaGrade: 1, ctpaRvNote: '活动耐量明显改善，开始穿戴二级减压弹力袜', reportNoteVerbatim: '左股浅及腘静脉管腔显著部分再通（再通率 68%），可见宽幅连续带状血流通过', labOrg: '示范中心医院超声科' },
        { assessedOn: '2026-10-09', timepointLabel: '抗凝满4月', thrombusOcclusionPct: 14.0, recanalizationGrade: 2, dDimerVal: 0.62, limbCircDiffCm: 0.8, edemaGrade: 0, ctpaRvNote: '复查胸部增强 CTPA 示双肺动脉分支充盈缺损完全消失！', reportNoteVerbatim: '左股浅静脉基本通畅，仅腘静脉后壁残留薄层陈旧纤维增厚（14%），双下肢基本对称', labOrg: '示范中心医院超声科' },
        { assessedOn: '2026-11-20', timepointLabel: '抗凝满5.5月', thrombusOcclusionPct: 6.0, recanalizationGrade: 3, dDimerVal: 0.44, limbCircDiffCm: 0.5, edemaGrade: 0, ctpaRvNote: '双肺动脉通畅无慢性血栓栓塞征象', reportNoteVerbatim: '左下肢深静脉完全再通（3 级），管腔血流充盈良好，Villalta 2 分无 PTS', labOrg: '示范中心医院超声科' }
      ],
      treatments: [
        {
          courseKind: 'lmwh_enoxaparin_dalteparin',
          title: '依诺肝素全量抗凝 60mg q12h',
          regimenText: '未切除胃癌原发灶规避 DOACs 消化道出血风险，首选依诺肝素 1.0 mg/kg（60 mg）皮下注射 q12h 初始抗凝',
          startDate: '2026-06-12',
          endDate: '2026-07-09',
          doseAdjustCnt: 0,
          cycleCount: 1,
          cumulativeNote: '严格卧床抬高患肢禁按摩；给药后 4h 抗 Xa 活性稳定在治疗窗',
          statusText: '已完成',
          org: '示范中心医院肿瘤内科'
        },
        {
          courseKind: 'thrombocytopenia_stepdown_protocol',
          title: 'PLT 36 窗口：依诺肝素减半 30mg q12h',
          regimenText: 'SOX C3 化疗后第 11 天 PLT 跌至 36×10⁹/L（<50 窗口），依 ISTH 指南减半为依诺肝素 0.5 mg/kg（30 mg）q12h + 海曲泊帕 5 mg qd / rhTPO 护航 8 天',
          startDate: '2026-07-10',
          endDate: '2026-07-18',
          doseAdjustCnt: 1,
          cycleCount: 1,
          cumulativeNote: '抗 Xa 峰值 0.36 IU/mL（半量理想窗 0.25–0.45）；仅 1 级脐周小瘀斑，大便潜血阴性',
          statusText: '已完成',
          org: '示范中心医院血液与肿瘤 MDT'
        },
        {
          courseKind: 'lmwh_enoxaparin_dalteparin',
          title: '恢复全量依诺肝素 60mg q12h（含围术期桥接）',
          regimenText: 'PLT 回升 >100×10⁹/L 后立即恢复全量依诺肝素 60 mg q12h，并完成胃癌转化根治术围术期桥接',
          startDate: '2026-07-19',
          endDate: '2026-10-08',
          doseAdjustCnt: 1,
          cycleCount: 3,
          cumulativeNote: '抗 Xa 峰值 0.76 IU/mL；复查 CTPA 双肺动脉血栓完全吸收',
          statusText: '已完成',
          org: '示范中心医院胃肠外科与血管外科'
        },
        {
          courseKind: 'doac_apixaban_edoxaban_rivaroxaban',
          title: '转换艾多沙班减量版 30mg qd 维持',
          regimenText: '胃原发灶已根治切除满 1 月且吻合口愈合；命中 CrCl 46.5 mL/min（30–50）+ 体重 58 kg（≤60 kg）双重法定减量指征，口服艾多沙班 30 mg qd',
          startDate: '2026-10-09',
          endDate: null,
          doseAdjustCnt: 1,
          cycleCount: 2,
          cumulativeNote: '全程 0 级出血，左下肢深静脉 3 级完全再通，Villalta 2 分无 PTS',
          statusText: '进行中',
          org: '示范中心医院肿瘤内科'
        }
      ],
      labs: buildSeries(DATES_A, PHASES_A, '示范中心医院检验科/超声科', {
        THROMBUS_OCCLUSION_PCT: { vals: [95.0, 62.0, 32.0, 14.0, 6.0], refLow: 0, refHigh: 10, method: '加压血管彩超 CUS', notes: ['左股浅-腘静脉完全闭塞', '血栓机化无漂浮尾端', '再通率68%', '仅后壁薄层纤维增厚', '基本完全再通'] },
        D_DIMER: { vals: [12.80, 3.45, 1.18, 0.62, 0.44], refLow: 0, refHigh: 0.50, method: '免疫比浊法 FEU', notes: ['急性 DVT+PE 显著升高', '抗凝4周显著回落', '持续下降', '接近正常', '恢复 <0.50 正常基线'] },
        RECANALIZATION_GRADE: { vals: [0, 1, 2, 2, 3], refLow: 3, refHigh: 3, method: '血管超声再通分级', notes: ['0级 完全闭塞', '1级 轻度部分再通', '2级 显著部分再通', '2级 接近完全再通', '3级 完全再通'] },
        LIMB_CIRC_DIFF: { vals: [4.6, 2.4, 1.4, 0.8, 0.5], refLow: 0, refHigh: 1.0, method: '髌下10cm对称卷尺测量', notes: ['左41.2 vs 右36.6cm', '大腿明显消肿', '穿戴二级弹力袜', '双下肢基本对称', '完全对称'] },
        EDEMA_GRADE: { vals: [3, 2, 1, 0, 0], refLow: 0, refHigh: 0, method: '临床水肿分级', notes: ['3级 全下肢高度肿胀', '2级 小腿中度凹陷水肿', '1级 傍晚内踝轻度水肿', '0级 无水肿', '0级 无水肿'] },
        SPO2_PCT: { vals: [92.0, 96.0, 97.0, 98.0, 98.0], refLow: 95, refHigh: 100, method: '静息不吸氧指脉氧', notes: ['活动气促，未达<90%危重线', '氧合迅速改善', '平稳', '平稳', '平稳'] },
        RESTING_HR: { vals: [114, 86, 78, 74, 72], refLow: 60, refHigh: 99, method: '静息心率', notes: ['≥110 bpm 触发 sPESI +1分', '回落<110，sPESI 降至1分', '平稳', '平稳', '平稳'] },
        NT_PROBNP: { vals: [860, 310, 165, 118, 96], refLow: 0, refHigh: 125, method: '电化学发光法', notes: ['>600 轻中度右心负荷', '右心张力显著减轻', '持续回落', '恢复正常<125', '正常'] },
        CTNI_LEVEL: { vals: [0.028, 0.015, 0.012, 0.010, 0.008], refLow: 0, refHigh: 0.040, method: '高敏肌钙蛋白 I', notes: ['<0.040 无心肌坏死', '正常', '正常', '正常', '正常'] },
        PLT: { vals: [365, 36, 148, 192, 210], refLow: 100, refHigh: 300, method: '血常规', notes: ['≥350 命中 Khorana +1分', '跌破<50！切依诺肝素减半30mg q12h', '恢复≥50 重启全量', '安全达标', '安全达标'] },
        HB: { vals: [96, 94, 108, 118, 126], refLow: 120, refHigh: 160, method: '血常规', notes: ['<100 命中 Khorana +1分', '稳定，无隐匿失血', '回升', '胃术后恢复良好', '恢复正常'] },
        BLEEDING_GRADE: { vals: [0, 1, 0, 0, 0], refLow: 0, refHigh: 0, method: 'ISTH 出血分级', notes: ['0级 无出血', '1级 脐周1.5cm小瘀斑，FOBT阴性', '0级 无出血', '0级 无出血', '0级 无出血'] },
        ANTI_XA_LEVEL: { vals: [0.02, 0.36, 0.76, 0.64, 0.62], refLow: 0.50, refHigh: 1.00, method: '发色底物法（给药后4h）', notes: ['给药前基线', '半量LMWH峰值0.36（安全窗）', '全量LMWH峰值0.76达标', '艾多沙班30mg服药3h复核', '平稳'] },
        APTT: { vals: [26.5, 31.2, 34.5, 33.0, 32.4], refLow: 25.0, refHigh: 37.0, method: '凝血四项' },
        INR_VALUE: { vals: [0.96, 1.02, 1.05, 1.12, 1.10], refLow: 0.85, refHigh: 1.15, method: '凝血四项' },
        FIBRINOGEN: { vals: [4.85, 3.60, 3.25, 2.98, 2.86], refLow: 2.00, refHigh: 4.00, method: '凝血四项', notes: ['肿瘤急性高凝状态', '回落正常', '正常', '正常', '正常'] },
        SERUM_CREATININE: { vals: [108.0, 118.0, 112.0, 110.0, 104.0], refLow: 44, refHigh: 106, method: '生化肾功' },
        CRCL_CG: { vals: [49.2, 44.5, 47.0, 46.5, 49.8], refLow: 60, refHigh: 120, method: 'Cockcroft-Gault 公式', notes: ['基线60kg', '化疗纳差轻度下降', '水化稳定', '30–50区间+58kg，艾多沙班减半30mg', '稳定'] },
        ALT: { vals: [28, 56, 34, 24, 22], refLow: 7, refHigh: 40, method: '生化肝功', notes: ['正常', 'SOX C3 轻度升高<3×ULN', '护肝恢复', 'Child-Pugh A 正常', '正常'] },
        TBIL: { vals: [14.5, 18.6, 15.2, 13.0, 12.4], refLow: 3.4, refHigh: 20.5, method: '生化肝功' },
        VILLALTA_SCORE: { vals: [14, 8, 5, 3, 2], refLow: 0, refHigh: 4, method: 'Villalta PTS 量表', notes: ['急性期肿胀疼痛基线', '消肿明显', '临界轻度', '<5分 正式排除PTS', '无PTS'] },
        '6MWD': { vals: [120, 285, 380, 440, 468], refLow: 420, refHigh: 600, method: '6分钟步行试验', notes: ['急性期限制剧烈活动', '室内缓步恢复', '弹力袜+呼吸康复', '恢复良好', '恢复正常活动耐量'] }
      }),
      bleedingPltLogs: [
        { loggedOn: '2026-07-10', pltVal: 36, hbVal: 94, bleedingGrade: 1, antiXaVal: 0.36, stepdownActionNote: 'PLT 跌入 25–49×10⁹/L 核对窗口：立即将依诺肝素由 60 mg q12h 减半至 30 mg (0.5 mg/kg) q12h，复查大便潜血阴性', tpoSupportNote: '海曲泊帕 5 mg qd + rhTPO 15000 U sc 连续支持，每 2 天复查血常规', org: '示范中心医院肿瘤内科' },
        { loggedOn: '2026-08-14', pltVal: 148, hbVal: 108, bleedingGrade: 0, antiXaVal: 0.76, stepdownActionNote: 'PLT 稳定 ≥50×10⁹/L，恢复全量依诺肝素 60 mg q12h，4h 抗 Xa 活性 0.76 IU/mL 命中标准治疗窗', tpoSupportNote: '血小板自稳，暂停促血小板药', org: '示范中心医院肿瘤内科' }
      ],
      peCardiopulmLogs: [
        { loggedOn: '2026-06-12', spo2Pct: 92.0, restingHr: 114, ntProbnpVal: 860, ctniVal: 0.028, spesiNote: 'sPESI = 2 分（恶性肿瘤 1 分 + 心率 ≥110 bpm 1 分）；SBP 126/78 mmHg 血流动力学稳定', oxygenEchoNote: '鼻导管低流量吸氧 2L/min，床旁心超 RV/LV 0.92，综合评估中低危 PE', org: '示范中心医院急诊与肿瘤科' },
        { loggedOn: '2026-10-09', spo2Pct: 98.0, restingHr: 74, ntProbnpVal: 118, ctniVal: 0.010, spesiNote: 'sPESI 降至 1 分（仅基线肿瘤项），心率与氧合完全恢复', oxygenEchoNote: '复查胸部增强 CTPA 示双下肺动脉充盈缺损完全溶解吸收', org: '示范中心医院影像科' }
      ],
      renalDdiLogs: [
        { assessedOn: '2026-10-09', regimenCycleText: '胃根治术后转艾多沙班 30 mg qd（单药口服）', scrUmol: 110.0, crclCgMlmin: 46.5, altUl: 24, tbilUmol: 13.0, bodyWeightKg: 58.0, ddiCheckNote: '核对全部在用药物，无伏立康唑/泊沙康唑/利福平/卡马西平等强效 P-gp/CYP3A4 冲突药', doseRuleNote: '命中 Hokusai 双重减量标准（CrCl 46.5 ∈ 30–50 mL/min 且体重 58 ≤ 60 kg），精准采用艾多沙班 30 mg qd', org: '示范中心医院临床药学部' }
      ],
      crtPtsLogs: [
        { loggedOn: '2026-08-14', villaltaScore: 5, sixMwdM: 380, catheterKeepNote: '无中心静脉导管留置', ivcfRetrievalNote: '未置入下腔静脉滤器', compressionRehabNote: '血栓已机化附壁，开始日间穿戴踝部 20–30 mmHg 二级医用循序减压弹力袜' },
        { loggedOn: '2026-11-20', villaltaScore: 2, sixMwdM: 468, catheterKeepNote: '无中心静脉导管留置', ivcfRetrievalNote: '未置入下腔静脉滤器', compressionRehabNote: 'Villalta 评分 2 分（<5 分排除 PTS），每日快走 30 分钟无小腿胀痛' }
      ],
      meds: [
        { name: '艾多沙班片（Edoxaban）', schedule: '30 mg 口服 qd（匹配 CrCl 46.5 mL/min + 体重 58 kg 减量指征）', since: '2026-10-09', note: '固定每日早饭后同时间服用，严禁自行停药或加倍补服' },
        { name: '艾司奥美拉唑肠溶片（PPI 护胃）', schedule: '20 mg 口服 qd 餐前', since: '2026-06-12', note: '胃术后抗凝期胃黏膜保护，监测大便颜色与潜血' }
      ],
      visitPrep: [
        { kind: 'question', content: '下月抗凝即满 6 个月，目前左下肢已 3 级完全再通且胃原发灶已切除，后续是否需要延长艾多沙班 30 mg qd 或复查腹部增强 CT 评估肿瘤活动度？', sourceRef: '抗凝 6 个月里程碑重评', selectedForExport: true, addedOn: '2026-11-22' },
        { kind: 'checklist', content: '携带 5 次下肢血管彩超原件、10 月 CTPA 肺动脉通畅报告、血小板 36 减量期抗 Xa 化验单与最新 CrCl 肾功单', sourceRef: '复诊必带资料', selectedForExport: true, addedOn: '2026-11-22' }
      ],
      feelings: [
        { kind: 'bleed_anxiety', notedOn: '2026-07-11', topic: '血小板跌到 36 肚子青紫那几天很害怕', body: '看到化验单血小板只有 36，肚皮打针的地方还有一块青紫，整夜不敢合眼，既怕停针肺栓塞复发又怕胃里大出血。医生说减半打针并加升板药后才踏实下来。', author: '患者', private: true },
        { kind: 'family', notedOn: '2026-11-21', topic: '复查完全再通后全家松了一口气', body: '从坐轮椅推着来急诊到现在每天能走 400 多米，这五个月记录每张血小板和周径单子真的帮了大忙。', author: '家属', private: true }
      ],
      reports: [
        { reportKey: 'RPT-A-01', title: '左下肢深静脉加压彩超 + 肺动脉 CTPA 首诊报告', kind: '血管超声 CUS / CTPA', reportedOn: '2026-06-12', sourceState: '原件已登记', keyFinding: '左股总远段-股浅-腘静脉完全闭塞（95%），双下肺动脉段分支栓塞，RV/LV 0.92' },
        { reportKey: 'RPT-A-02', title: '抗凝满 4 个月胸部增强 CTPA 与下肢彩超复查', kind: '血管超声 CUS / CTPA', reportedOn: '2026-10-09', sourceState: '原件已登记', keyFinding: '双肺动脉血栓完全吸收；左下肢深静脉显著再通（残余 14%），无肺动脉高压征象' },
        { reportKey: 'RPT-A-03', title: '抗凝满 5.5 个月下肢彩超与血凝全套', kind: '血管超声 CUS / 凝血', reportedOn: '2026-11-20', sourceState: '原件已登记', keyFinding: '3 级完全再通（残余 6%），D-Dimer 0.44 mg/L FEU，PLT 210，CrCl 49.8 mL/min' }
      ],
      docs: [
        { name: '2026-06-12_急诊CTPA与下肢超声原件.pdf', docType: '影像原件', docDate: '2026-06-12', state: '已核对' },
        { name: '2026-07-10_PLT36减半抗凝与抗Xa化验单.pdf', docType: '检验原件', docDate: '2026-07-10', state: '已核对' },
        { name: '2026-10-09_胃术后转换艾多沙班30mg药学核对单.pdf', docType: '用药核对单', docDate: '2026-10-09', state: '已核对' }
      ],
      hospitals: [
        { name: '示范中心医院', dept: '肿瘤内科 / 血管外科 VTE 专病门诊', contact: '肿瘤抗凝随访 MDT 团队' }
      ],
      emergencyHospitals: [
        { id: 'eh-a-1', group: 'pe_er_icu', rank: 1, name: '示范中心医院（急诊抢救区）', dept: '急诊科 / 呼吸与危重症医学科', doctor: '李志远 主任（PE 绿色通道）', phone: '010-80001201', distanceKm: 3.4, capabilityVerified: true, note: '24 小时 CTPA + 床旁心超 + 肺栓塞溶栓/ECMO 绿色通道' },
        { id: 'eh-a-2', group: 'pe_er_icu', rank: 2, name: '市第一人民医院东院', dept: '急诊抢救与呼吸重症 ICU', doctor: '周海涛 副主任', phone: '010-80002209', distanceKm: 6.8, capabilityVerified: true, note: '24 小时 CTPA 与无创/有创呼吸支持' },
        { id: 'eh-a-3', group: 'onc_anticoag', rank: 1, name: '示范中心医院肿瘤内科', dept: '胃肠肿瘤与 CAT 抗凝专病门诊', doctor: '陈敏 主任医师', phone: '010-80001305', distanceKm: 3.4, capabilityVerified: true, note: '熟悉 PLT <50 减量与胃癌转化术后 DOACs 桥接' },
        { id: 'eh-a-4', group: 'vascular_interv', rank: 1, name: '示范中心医院血管外科', dept: '血管外科介入导管室', doctor: '赵建国 主任', phone: '010-80001408', distanceKm: 3.4, capabilityVerified: true, note: 'CDT 导管溶栓、PMT 机械吸栓及可回收 IVCF 置入/取出' },
        { id: 'eh-a-5', group: 'catheter_port', rank: 1, name: '示范中心医院血管通路中心', dept: '静脉输液港与 PICC 专病门诊', doctor: '王静 护士长/血管通路组', phone: '010-80001512', distanceKm: 3.4, capabilityVerified: false, note: '待现场核对周末夜间急诊维护时段' }
      ],
      scoreInputs: {
        date: '2026-11-27',
        tumorRisk: '2',
        plt: 210,
        hb: 126,
        wbc: 6.4,
        bmi: 21.8,
        ageYears: 64,
        heartRate: 72,
        sbpMmhg: 124,
        spo2Pct: 98,
        crUmol: 104,
        weightKg: 58,
        sex: 'male',
        cardioPulmFlag: '0',
        asymmetricSwellingFlag: '0',
        bedriddenSurgeryFlag: '0',
        hemoptysisFlag: '0',
        prevVteFlag: '1'
      },
      savedTrials: [
        { nctId: 'NCT02073682', recordId: 'CTGOV:NCT02073682', tierLabel: '字段都对得上', matchedCount: 3, checkedCount: 3, unknownCount: 1, statusNote: '登记状态，未核实' },
        { nctId: 'NCT05171049', recordId: 'CTGOV:NCT05171049', tierLabel: '字段都对得上', matchedCount: 3, checkedCount: 3, unknownCount: 1, statusNote: '登记状态，未核实' }
      ]
    },
    {
      id: 'profile-b',
      name: '林婉清（模拟档案 B）',
      ageYears: 54,
      tag: '54岁女 · 肺腺癌 EGFR L858R · 右输液港 Port 锁骨下 CRT · 保留导管+阿哌沙班完全再通',
      headline: '右肺腺癌 IIIB 期奥希替尼靶向治疗期间并发右胸壁输液港锁骨下-腋静脉 CRT；完整满足 NCCN 保留导管 4 条件不拔港，经阿哌沙班（5 mg→2.5 mg bid）抗凝 4 个月达 3 级完全再通，全程 0 级零出血。',
      anchorDate: '2026-06-18',
      anchorLabel: '输液港锁骨下 CRT 确诊与保留导管抗凝启治',
      actionPlan: '【主诊医生原话照录】1）右胸壁输液港抽回血通畅、尖端位于 CAJ 正常且无感染，继续保留输液港并口服阿哌沙班 2.5 mg bid 延长维持抗凝直至将来拔港后满 3 个月；2）日常严禁在右侧患肢提重物或剧烈甩臂，每周自测双上臂周径差；3）奥希替尼与阿哌沙班无强效 CYP3A4 冲突，如新增抗真菌/抗癫痫药须先经药师核对。',
      dashKeys: ['THROMBUS_OCCLUSION_PCT', 'LIMB_CIRC_DIFF', 'RECANALIZATION_GRADE', 'BLEEDING_GRADE'],
      isDemo: true,
      vteRecord: {
        specimenDate: '2026-06-18',
        thrombusSiteText: '右侧锁骨下静脉及腋静脉围绕输液港导管外壁次全闭塞性附壁血栓（管腔占据比 82.0%）；另见右侧小腿比目鱼肌肌间静脉丛孤立性小血栓；胸部增强 CT 排除肺栓塞',
        vteSubtypeText: '中心静脉输液港相关性上肢深静脉血栓形成（CRT）合并孤立性远端肌间静脉血栓（IDDVT）',
        subtypeLabel: '输液港相关性血栓 CRT（满足保港四条件 · 阿哌沙班抗凝完全再通）',
        primaryCancerText: '右肺腺癌 cT2bN2M0 IIIB 期（EGFR 21 外显子 L858R 突变阳性），行培美曲塞+卡铂巩固联合奥希替尼 80 mg qd 靶向治疗',
        khoranaVerbatimText: 'Khorana 血栓风险评分 = 1 分（中危）：肺癌原发部位（+1 分）；基线 PLT 224×10⁹/L、Hb 122 g/L、WBC 7.4×10⁹/L、BMI 22.8 kg/m² 均 0 分',
        spesiVerbatimText: 'sPESI = 1 分（仅恶性肿瘤病史 1 分；胸部增强 CT 排除 PE，静息心率 84 bpm，SpO₂ 97%）',
        rvStrainImagingText: '胸部增强 CT 示肺动脉主干及分支无充盈缺损，右心形态大小正常，NT-proBNP 95 pg/mL',
        catheterPortText: '【NCCN 保留输液港 4 条件原话核对全满足】1）仍需输液港用于后续化疗与增强 CT 注射；2）抽回血顺畅、推注无阻力（功能良好）；3）胸片示导管尖端位于上腔静脉下 1/3 与右心房交界 CAJ 正常；4）体温正常、港体局部无红肿渗液、血培养阴性（无 CRBSI 感染）→ 决定保留输液港规范抗凝！',
        diagnosisOrg: '示范肿瘤中心 · 胸部肿瘤科与血管通路门诊',
        reportRef: 'US-CRT-2026-0618-09'
      },
      vesselAssessments: [
        { assessedOn: '2026-06-18', timepointLabel: 'CRT 首诊基线', thrombusOcclusionPct: 82.0, recanalizationGrade: 0, dDimerVal: 6.40, limbCircDiffCm: 3.2, edemaGrade: 2, ctpaRvNote: '胸部增强 CT 排除肺栓塞与上腔静脉综合征', reportNoteVerbatim: '右锁骨下及腋静脉见围绕导管外壁低回声附壁血栓，占据管腔 82%，导管尖端 CAJ 位置正常', labOrg: '示范肿瘤中心超声科' },
        { assessedOn: '2026-07-16', timepointLabel: '保港抗凝第4周', thrombusOcclusionPct: 45.0, recanalizationGrade: 2, dDimerVal: 1.85, limbCircDiffCm: 1.2, edemaGrade: 1, ctpaRvNote: '输液港全程通畅用于常规维护与抽血', reportNoteVerbatim: '右锁骨下静脉附壁血栓较前退缩过半（45%），宽幅血流通过，右上臂迅速消肿', labOrg: '示范肿瘤中心超声科' },
        { assessedOn: '2026-08-20', timepointLabel: '保港抗凝第8周', thrombusOcclusionPct: 18.0, recanalizationGrade: 2, dDimerVal: 0.78, limbCircDiffCm: 0.6, edemaGrade: 0, ctpaRvNote: '双上肢对称无肿胀，日常家务不受限', reportNoteVerbatim: '右锁骨下静脉显著再通，仅局部管壁少许机化残留（18%），右下肢肌间血栓消失', labOrg: '示范肿瘤中心超声科' },
        { assessedOn: '2026-10-15', timepointLabel: '满4月完全再通', thrombusOcclusionPct: 5.0, recanalizationGrade: 3, dDimerVal: 0.42, limbCircDiffCm: 0.4, edemaGrade: 0, ctpaRvNote: '输液港功能极佳，导管外壁无纤维蛋白鞘', reportNoteVerbatim: '右侧锁骨下及腋静脉完全再通（3 级，残余 5%），血流信号充盈良好', labOrg: '示范肿瘤中心超声科' },
        { assessedOn: '2026-11-22', timepointLabel: '满5月延长维持', thrombusOcclusionPct: 0.0, recanalizationGrade: 3, dDimerVal: 0.36, limbCircDiffCm: 0.3, edemaGrade: 0, ctpaRvNote: '维持低剂量阿哌沙班 2.5 mg bid，持续完全通畅', reportNoteVerbatim: '管腔完全通畅（0% 残余），无血栓复发征象', labOrg: '示范肿瘤中心超声科' }
      ],
      treatments: [
        {
          courseKind: 'crt_keep_catheter_anticoag',
          title: '保留输液港 + 依诺肝素7天桥接阿哌沙班 5mg bid',
          regimenText: '满足 NCCN 保留导管 4 条件不拔港；依诺肝素桥接后口服阿哌沙班 5 mg bid 规范治疗 4 个月（非消化道肿瘤 + CrCl 76.5 + PLT 224 完美适配）',
          startDate: '2026-06-18',
          endDate: '2026-10-15',
          doseAdjustCnt: 0,
          cycleCount: 4,
          cumulativeNote: '抗肿瘤靶向治疗零中断；4 个月超声证实右侧锁骨下静脉 3 级完全再通',
          statusText: '已完成',
          org: '示范肿瘤中心胸部肿瘤科'
        },
        {
          courseKind: 'doac_apixaban_edoxaban_rivaroxaban',
          title: '阿哌沙班 2.5mg bid 留置期延长二级预防',
          regimenText: '输液港仍留置体内且持续口服奥希替尼维持，满 4 个月完全再通后平稳降阶为阿哌沙班 2.5 mg bid 延长抗凝防复发',
          startDate: '2026-10-16',
          endDate: null,
          doseAdjustCnt: 1,
          cycleCount: 2,
          cumulativeNote: '全程 ISTH 0 级零出血，Villalta 1 分，6MWD 518 m',
          statusText: '进行中',
          org: '示范肿瘤中心胸部肿瘤科'
        }
      ],
      labs: buildSeries(DATES_B, PHASES_B, '示范肿瘤中心检验科/超声科', {
        THROMBUS_OCCLUSION_PCT: { vals: [82.0, 45.0, 18.0, 5.0, 0.0], refLow: 0, refHigh: 10, method: '上肢/锁骨下血管彩超', notes: ['锁骨下-腋静脉次全闭塞', '退缩过半', '显著再通', '完全再通', '完全清零通畅'] },
        D_DIMER: { vals: [6.40, 1.85, 0.78, 0.42, 0.36], refLow: 0, refHigh: 0.50, method: '免疫比浊法 FEU' },
        RECANALIZATION_GRADE: { vals: [0, 2, 2, 3, 3], refLow: 3, refHigh: 3, method: '血管超声再通分级', notes: ['0级 次全闭塞', '2级 显著部分再通', '2级 显著再通', '3级 完全再通', '3级 持续通畅'] },
        LIMB_CIRC_DIFF: { vals: [3.2, 1.2, 0.6, 0.4, 0.3], refLow: 0, refHigh: 1.0, method: '鹰嘴上10cm对称测量', notes: ['右上臂30.4 vs 左27.2cm', '明显消肿', '对称', '对称', '对称'] },
        EDEMA_GRADE: { vals: [2, 1, 0, 0, 0], refLow: 0, refHigh: 0, method: '临床水肿分级', notes: ['2级 右上肢中度水肿', '1级 晨起右手背轻胀', '0级 无水肿', '0级 无水肿', '0级 无水肿'] },
        SPO2_PCT: { vals: [97.0, 98.0, 98.0, 98.0, 98.0], refLow: 95, refHigh: 100, method: '指脉氧' },
        RESTING_HR: { vals: [84, 78, 76, 75, 74], refLow: 60, refHigh: 99, method: '静息心率' },
        NT_PROBNP: { vals: [95, 88, 82, 78, 75], refLow: 0, refHigh: 125, method: '电化学发光法' },
        CTNI_LEVEL: { vals: [0.009, 0.008, 0.008, 0.007, 0.007], refLow: 0, refHigh: 0.040, method: '高敏肌钙蛋白 I' },
        PLT: { vals: [224, 142, 168, 185, 196], refLow: 100, refHigh: 300, method: '血常规', notes: ['安全≥50', '安全≥50', '安全≥50', '安全≥50', '安全≥50'] },
        HB: { vals: [122, 118, 124, 128, 130], refLow: 115, refHigh: 150, method: '血常规' },
        BLEEDING_GRADE: { vals: [0, 0, 0, 0, 0], refLow: 0, refHigh: 0, method: 'ISTH 出血分级', notes: ['0级 零出血', '0级 零出血', '0级 零出血', '0级 零出血', '0级 零出血'] },
        ANTI_XA_LEVEL: { vals: [0.01, 0.82, 0.79, 0.75, 0.42], refLow: 0.50, refHigh: 1.00, method: '发色底物法', notes: ['给药前基线', '5mg bid 峰值平稳', '平稳', '平稳', '2.5mg bid 低剂量维持'] },
        APTT: { vals: [28.0, 32.8, 32.2, 31.8, 30.2], refLow: 25.0, refHigh: 37.0, method: '凝血四项' },
        INR_VALUE: { vals: [0.98, 1.08, 1.06, 1.06, 1.03], refLow: 0.85, refHigh: 1.15, method: '凝血四项' },
        FIBRINOGEN: { vals: [4.32, 3.40, 3.15, 2.92, 2.85], refLow: 2.00, refHigh: 4.00, method: '凝血四项' },
        SERUM_CREATININE: { vals: [64.0, 66.0, 65.0, 63.0, 62.0], refLow: 41, refHigh: 81, method: '生化肾功' },
        CRCL_CG: { vals: [76.5, 74.2, 75.4, 77.8, 79.0], refLow: 60, refHigh: 120, method: 'Cockcroft-Gault 公式' },
        ALT: { vals: [22, 26, 24, 21, 20], refLow: 7, refHigh: 40, method: '生化肝功' },
        TBIL: { vals: [11.8, 12.5, 12.0, 11.4, 11.2], refLow: 3.4, refHigh: 20.5, method: '生化肝功' },
        VILLALTA_SCORE: { vals: [7, 3, 2, 1, 1], refLow: 0, refHigh: 4, method: 'Villalta PTS 量表', notes: ['初发上肢+小腿轻度症状', '<5分 无PTS', '无PTS', '无PTS', '无PTS'] },
        '6MWD': { vals: [360, 445, 480, 505, 518], refLow: 420, refHigh: 600, method: '6分钟步行试验' }
      }),
      bleedingPltLogs: [
        { loggedOn: '2026-07-16', pltVal: 142, hbVal: 118, bleedingGrade: 0, antiXaVal: 0.82, stepdownActionNote: '血小板全程 ≥140×10⁹/L，阿哌沙班 5 mg bid 无需减量，皮肤黏膜及大便潜血均无出血', tpoSupportNote: '无需升血小板干预', org: '示范肿瘤中心胸部肿瘤科' }
      ],
      peCardiopulmLogs: [
        { loggedOn: '2026-06-18', spo2Pct: 97.0, restingHr: 84, ntProbnpVal: 95, ctniVal: 0.009, spesiNote: 'sPESI = 1 分（仅肺癌病史），胸部增强 CT 明确排除肺动脉栓塞', oxygenEchoNote: '无气促胸痛，氧合与右心功能正常', org: '示范肿瘤中心胸部肿瘤科' }
      ],
      renalDdiLogs: [
        { assessedOn: '2026-06-18', regimenCycleText: '奥希替尼 80 mg qd + 阿哌沙班 5 mg bid', scrUmol: 64.0, crclCgMlmin: 76.5, altUl: 22, tbilUmol: 11.8, bodyWeightKg: 56.0, ddiCheckNote: '临床药师核对：奥希替尼对 CYP3A4/P-gp 无强效抑制或诱导作用，可与阿哌沙班安全联用', doseRuleNote: 'CrCl 76.5 mL/min ≥50、肝功正常，执行阿哌沙班标准剂量', org: '示范肿瘤中心药学部' }
      ],
      crtPtsLogs: [
        { loggedOn: '2026-06-18', villaltaScore: 7, sixMwdM: 360, catheterKeepNote: '四项保港条件全满足（仍需使用+抽回血通畅+尖端 CAJ 正常+无感染），决定保留输液港抗凝', ivcfRetrievalNote: '上肢 CRT 无下腔静脉滤器指征', compressionRehabNote: '右上肢避免提重物与测血压，每日测鹰嘴上 10cm 周径' },
        { loggedOn: '2026-11-22', villaltaScore: 1, sixMwdM: 518, catheterKeepNote: '输液港维护通畅，超声示锁骨下静脉完全清零通畅', ivcfRetrievalNote: '不适用', compressionRehabNote: 'Villalta 1 分无 PTS，日均快走 6000 步体能状态极佳' }
      ],
      meds: [
        { name: '阿哌沙班片（Apixaban）', schedule: '2.5 mg 口服 bid（延长维持预防）', since: '2026-10-16', note: '输液港留置期间持续服用，每 4 周随访血常规与肝肾功' },
        { name: '奥希替尼片（Osimertinib）', schedule: '80 mg 口服 qd', since: '2026-04-01', note: '已核对与阿哌沙班无强效 CYP3A4/P-gp 相互作用' }
      ],
      visitPrep: [
        { kind: 'question', content: '如果明年完成辅助巩固准备拔除右胸壁输液港，目前一直在服阿哌沙班 2.5 mg bid，拔港前是否需要短期调回 5 mg bid 还是直接维持并继续抗凝 3 个月？', sourceRef: '输液港将来拔管抗凝窗口', selectedForExport: true, addedOn: '2026-11-23' },
        { kind: 'checklist', content: '携带 10 月/11 月右锁骨下静脉彩超完全再通原件与奥希替尼/阿哌沙班用药核对清单', sourceRef: '复诊必带资料', selectedForExport: true, addedOn: '2026-11-23' }
      ],
      feelings: [
        { kind: 'feel', notedOn: '2026-06-19', topic: '听说输液港长血栓时特别担心要重新开刀拔管', body: '刚发现右胳膊肿的时候以为输液港白埋了，还得重新挨一刀。医生逐条核对了四项条件说可以保港吃药溶解，心里一下踏实很多。', author: '患者', private: true }
      ],
      reports: [
        { reportKey: 'RPT-B-01', title: '右锁骨下及腋静脉彩超 + 输液港胸片定位', kind: '血管超声 CUS', reportedOn: '2026-06-18', sourceState: '原件已登记', keyFinding: '锁骨下-腋静脉附壁血栓占据 82%，导管尖端位于 CAJ 正常，排除肺栓塞' },
        { reportKey: 'RPT-B-02', title: '保港抗凝满 4 个月锁骨下静脉彩超复查', kind: '血管超声 CUS', reportedOn: '2026-10-15', sourceState: '原件已登记', keyFinding: '3 级完全再通（残余 5%），输液港通畅无纤维蛋白鞘' }
      ],
      docs: [
        { name: '2026-06-18_输液港CRT超声与保港评估单.pdf', docType: '影像原件', docDate: '2026-06-18', state: '已核对' },
        { name: '2026-10-15_锁骨下静脉完全再通复查报告.pdf', docType: '影像原件', docDate: '2026-10-15', state: '已核对' }
      ],
      hospitals: [
        { name: '示范肿瘤中心', dept: '胸部肿瘤科 / 血管通路专病门诊', contact: '肿瘤血栓与输液港随访组' }
      ],
      emergencyHospitals: [
        { id: 'eh-b-1', group: 'catheter_port', rank: 1, name: '示范肿瘤中心血管通路门诊', dept: '胸部肿瘤科 / 输液港专病组', doctor: '林晓燕 副主任护师', phone: '021-60008801', distanceKm: 4.1, capabilityVerified: true, note: '专长输液港 CRT 保港四条件评估与超声定位维护' },
        { id: 'eh-b-2', group: 'onc_anticoag', rank: 1, name: '示范肿瘤中心胸部肿瘤科', dept: '肺癌靶向与抗凝 MDT 门诊', doctor: '吴振华 主任医师', phone: '021-60008812', distanceKm: 4.1, capabilityVerified: true, note: '奥希替尼联合阿哌沙班 DDI 药学核对' },
        { id: 'eh-b-3', group: 'pe_er_icu', rank: 1, name: '示范胸科医院急诊科', dept: '急诊呼吸重症监护室', doctor: '孙立伟 主任', phone: '021-60009120', distanceKm: 5.9, capabilityVerified: true, note: '24 小时 CTPA 与急性 PE 抢救通道' },
        { id: 'eh-b-4', group: 'vascular_interv', rank: 1, name: '示范综合医院血管外科', dept: '上肢/下肢深静脉介入组', doctor: '刘明远 副主任', phone: '021-60007730', distanceKm: 7.5, capabilityVerified: false, note: '待复核夜间介入值班电话' }
      ],
      scoreInputs: {
        date: '2026-11-27',
        tumorRisk: '1',
        plt: 196,
        hb: 130,
        wbc: 7.1,
        bmi: 22.8,
        ageYears: 54,
        heartRate: 74,
        sbpMmhg: 118,
        spo2Pct: 98,
        crUmol: 62,
        weightKg: 56,
        sex: 'female',
        cardioPulmFlag: '0',
        asymmetricSwellingFlag: '0',
        bedriddenSurgeryFlag: '0',
        hemoptysisFlag: '0',
        prevVteFlag: '1'
      },
      savedTrials: [
        { nctId: 'NCT04354155', recordId: 'CTGOV:NCT04354155', tierLabel: '字段都对得上', matchedCount: 4, checkedCount: 4, unknownCount: 1, statusNote: '登记状态，未核实' },
        { nctId: 'NCT03045406', recordId: 'CTGOV:NCT03045406', tierLabel: '字段都对得上', matchedCount: 3, checkedCount: 3, unknownCount: 1, statusNote: '登记状态，未核实' }
      ]
    }
  ]

  var EMERGENCY_HOSPITAL_GROUPS = [
    { key: 'pe_er_icu', label: '肺栓塞急诊溶栓与呼吸重症组' },
    { key: 'vascular_interv', label: '血管外科介入取栓与 IVCF 滤器组' },
    { key: 'onc_anticoag', label: '肿瘤抗凝与血小板管理组' },
    { key: 'catheter_port', label: '血管通路与输液港保港中心' }
  ]

  var VTE_INTERVENTION_PATHWAYS = [
    {
      key: 'DOAC_LMWH',
      title: '规范抗凝与 PLT <50 阶梯减量路径',
      subtitle: 'LMWH（依诺肝素/达肝素）与 DOACs（阿哌沙班/艾多沙班/利伐沙班）',
      badge: '一线基础抗凝',
      linkedGroup: 'onc_anticoag',
      dims: {
        indication: '无血流动力学不稳定及活动性大出血的 DVT / PE / CRT 一线标准抗凝',
        bleedingRisk: '消化道/泌尿道未切除原发灶优先 LMWH 或阿哌沙班，警惕 ISTH 2–3 级出血',
        pltThreshold: 'PLT ≥50 全量；25–49 停 DOACs 改 50% LMWH；<25 暂停抗凝',
        renalRule: 'CrCl 30–50 艾多沙班减半至 30 mg qd；<30 禁用部分 DOACs，LMWH 改 q24h',
        durationWindow: '至少 3–6 个月；活动性肿瘤或持续化疗/靶向期延长二级预防',
        monitoringKey: 'PLT、Hb、抗 Xa 活性、CrCl (Cockcroft-Gault)、CYP3A4/P-gp DDI'
      },
      reminders: [
        'PLT 跌破 50×10⁹/L 窗口时严禁继续全量 DOACs，须立即联系主诊医生按阶梯核对减量',
        '每次更换靶向/化疗或联用抗真菌药前，须核对 CYP3A4 与 P-gp 药物相互作用'
      ],
      doctorQuestions: [
        '当前原发灶出血风险与 CrCl 数值下，更适合继续 LMWH 还是转换/减量 DOACs？',
        '抗凝满 3–6 个月且超声完全再通后，延长维持阶段的最小有效剂量如何确定？'
      ]
    },
    {
      key: 'THROMBOLYSIS_CDT',
      title: '系统溶栓与导管介入取栓 CDT/PMT',
      subtitle: '高危/中高危肺栓塞或股青肿等危及肢体/生命急症路径',
      badge: '急诊抢救路径',
      linkedGroup: 'pe_er_icu',
      dims: {
        indication: '高危 PE（休克/低血压 SBP <90 mmHg）、难治性低氧或急性股青肿威胁肢体存活',
        bleedingRisk: '高出血风险；须严格排除近期颅内出血、脑转移出血及消化道活动性大出血',
        pltThreshold: '操作前常规要求 PLT ≥50–80×10⁹/L 且凝血/纤维蛋白原在安全窗',
        renalRule: '介入造影剂须评估 CrCl 与水化保护，防止顺铂/造影剂叠加急性肾损伤',
        durationWindow: '症状/休克发生后黄金数小时至 14 天急性窗内评估，越早血管再通获益越大',
        monitoringKey: 'SpO₂、静息心率、收缩压、NT-proBNP、cTnI、RV/LV 比值及穿刺点出血'
      },
      reminders: [
        '突发胸痛、呼吸困难、咯血或晕厥属于急诊红旗，请立即拨打 120 前往具备 24h CTPA 与抢救能力的医院',
        '携带既往脑转移/胃肠道原发灶出血史清单，供急诊与介入医生评估溶栓禁忌'
      ],
      doctorQuestions: [
        '目前右心负荷（RV/LV、cTnI、NT-proBNP）与氧合变化是否需要启动导管介入或半量溶栓评估？',
        '肿瘤既往病灶是否构成全身系统溶栓的绝对或相对禁忌？'
      ]
    },
    {
      key: 'IVCF_BRIDGE',
      title: '可回收下腔静脉滤器 IVCF 过渡与 2-8 周取出窗',
      subtitle: '急性近端 DVT/PE 合并抗凝绝对禁忌时的临时机械拦截桥接',
      badge: '临时桥接防线',
      linkedGroup: 'vascular_interv',
      dims: {
        indication: '急性近端 DVT/PE（尤其 2–4 周内）伴活动性大出血、PLT <25 暂停抗凝或急诊大手术前',
        bleedingRisk: '滤器本身不抗凝，但长期留置可能致下腔静脉血栓、滤器倾斜或穿孔',
        pltThreshold: '常用于 PLT <25–30×10⁹/L 无法安全抗凝的极端窗口期',
        renalRule: '置入与取出需少量造影剂，术前核对 SCr 与 CrCl 水化方案',
        durationWindow: '一旦恢复安全抗凝，务必在 2–8 周最佳取出窗内预约血管外科取出可回收滤器',
        monitoringKey: '滤器置入日期、2–8 周取出倒计时、下肢回流与恢复抗凝时间点'
      },
      reminders: [
        '可回收滤器不是终身植入物，恢复安全抗凝后应及时联系血管外科评估取出窗口',
        '在恢复足量抗凝前，滤器仅阻挡大块肺栓塞，仍需关注下肢深静脉血栓进展'
      ],
      doctorQuestions: [
        '当前血小板或出血情况稳定后，何时可以重启半量/全量抗凝并安排取出 IVCF 滤器？',
        '本次置入的可回收滤器型号与最长安全留置期限是多少周？'
      ]
    },
    {
      key: 'CRT_KEEP_PORT',
      title: '输液港/PICC 导管血栓保港抗凝与拔管四条件',
      subtitle: '中心静脉导管相关性血栓（CRT）保留通路标准核对路径',
      badge: '保港专护路径',
      linkedGroup: 'catheter_port',
      dims: {
        indication: '输液港（Port）或 PICC 周围锁骨下/腋静脉附壁血栓，仍需保留通路完成抗肿瘤治疗',
        bleedingRisk: '标准抗凝下整体出血可控；拔管前需确认无活动性出血且血栓趋稳',
        pltThreshold: 'PLT ≥50 可规范全量保港抗凝；PLT 25–49 须切换减半 LMWH 严密护航',
        renalRule: '根据 CrCl 适配阿哌沙班/艾多沙班或 LMWH 剂量，合并肾衰优先调整 LMWH',
        durationWindow: '保留期间持续抗凝；若拔除导管，拔管前后抗凝至少覆盖满 3 个月',
        monitoringKey: '双上臂周径差（鹰嘴上 10cm）、抽回血通畅度、CAJ 尖端位置、有无发热/局部红肿'
      },
      reminders: [
        'NCCN 保港四条件缺一不可：①仍需使用 ②抽回血/推注通畅 ③尖端位于 CAJ 正常 ④无导管相关性感染',
        '若出现寒战高热、港体局部红肿流脓或上腔静脉压迫肿胀加重，须立即就医评估拔管与抗感染'
      ],
      doctorQuestions: [
        '目前四项保港条件是否全部满足，本周期靶向/化疗能否继续通过该输液港安全给药？',
        '将来治疗结束准备拔除输液港前，抗凝药需要提前多少小时暂停及拔管后还要维持多久？'
      ]
    }
  ]

  global.DEMO_DATA = {
    TODAY: TODAY,
    METRIC_GROUPS: METRIC_GROUPS,
    METRIC_DEFS: METRIC_DEFS,
    TRIAL_SAMPLES: TRIAL_SAMPLES,
    EMERGENCY_HOSPITAL_GROUPS: EMERGENCY_HOSPITAL_GROUPS,
    VTE_INTERVENTION_PATHWAYS: VTE_INTERVENTION_PATHWAYS,
    profiles: profiles
  }
})(typeof window !== 'undefined' ? window : globalThis)
