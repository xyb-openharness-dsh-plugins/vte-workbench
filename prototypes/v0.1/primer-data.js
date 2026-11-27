/* 36 号 · 疾病概要（肿瘤相关静脉血栓栓塞症 Cancer-Associated Venous Thromboembolism · 小栓宝 VtePal · CX-007）
 * 四段固定顺序：definition → evidence → landscape → trend
 * 仅陈述公开指南与实采事实，不作诊断或个体推荐。 */
window.DISEASE_PRIMER = {
  disease: '肿瘤相关静脉血栓栓塞症（Cancer-Associated VTE：DVT / PE / CRT / SVT · ICD-10: I82 / I26）',
  brand: '小栓宝 VtePal',
  updated: '2026-11-27',
  disclaimer: '本概要基于公开医学指南与本地整理资料撰写（当前 0 患者访谈 · 0 临床审核），仅供肿瘤合并深静脉血栓、肺栓塞或输液港/PICC 血栓患者与家属复诊沟通准备，不构成诊断或抗凝处方推荐。急诊安全边界：如突发胸痛、呼吸困难/气促、咯血、晕厥或单侧肢体剧痛青紫发凉，请立即拨打 120 急诊救治！',
  sections: [
    {
      id: 'definition',
      title: '1. 定义与四大核心血栓场景',
      intro: '肿瘤相关静脉血栓栓塞症（Cancer-Associated Thrombosis, CAT / VTE）风险是非肿瘤人群的 4–7 倍，涵盖四大核心临床场景：下肢/上肢深静脉血栓形成（DVT，区分近端髂股腘与孤立性远端小腿肌间静脉血栓 IDDVT）、肺血栓栓塞症（PE，含症状性与胸部 CT 偶发性 PE，均须同等抗凝）、中心静脉导管/输液港相关性血栓（CRT）以及内脏静脉血栓（SVT：门静脉/肠系膜静脉/脾静脉）。',
      points: [
        '急诊红旗与安全边界：突发胸痛、呼吸困难、咯血、晕厥/低血压或患肢剧痛青紫发凉（警惕大面积肺栓塞或股青肿）必须立刻急诊求助，严禁自行按摩肿胀患肢或擅自停用/调整抗凝药。',
        'Khorana 血栓风险评分（0–6 分）与 sPESI 肺栓塞简化严重指数（0–6 分）：Khorana ≥2 分为门诊化疗中高危预防阈值（胃癌/胰腺癌 2 分，肺癌/淋巴瘤/妇科/膀胱/睾丸癌 1 分，PLT ≥350 / Hb <100 / WBC >11 / BMI ≥35 各 1 分）；肿瘤合并 PE 因携带恶性肿瘤史基线 sPESI 天然 ≥1 分，须结合心率 ≥110 bpm、SpO₂ <90%、SBP <100 mmHg 及右心室负荷（RV/LV、NT-proBNP、cTnI）精细分层。',
        '中心静脉导管/输液港相关性血栓（CRT）保留导管四条件原话：若导管仍需使用、抽回血及推注通畅、尖端位于 CAJ 正常且无导管相关血流感染（CRBSI），应保留导管并规范抗凝 ≥3 个月；确需拔管者拔管前须先抗凝 ≥5–7 天防血栓脱落。'
      ],
      sources: [
        {
          org: 'NCCN Clinical Practice Guidelines in Oncology',
          doc: 'Cancer-Associated Venous Thromboembolic Disease (VTE)',
          version: '公开指南条目',
          original: false,
          secondaryUrl: 'https://www.nccn.org/guidelines/category_3',
          note: '官方目录入口（需注册访问原件）'
        },
        {
          org: 'American Society of Clinical Oncology (ASCO)',
          doc: 'Venous Thromboembolism Prophylaxis and Treatment in Patients With Cancer',
          version: '2023–2025',
          original: false,
          secondaryUrl: 'https://www.asco.org/practice-patients/guidelines/supportive-care-and-treatment-related-issues',
          note: 'ASCO 肿瘤相关 VTE 支持治疗权威指南入口'
        }
      ]
    },
    {
      id: 'evidence',
      title: '2. 医学资料规范和指南情况',
      intro: '本工作台严格对照 NCCN、ASCO、ISTH 与 ESC 指南整理客观随访字段，仅原话照录超声/CTPA 报告、Khorana/sPESI 评分与医生抗凝医嘱，所有抗凝启停、减量及滤器/导管处置决策均归肿瘤科、血管外科与血液科主诊医生。',
      table: {
        head: ['机构', '文件', '版本 / 年份', '原件状态', '本台的用途'],
        rows: [
          ['NCCN', 'Cancer-Associated Venous Thromboembolic Disease Guidelines', '公开条目', { url: 'https://www.nccn.org/guidelines/category_3', kind: 'hub', text: '官方入口（需自行注册）↗', note: 'NCCN 支持治疗指南需官网注册后阅读，本台未随包分发原件' }, '对齐 DVT/PE/CRT/SVT 抗凝策略、Khorana/sPESI 原话、保留导管四条件与滤器窗口'],
          ['ISTH / ESC', 'ISTH 出血分级、血小板减少抗凝共识与 Villalta PTS 量表', '2019–2025 国际共识', { nolink: true, text: '公开文献口径已核', note: '对齐 ISTH 0–3 级出血分级、PLT <50×10⁹/L 减半 LMWH 窗口与 Villalta 0–33 分 PTS 标准' }, '明确 9 大随访指标分组及再通/水肿/出血 3 项离散散点字段'],
          ['NCI CTCAE', 'Common Terminology Criteria for Adverse Events', 'v5.0', { url: 'https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf', kind: 'pdf', text: '官方 PDF 原件 ↗' }, '血小板减少（PLT）、贫血（Hb）、转氨酶（ALT）/胆红素（TBIL）与出血事件对照'],
          ['ClinicalTrials.gov', '肿瘤相关 VTE（CAT）临床研究离线快照（6 项代表性研究）', '2026-11-27', { url: 'https://clinicaltrials.gov/search?cond=Cancer-Associated+Venous+Thromboembolism', kind: 'hub', text: '官方检索入口 ↗', note: '官方检索入口，本台仅保存离线快照供粗筛对账' }, '展示研究三要素与粗筛符合度（登记状态未核实）']
        ]
      },
      sources: [
        {
          org: 'NCCN',
          doc: 'Cancer-Associated Venous Thromboembolic Disease',
          version: '官方入口',
          entry: true,
          url: 'https://www.nccn.org/guidelines/category_3',
          note: 'NCCN 官网支持治疗指南目录（需注册）'
        },
        {
          org: 'NCI CTCAE',
          doc: 'CTCAE v5.0 Quick Reference',
          version: 'v5.0',
          original: true,
          kind: 'pdf',
          url: 'https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf',
          note: '公开 PDF 原件'
        }
      ]
    },
    {
      id: 'landscape',
      title: '3. 抗凝版图与三大高危安全防线',
      ordering: {
        mode: 'source-order',
        sourceUrl: 'https://www.asco.org/practice-patients/guidelines/supportive-care-and-treatment-related-issues',
        rationale: '严格按照 ASCO / NCCN / ISTH 公开指南结构，依次呈现 LMWH 与 DOACs 选药逻辑、血小板减少（<50×10⁹/L）防线、CrCl 肾功与 CYP3A4/P-gp 相互作用适配及可回收滤器指征，不作个体排序推荐。'
      },
      intro: '肿瘤患者抗凝治疗的核心是在「防止致死性肺栓塞/血栓复发」与「规避消化道/血小板减少大出血」之间保持动态平衡。',
      points: [
        'LMWH 与 DOACs 的个体化边界：非胃肠/非泌尿道未切除腔内肿瘤、CrCl ≥30 mL/min 且 PLT ≥50×10⁹/L 者，阿哌沙班/艾多沙班/利伐沙班（DOACs）与低分子肝素（LMWH）同为一线选择；但未切除的胃癌、食管胃结合部癌、结直肠癌或膀胱尿路上皮癌黏膜出血风险高，仍首选依诺肝素或达肝素等低分子肝素。',
        '化疗所致血小板减少（PLT <50×10⁹/L）阶梯防线：PLT ≥50×10⁹/L 维持全量抗凝；PLT 25–49×10⁹/L 暂停口服 DOACs，切换为减量 50% 的 LMWH（依诺肝素 0.5 mg/kg q12h）或输注血小板护航；PLT <25×10⁹/L 必须立即暂停一切抗凝药（急性近端血栓必要时评估可回收下腔静脉滤器 IVCF 过渡）。',
        'Cockcroft-Gault 肌酐清除率（CrCl）与肝功/DDI 核对：CrCl 30–50 mL/min 或体重 ≤60 kg 时艾多沙班必须由 60 mg 减半至 30 mg qd；CrCl <30 mL/min 禁用艾多沙班/利伐沙班，依诺肝素减为每日 1 次并监测抗 Xa 活性峰值（0.5–1.0 IU/mL）；同时核对伏立康唑、利福平、卡马西平等强效 CYP3A4/P-gp 相互作用。',
        '以上仅为公开指南中的常见抗凝与监测框架，不代表任何一项适合你；具体方案、减量与停药需要问你的医生。'
      ],
      sources: [
        {
          org: 'ASCO',
          doc: 'Venous Thromboembolism Prophylaxis and Treatment in Patients With Cancer',
          version: '2023–2025',
          original: false,
          url: 'https://www.asco.org/practice-patients/guidelines/supportive-care-and-treatment-related-issues',
          secondaryUrl: 'https://www.asco.org/practice-patients/guidelines/supportive-care-and-treatment-related-issues',
          note: '肿瘤相关 VTE 一级预防、DOACs/LMWH 选择与血小板减少处置循证指南'
        }
      ]
    },
    {
      id: 'trend',
      title: '4. 前沿研究与血栓后综合征（PTS）长期康复',
      intro: '国际多中心正加速验证长效抗凝血因子 XI/XIa 单克隆抗体（阿贝西单抗 Abelacimab，ASTER / MAGNOLIA 研究，每月 1 次给药实现「抗栓与止血解耦」）、低剂量 DOACs 延长二级预防及输液港保港抗凝真实世界证据。',
      points: [
        '可回收下腔静脉滤器（IVCF）取出闭环：滤器仅用于存在绝对抗凝禁忌的急性近端 DVT/PE，一旦禁忌解除恢复抗凝，须在 2–8 周窗口期评估微创取出，避免长期留置诱发滤器血栓。',
        'Villalta 评分（0–33 分）预防血栓后综合征（PTS）：急性血栓机化附壁、患肢消肿后，规范穿戴医用循序减压弹力袜并循序开展 6 分钟步行康复，可将 Villalta 评分控制在 <5 分（无 PTS）。',
        '情绪与照护私密隔离：每日皮下注射瘀斑焦虑、化疗期血小板波动担忧及家属照护压力记录默认开启三出口私密隔离，不进入导出与 AI 上下文。'
      ],
      sources: [
        {
          org: 'ClinicalTrials.gov',
          doc: 'Cancer-Associated Venous Thromboembolism Clinical Trials Registry',
          version: '2026-11-27 快照',
          original: false,
          url: 'https://clinicaltrials.gov/search?cond=Cancer-Associated+Venous+Thromboembolism',
          secondaryUrl: 'https://clinicaltrials.gov/search?cond=Cancer-Associated+Venous+Thromboembolism',
          note: '登记状态一律未核实，请以官方登记页与主诊医生核实为准'
        }
      ]
    }
  ]
}
