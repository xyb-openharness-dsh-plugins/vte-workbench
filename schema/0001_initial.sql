/* 肿瘤相关静脉血栓栓塞症（CAT / VTE · 小栓宝 VtePal · CX-007）规范化数据模型（schema.sql / 0001_initial）
 *
 * 家族四条契约：
 *   1. 看法恒不为结论（viewpoints 只是患者/家属视角记录，无 is_conclusion 列）；
 *   2. 显式 null ≠ 0：未知日期、缺失测量值一律 NULL，不用空串或 0 冒充；
 *   3. 更正只新增版本，不覆盖（事实表带 ver 与 superseded_by，历史行保留）；
 *   4. 事实四层不合并（原始文件 / 导入候选 / 核对事实 / 指标观测分表存放）。
 *
 * 肿瘤相关 VTE 数据层红线（0 判读列）：
 *   A. 全库不设任何判读类、分期推算类、危险度推算类或入选资格类列名；
 *   B. DVT/PE/CRT/SVT 解剖定位、Khorana 评分、sPESI 分层、保留导管四条件及滤器指征仅原话照录，工作台绝不推算；
 *   C. 9 大分组 22 项核心指标（含 RECANALIZATION_GRADE / EDEMA_GRADE / BLEEDING_GRADE 离散散点）仅存客观测量值与自带参考区间；
 *   D. 临床试验匹配仅存核对项数（matched_count / checked_count / unknown_count），pct 读时计算；
 *   E. 私密记录三出口隔离：所有含隐私敏感风险的表均设 is_private（feelings_logs 缺省为 1），
 *      读模型看板摘要 / 复诊导出 / AI 上下文三出口共用同一 filterPublicRecords() 强制排除 is_private=1。
 */

PRAGMA foreign_keys = ON;

/* ---------- 一、档案与页面目录（4） ---------- */

CREATE TABLE IF NOT EXISTS subjects (
  profile_key   TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  age_years     INTEGER,
  meta          TEXT,            -- 侧栏第二行（如 胃癌IV期 Khorana 4分 · 近端DVT+PE / 肺腺癌 · 输液港CRT保留导管）
  headline      TEXT,            -- 看板顶部客观事实摘要
  anchor_date   TEXT,            -- VTE 确诊或抗凝启治锚点（YYYY-MM-DD，无则 NULL）
  anchor_label  TEXT,            -- 如「近端DVT+PE 依诺肝素启治」「输液港 CRT 保留导管抗凝起点」
  action_plan   TEXT,            -- 医生行动计划【原话照录】，界面不生成；无则 NULL
  dash_keys     TEXT,            -- JSON 数组：看板快捷卡键序
  created_on    TEXT,
  is_demo       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS section_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  key         TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, key)
);

CREATE TABLE IF NOT EXISTS metric_defs (
  key           TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  category      TEXT NOT NULL,   -- 9大随访分组 key
  unit          TEXT NOT NULL,
  decimals      INTEGER NOT NULL DEFAULT 1,
  chart_mode    TEXT NOT NULL DEFAULT 'curve', -- curve（连续曲线） / dots（离散散点，不连折线）
  change_mode   TEXT NOT NULL DEFAULT 'pct',   -- pct / abs
  color         TEXT NOT NULL,
  ctcae_term    TEXT,            -- 关联 ISTH / CTCAE / NCCN 条目，无则 NULL
  note          TEXT,
  ord           INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS metric_group_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  category    TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, category)
);

/* ---------- 二、核心化验与监测指标（1） ---------- */

CREATE TABLE IF NOT EXISTS lab_results (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  metric_key    TEXT NOT NULL REFERENCES metric_defs(key),
  measured_on   TEXT,            -- YYYY-MM-DD，未知则 NULL
  care_phase    TEXT,            -- 急性确诊基线 / 抗凝第4周 / 抗凝第8周 / 抗凝满4个月 / 延长维持随访
  value         REAL,            -- 数值型测量值
  value_text    TEXT,            -- 补充文本
  unit          TEXT,
  ref_low       REAL,            -- 报告自带参考下限
  ref_high      REAL,            -- 报告自带参考上限
  method        TEXT,            -- 血管超声 CUS / CTPA / 免疫比浊 FEU / 发色底物法抗Xa / 血常规 / 生化
  org           TEXT,            -- 检验/影像机构或「患者自录」
  report_id     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  note          TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 三、肿瘤相关静脉血栓栓塞症（CAT / VTE）专属临床实体（7） ---------- */

/* 1. 肿瘤原发灶与 VTE 血栓分型、Khorana / sPESI / 导管原话照录 */
CREATE TABLE IF NOT EXISTS vte_diagnosis (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key            TEXT NOT NULL REFERENCES subjects(profile_key),
  specimen_date          TEXT,            -- 确诊血管超声/CTPA 报告日期
  thrombus_site_text     TEXT NOT NULL,   -- 责任静脉与受累解剖部位原话（髂股腘/肺动脉/锁骨下-腋静脉/门静脉）
  vte_subtype_text       TEXT NOT NULL,   -- DVT / PE / CRT / SVT 病历原话（工作台绝不推算）
  primary_cancer_text    TEXT,            -- 原发肿瘤病理、分期、原发灶是否切除及当前抗肿瘤方案原话
  khorana_verbatim_text  TEXT,            -- Khorana 门诊化疗血栓评分病历原话照录
  spesi_verbatim_text    TEXT,            -- sPESI 肺栓塞简化严重指数与右心负荷病历原话照录
  rv_strain_imaging_text TEXT,            -- CTPA / 超声心动图 RV/LV 比值与室间隔形态原话
  catheter_port_text     TEXT,            -- PICC / 输液港 Port 保留导管四条件或可回收滤器原话
  diagnosis_org          TEXT,
  report_ref             TEXT,
  is_private             INTEGER NOT NULL DEFAULT 0,
  ver                    INTEGER NOT NULL DEFAULT 1,
  superseded_by          INTEGER,
  created_on             TEXT
);

/* 2. 血管超声再通、D-二聚体与双肢对称周径随访评估记录 */
CREATE TABLE IF NOT EXISTS vessel_assessments (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key            TEXT NOT NULL REFERENCES subjects(profile_key),
  assessed_on            TEXT NOT NULL,
  timepoint_label        TEXT NOT NULL,   -- baseline / week_4 / week_8 / month_4 / month_6_followup
  thrombus_occlusion_pct REAL,            -- 责任静脉管腔血栓占据比例（%）
  recanalization_grade   INTEGER,         -- 血管超声血栓再通分级（0–3 离散节点）
  d_dimer_val            REAL,            -- 血浆 D-二聚体（mg/L FEU）
  limb_circ_diff_cm      REAL,            -- 患侧与健侧对称位置周径差（cm）
  edema_grade            INTEGER,         -- 患肢水肿临床分级（0–3 离散节点）
  ctpa_rv_note           TEXT,            -- 肺动脉 CTPA / 右心超声复查原话
  report_note_verbatim   TEXT,            -- 超声科/影像科报告原话照录
  lab_org                TEXT,
  note                   TEXT,
  is_private             INTEGER NOT NULL DEFAULT 0,
  ver                    INTEGER NOT NULL DEFAULT 1,
  superseded_by          INTEGER,
  created_on             TEXT
);

/* 3. 抗凝药物、血小板减少减量、保港抗凝与可回收滤器治疗历程 */
CREATE TABLE IF NOT EXISTS treatment_courses (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key      TEXT NOT NULL REFERENCES subjects(profile_key),
  course_kind      TEXT NOT NULL,     -- lmwh_enoxaparin_dalteparin / doac_apixaban_edoxaban_rivaroxaban / thrombocytopenia_stepdown_protocol / crt_keep_catheter_anticoag / retrievable_ivcf_filter_bridge / other
  title            TEXT NOT NULL,     -- 简短标签（用于一图秀泳道）
  regimen_text     TEXT,              -- 完整方案原话
  start_date       TEXT NOT NULL,
  end_date         TEXT,              -- NULL 表示进行中
  dose_adjust_cnt  INTEGER,           -- 抗凝剂量调整或桥接次数
  cycle_count      INTEGER,           -- 疗程月数/周期数
  cumulative_note  TEXT,              -- 关键剂量、CrCl/PLT 核对与滤器/导管备注
  status_text      TEXT,              -- 已完成 / 进行中 / 计划中 / 维持随访中
  org              TEXT,
  note             TEXT,
  is_private       INTEGER NOT NULL DEFAULT 0,
  ver              INTEGER NOT NULL DEFAULT 1,
  superseded_by    INTEGER,
  created_on       TEXT
);

/* 4. 肿瘤抗凝伴血小板减少（<50×10⁹/L）与 ISTH 出血事件专护日志 */
CREATE TABLE IF NOT EXISTS bleeding_plt_logs (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key           TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on             TEXT NOT NULL,
  plt_val               REAL,            -- 血小板计数（×10⁹/L，<50 触发减量/暂停核对）
  hb_val                REAL,            -- 血红蛋白浓度（g/L，降幅≥20 警惕 ISTH 大出血）
  bleeding_grade        INTEGER,         -- ISTH 出血分级（0–3 离散节点）
  anti_xa_val           REAL,            -- 抗 Xa 因子活性峰值（IU/mL）
  stepdown_action_note  TEXT,            -- 减半 LMWH / 暂停 DOACs / 恢复全量医嘱原话
  tpo_support_note      TEXT,            -- 海曲泊帕 / rhTPO / 血小板输注支持原话
  org                   TEXT,
  note                  TEXT,
  is_private            INTEGER NOT NULL DEFAULT 0,
  ver                   INTEGER NOT NULL DEFAULT 1,
  superseded_by         INTEGER
);

/* 5. 肺栓塞心肺氧合、sPESI 体征与右心负荷监护日志 */
CREATE TABLE IF NOT EXISTS pe_cardiopulm_logs (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key           TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on             TEXT NOT NULL,
  spo2_pct              REAL,            -- 静息不吸氧指脉氧饱和度（%）
  resting_hr            REAL,            -- 静息心率（bpm）
  nt_probnp_val         REAL,            -- NT-proBNP（pg/mL）
  ctni_val              REAL,            -- 高敏心肌肌钙蛋白 I（ng/mL）
  spesi_note            TEXT,            -- sPESI 评分项记录原话
  oxygen_echo_note      TEXT,            -- 氧疗支持、超声心动图 RV/LV 与呼吸症状原话
  org                   TEXT,
  note                  TEXT,
  is_private            INTEGER NOT NULL DEFAULT 0,
  ver                   INTEGER NOT NULL DEFAULT 1,
  superseded_by         INTEGER
);

/* 6. 肾功 CrCl（Cockcroft-Gault）、肝功与抗肿瘤-抗凝 DDI 核对日志 */
CREATE TABLE IF NOT EXISTS renal_ddi_logs (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key          TEXT NOT NULL REFERENCES subjects(profile_key),
  assessed_on          TEXT NOT NULL,
  regimen_cycle_text   TEXT,            -- 当前抗凝药 + 同步抗肿瘤方案
  scr_umol             REAL,            -- 血清肌酐（μmol/L）
  crcl_cg_mlmin        REAL,            -- Cockcroft-Gault 肌酐清除率（mL/min）
  alt_ul               REAL,            -- 丙氨酸氨基转移酶 ALT（U/L）
  tbil_umol            REAL,            -- 血清总胆红素 TBIL（μmol/L）
  body_weight_kg       REAL,            -- 体重（kg，≤60 kg 艾多沙班减量参考）
  ddi_check_note       TEXT,            -- CYP3A4 / P-gp 药物相互作用核对原话
  dose_rule_note       TEXT,            -- 肾肝功能对应的抗凝剂量核对原话
  org                  TEXT,
  note                 TEXT,
  is_private           INTEGER NOT NULL DEFAULT 0,
  ver                  INTEGER NOT NULL DEFAULT 1,
  superseded_by        INTEGER
);

/* 7. 输液港/PICC 保留条件、可回收滤器窗口与 Villalta PTS 康复日志 */
CREATE TABLE IF NOT EXISTS crt_pts_logs (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key            TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on              TEXT NOT NULL,
  villalta_score         INTEGER,         -- Villalta 血栓后综合征评分（0–33 分，<5 无 PTS）
  six_mwd_m              REAL,            -- 6 分钟步行距离（m）
  catheter_keep_note     TEXT,            -- PICC/输液港保留四条件核对原话
  ivcf_retrieval_note    TEXT,            -- 可回收下腔静脉滤器置入/取出倒计时原话
  compression_rehab_note TEXT,            -- 医用减压弹力袜、患肢抬高与康复步行要点
  note                   TEXT,
  is_private             INTEGER NOT NULL DEFAULT 0,
  ver                    INTEGER NOT NULL DEFAULT 1,
  superseded_by          INTEGER
);

/* ---------- 四、私密感受、复诊准备与临床试验（4） ---------- */

CREATE TABLE IF NOT EXISTS feelings_logs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  kind          TEXT NOT NULL,   -- feel / bleed_anxiety / injection_stress / family
  noted_on      TEXT NOT NULL,
  topic         TEXT,            -- 皮下注射瘀斑焦虑 / 突发气短担忧 / 血小板低期抗凝犹豫
  body          TEXT NOT NULL,
  author        TEXT,            -- 患者 / 家属
  is_private    INTEGER NOT NULL DEFAULT 1,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

CREATE TABLE IF NOT EXISTS visit_prep_items (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key         TEXT NOT NULL REFERENCES subjects(profile_key),
  item_kind           TEXT NOT NULL, -- question / checklist / reminder
  content             TEXT NOT NULL,
  source_ref          TEXT,          -- 来源说明（如 PLT <50 减量核对 / CrCl 艾多沙班转换 / 输液港保留评估）
  selected_for_export INTEGER NOT NULL DEFAULT 1,
  added_on            TEXT,
  answered_on         TEXT,          -- NULL = 待问
  is_private          INTEGER NOT NULL DEFAULT 0,
  ver                 INTEGER NOT NULL DEFAULT 1,
  superseded_by       INTEGER
);

CREATE TABLE IF NOT EXISTS trials_matches (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key       TEXT NOT NULL REFERENCES subjects(profile_key),
  nct_id            TEXT NOT NULL,
  record_id         TEXT NOT NULL,
  snapshot_date     TEXT NOT NULL,
  tier_label        TEXT NOT NULL, -- 字段都对得上 / 部分对得上 / 需补充信息 / 硬性条件不满足
  matched_count     INTEGER NOT NULL DEFAULT 0,
  checked_count     INTEGER NOT NULL DEFAULT 0,
  unknown_count     INTEGER NOT NULL DEFAULT 0,
  evidence_json     TEXT,
  status_note       TEXT NOT NULL DEFAULT '登记状态，未核实',
  is_saved          INTEGER NOT NULL DEFAULT 0,
  user_track_state  TEXT,          -- 在跟 / 准备问 / 已归档
  saved_on          TEXT,
  note              TEXT,
  UNIQUE (profile_key, nct_id)
);

CREATE TABLE IF NOT EXISTS viewpoints (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  scope         TEXT,
  body          TEXT NOT NULL,
  author        TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 五、资料档案、用药、医院与导入闭环（9） ---------- */

CREATE TABLE IF NOT EXISTS reports (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  report_key    TEXT,
  title         TEXT NOT NULL,
  kind          TEXT,            -- 血管超声 CUS / 肺动脉 CTPA / 凝血与抗Xa / 血常规与肝肾功
  reported_on   TEXT,
  source_state  TEXT,            -- 原件已登记 / 官方入口 / 未取得原件 / 仅题录
  key_finding   TEXT,            -- 报告原话摘录
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS hospitals (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  dept          TEXT,
  contact       TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS documents (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  doc_type      TEXT,
  doc_date      TEXT,
  state         TEXT,            -- 已登记 / 已核对 / 待核对
  file_path     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS meds (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  schedule_text TEXT,            -- 处方医嘱原文照录
  since_on      TEXT,
  note          TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

CREATE TABLE IF NOT EXISTS profile_facts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  fact_key      TEXT NOT NULL,
  fact_value    TEXT NOT NULL,
  fact_date     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  UNIQUE (profile_key, fact_key, ver)
);

CREATE TABLE IF NOT EXISTS import_batches (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  imported_on   TEXT,
  source_desc   TEXT,
  status        TEXT             -- pending / partial / done / failed
);

CREATE TABLE IF NOT EXISTS import_candidates (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  target_table  TEXT NOT NULL,
  payload       TEXT NOT NULL,
  in_use        INTEGER NOT NULL DEFAULT 0,
  is_private    INTEGER NOT NULL DEFAULT 0,
  review_note   TEXT
);

CREATE TABLE IF NOT EXISTS import_conflicts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  candidate_id  INTEGER REFERENCES import_candidates(id),
  conflict_kind TEXT,            -- duplicate / unit_mismatch / method_mismatch
  detail        TEXT,
  resolved_on   TEXT
);

CREATE TABLE IF NOT EXISTS app_setting (
  key        TEXT PRIMARY KEY,
  value      TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

/* ---------- 六、查询索引 ---------- */

CREATE INDEX IF NOT EXISTS idx_lab_profile_metric ON lab_results(profile_key, metric_key, measured_on);
CREATE INDEX IF NOT EXISTS idx_vte_diagnosis_profile ON vte_diagnosis(profile_key, specimen_date);
CREATE INDEX IF NOT EXISTS idx_vessel_assessments_profile ON vessel_assessments(profile_key, assessed_on);
CREATE INDEX IF NOT EXISTS idx_treatments_profile ON treatment_courses(profile_key, start_date);
CREATE INDEX IF NOT EXISTS idx_bleeding_plt_profile ON bleeding_plt_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_pe_cardiopulm_profile ON pe_cardiopulm_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_renal_ddi_profile ON renal_ddi_logs(profile_key, assessed_on);
CREATE INDEX IF NOT EXISTS idx_crt_pts_profile ON crt_pts_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_feelings_profile ON feelings_logs(profile_key, noted_on, is_private);
CREATE INDEX IF NOT EXISTS idx_visits_profile ON visit_prep_items(profile_key, added_on);
CREATE INDEX IF NOT EXISTS idx_trials_profile ON trials_matches(profile_key, is_saved);
