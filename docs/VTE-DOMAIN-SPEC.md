# 小栓宝 VtePal · 肿瘤相关静脉血栓栓塞症（CAT / VTE）专业医学架构简报（VTE-DOMAIN-SPEC）

> **工作台定位**：并发症线 CX-007 静脉血栓栓塞症（Cancer-Associated Venous Thromboembolism，`vte-workbench`，**小栓宝 VtePal**，关联 Issue `#180`）
> **诚实声明**：**0 患者/家属访谈 · 0 临床审核**。本工作台所含 NCCN Cancer-Associated Venous Thromboembolic Disease (v2.2024 / v1.2025)、ASCO / ESC / ISTH / CSCO 肿瘤相关静脉血栓栓塞症（CAT）指南分型（近端/远端下肢深静脉血栓 DVT、肺血栓栓塞症 PE 与 sPESI 风险分层、中心静脉导管/输液港相关性血栓 CRT 保留导管指征、内脏静脉血栓 SVT）、Khorana 血栓风险评估、伴肿瘤治疗相关性血小板减少（`<50×10⁹/L`）抗凝阶梯减量/暂停核对窗口、Cockcroft-Gault 肌酐清除率（CrCl）对 DOACs/LMWH 的剂量适配、ISTH 出血分级与 Villalta 血栓后综合征（PTS）随访及临床研究快照，**仅用于患者与家属复诊资料整理、随访记录归档与医患沟通准备**。
> **患者安全红线**：**如出现突发胸痛、呼吸困难/气促、咯血、晕厥/黑矇、心悸伴冷汗血压下降，或单侧肢体突发剧烈胀痛、皮肤青紫发凉（警惕致命性肺栓塞或蓝股肿），请立即拨打 120 或就近急诊科救治！本工具不提供在线自诊、不排除急性血栓，亦不提供抗凝处方推荐或自行停药/调量建议；所有抗凝药启停、减量及滤器/导管处置均须由主诊肿瘤科、血管外科或血液科医生评估决定。**

---

## 1. 硬性工程与命名空间契约（供 `@vte-builder` 与 `@vte-auditor` 对齐）

- `API_PREFIX = 'vte'`
- `PLUGIN_ID = 'vte-main'`
- `DB_FILE = 'vte_workbench.sqlite'`
- 前端全局命名空间：`window.VTE_APP`
- 临床试验粗筛全局导出：`globalThis.TRIAL_MATCH`（同时兼容 `TRIAL_MATCH.score(facts, prefs)` 与 `TRIAL_MATCH.score(TRIAL_MATCH.items(facts, prefs))`）
- 路由入口：`dsh/index.js` 注册 `'/vte'` 与 `'/api/vte'`，`src/client.js` 中 `UI_ENTRY = '/vte/'`（并同步编译 `lib/client.js` 与 `lib/version.js`）
- 门禁首两项：`package.json` 的 `check` 首两项必为 `node scripts/check-frontend-syntax.mjs . && node scripts/check-css-classes.mjs .`

---

## 2. 肿瘤相关静脉血栓栓塞症（CAT / VTE）核心临床场景与指南原话基线（NCCN / ISTH / ESC / ASCO）

恶性肿瘤患者发生静脉血栓栓塞症（VTE，合称**肿瘤相关血栓 Cancer-Associated Thrombosis, CAT**）的风险是非肿瘤人群的 4–7 倍，是肿瘤患者仅次于肿瘤进展本身的第二大死因。肿瘤细胞释放促凝微粒（组织因子 TF）、抗肿瘤药物（顺铂、抗血管生成 TKI/贝伐珠单抗、免疫检查点抑制剂、来那度胺、门冬酰胺酶）、中心静脉置管（PICC/Port）及手术制动共同构成 Virchow 三要素的高凝风暴。同时，肿瘤患者在抗凝期间发生 **ISTH 大出血**（尤其是未切除的胃肠道/泌尿生殖道原发灶黏膜出血）及 **化疗所致血小板减少症（CIT，`PLT <50×10⁹/L`）** 的风险亦显著高于普通 VTE 患者，必须在「血栓复发/肺栓塞致死防线」与「大出血防线」之间实施动态精细化平衡。

### 2.1 四大核心临床血栓场景与处置规范

| 核心场景（NCCN / ISTH 分类） | 解剖受累部位与影像确诊标准 | 危险度分层与临床特征 | 标准抗凝策略、疗程与特殊器械（导管/滤器）干预原则 |
|---|---|---|---|
| **下肢/上肢深静脉血栓形成**（**DVT**，Deep Vein Thrombosis，占 CAT 50%–60%） | • **近端下肢 DVT（Proximal DVT）**：累及**髂静脉、股总/股浅/股深静脉、腘静脉**；加压双功能彩色多普勒超声（CUS）示静脉管腔不可压缩、腔内实性回声及血流信号充盈缺损；<br>• **孤立性远端小腿肌间静脉血栓（IDDVT）**：局限于胫前、胫后、腓静脉或腓肠肌/比目鱼肌肌间静脉丛 | • **近端 DVT 脱落致致命性 PE 风险极高**；表现为患肢不对称肿胀（髌上 15cm / 髌下 10cm 周径差 `≥2.0 cm`）、深部胀痛、皮温升高；<br>• **危重极型——股青肿/蓝股肿（Phlegmasia Cerulea Dolens）**：髂股静脉全段急性广泛闭塞致静脉回流完全阻断、组织间隙高压压迫动脉，表现为**剧烈疼痛、全肢高度水肿、皮肤青紫发绀、足背动脉搏动减弱及间室综合征**（需急诊导管接触溶栓 CDT / 机械吸栓 PMT 挽救肢体！） | • **首选一线抗凝**：<br>  - **直接口服抗凝药（DOACs：阿哌沙班 Apixaban / 艾多沙班 Edoxaban / 利伐沙班 Rivaroxaban）**——适用于**非胃肠/非泌尿道腔内未切除肿瘤**且 `CrCl ≥30 mL/min`、`PLT ≥50×10⁹/L` 者；<br>  - **低分子肝素（LMWH：依诺肝素 Enoxaparin `1 mg/kg q12h` 或达肝素 Dalteparin `200 IU/kg→150 IU/kg qd`）**——**未切除胃癌/食管胃结合部癌/结直肠癌/膀胱尿路上皮癌首选**（因 DOACs 显著增加消化道/泌尿道黏膜大出血风险，SELECT-D / Hokusai VTE Cancer 证实阿哌沙班 CARAVAGGIO 相对更稳健但消化道未切除肿瘤仍以 LMWH 最安全）；<br>• **抗凝疗程**：至少 **3–6 个月**；只要**肿瘤处于活动期（Active Cancer）或仍在接受系统抗肿瘤治疗**，应持续延长抗凝并每 3 个月重评获益-出血比；<br>• **可回收下腔静脉滤器（Retrievable IVCF）严格指征**：**仅限于近端 DVT/PE 存在绝对抗凝禁忌（如活动性大出血、重度血小板减少 `<20–30×10⁹/L`、急诊高出血风险大手术前）**；一旦抗凝禁忌解除并恢复规范抗凝，**必须在置入窗口期（通常 2–8 周内）评估取出滤器**，严禁常规对已规范抗凝患者预防性置入永久滤器！ |
| **肺血栓栓塞症**（**PE**，Pulmonary Embolism，涵盖症状性 PE 与胸部 CT 偶发性 Incidental PE） | • **CT 肺动脉造影（CTPA）**：肺动脉主干（鞍状血栓 Saddle PE）、左/右肺动脉干、叶肺动脉、段或亚段肺动脉内充盈缺损；<br>• **超声心动图（TTE）与 CT 右心负荷评估**：右心室/左心室最大短轴直径比（**`RV/LV ratio ≥1.0`**）、室间隔「D 字征」受压扁平、三尖瓣反流估测肺动脉收缩压升高 | • **偶发性/无症状 PE（Incidental PE）**：肿瘤患者复查胸部增强 CT 评估疗效时偶然发现的肺叶/肺段乃至多发亚段 PE，其**血栓复发率与死亡率与症状性 PE 完全相同，必须按照症状性 PE 同等标准足量抗凝！**<br>• **简化肺栓塞严重指数（sPESI）结合右心负荷四级分层**（见 2.2 节原话）：<br>  - **高危（Massive PE）**：持续低血压（SBP `<90 mmHg` 或较基线下降 `≥40 mmHg` 持续 `>15 min`）或休克；<br>  - **中高危（Submassive / Intermediate-High Risk）**：血流动力学稳定，但 `sPESI ≥1 分` 且 **影像学右心室扩大（RV/LV `≥1.0`）与心肌标志物（`NT-proBNP ≥600 pg/mL` 或 `cTnI` 升高）双阳性**；<br>  - **中低危（Intermediate-Low Risk）**：`sPESI ≥1 分`，右心负荷或心肌标志物仅单项阳性或均阴性 | • **高危（伴休克/低血压）PE**：无溶栓禁忌者立即全身静脉溶栓（rt-PA 阿替普酶）或经导管介入碎栓/吸栓 + 普通肝素（UFH）静脉泵入；<br>• **中高危 PE**：住院严密心电氧合监护，**首选注射用低分子肝素（LMWH）或普通肝素（UFH）初始抗凝 48–72 小时**，待心率下降、`SpO₂ ≥95%`、右心负荷缓解及血流动力学稳定后再过渡至口服 DOACs 或继续 LMWH；<br>• **中低危 / 偶发性无右心功能不全 PE**：无消化道高出血风险、无严重肾损且生命体征平稳者，可直接启动阿哌沙班/利伐沙班或 LMWH 治疗 |
| **中心静脉导管 / 输液港相关性血栓**（**CRT**，Catheter-Related Thrombosis，PICC / 植入式静脉输液港 Port / CVC） | • 累及置管侧**腋静脉、锁骨下静脉、颈内静脉、头臂静脉（无名静脉）直至上腔静脉（SVC）**；<br>• 分为**附壁/管周血栓（Mural / Deep Vein Thrombosis）**、纤维蛋白鞘（Fibrin Sheath）与导管腔内血栓 | • 表现为置管侧上肢、肩部或颈部肿胀疼痛、胸壁浅表静脉曲张、输液港/PICC 抽回血困难或输液阻力增大；若蔓延至上腔静脉可引起**上腔静脉综合征（SVCS：颜面颈部水肿、球结膜充血、端坐呼吸）** | • **NCCN / ISTH 保留导管（Keep Catheter In Place）四大法定条件原话**（**严禁一发现导管血栓就盲目直接拔管！**）：<br>  1) **导管仍为抗肿瘤化疗/营养支持所必需（Mandatory / Needed）**；<br>  2) **导管功能良好（Functional：抽回血及推注通畅）**；<br>  3) **导管尖端位置正常（Well-positioned：位于上腔静脉下 1/3 与右心房交界 CAJ 处）**；<br>  4) **无合并导管相关性血流感染（No CRBSI / 局部化脓）且无危及肢体的重症静脉坏疽**。<br>• **满足上述 4 条时应保留导管并启动规范抗凝（LMWH 或 DOACs）**，只要导管留置体内，抗凝须持续至拔管后至少 3 个月（总抗凝疗程 `≥3 个月`）；<br>• **若导管已无使用需求或失功/感染需拔除**：NCCN 推荐**拔管前先行抗凝治疗 5–7 天**（以稳定血栓防止拔管机械摩擦导致血栓脱落引发肺栓塞），拔管后继续完成 **3 个月** 抗凝 |
| **内脏静脉血栓形成**（**SVT**，Splanchnic Vein Thrombosis：门静脉、肠系膜静脉、脾静脉、肝静脉） | • 腹部增强 CT / MRV 检出**门静脉主干及左右支（PVT）、肠系膜上静脉（SMVT）、脾静脉或肝静脉/下腔静脉肝段**充盈缺损（常见于肝细胞癌、胰腺癌、胆管癌、胃肠道肿瘤及骨髓增殖性肿瘤） | • **需首先在影像上严格鉴别「血栓（Bland Thrombus）」与「癌栓（Tumor Thrombus，动脉期强化、管腔膨胀并与原发瘤相连）」**：纯癌栓无抗凝指征，而真实血栓（或癌栓合并继发血栓）有抗凝指征；<br>• 急性肠系膜静脉血栓可致肠缺血坏死（剧烈腹痛、血便、乳酸升高）；慢性门静脉血栓常伴门脉高压与**食管胃底静脉曲张** | • **急性/亚急性期（症状或影像新发 `<4–8 周`）内脏静脉血栓**：若无活动性出血，推荐启动抗凝（**合并肝功能不全或食管胃底静脉曲张高风险者首选低分子肝素 LMWH**，因其半衰期短、可被鱼精蛋白部分逆转且不受肝脏 CYP3A4 代谢波动影响）；<br>• **置入抗凝前必须评估胃镜食管胃底静脉曲张程度**：中重度曲张者应先行内镜下套扎（EVL）或联用非选择性 β 受体阻滞剂（普萘洛尔/卡维地洛）预防曲张破裂出血后再稳妥抗凝 |

---

### 2.2 两大核心临床评分原话照录（sPESI 肺栓塞风险分层 & Khorana 肿瘤血栓风险评分）

工作台「首诊与血栓分型」「行动计划」及「科普/指南桥接」模块必须完整照录以下两大国际公认评分标准：

#### (1) 简化肺栓塞严重指数（Simplified Pulmonary Embolism Severity Index, **sPESI**）原话照录
> **sPESI 六项核心指标（每项满足计 `1 分`，不满足计 `0 分`，总分 `0–6 分`）**：
> 1. **年龄 `> 80 岁`**（`+1 分`）
> 2. **恶性肿瘤病史 / 活动期肿瘤**（`+1 分`，**注：所有肿瘤相关 PE 患者此项天然得 `1 分`**）
> 3. **慢性心力衰竭或慢性肺部疾病史**（`+1 分`）
> 4. **心率（脉搏） `≥ 110 次/分（bpm）`**（`+1 分`）
> 5. **收缩压（SBP） `< 100 mmHg`**（`+1 分`）
> 6. **动脉血氧饱和度（`SpO₂`） `< 90%`**（`+1 分`）
>
> **临床判读原话**：
> - **`sPESI = 0 分`（低危，30 天死亡率 `~1.0%`）**：仅见于非肿瘤无共病患者；
> - **`sPESI ≥ 1 分`（高危分层组，30 天死亡率 `~10.9%`）**：**由于活动期肿瘤患者天然携带「恶性肿瘤史（1 分）」，故肿瘤合并 PE 患者基线 `sPESI` 均 `≥1 分`！** 临床必须进一步结合 **心率（`<110 bpm`）、收缩压（`≥100 mmHg`）、指脉氧（`SpO₂ ≥90%`）、CTPA/超声心动图右心室负荷（`RV/LV 比值`）及心肌标志物（`NT-proBNP`、`cTnI`）** 细分为「中高危（伴右心室负荷过重+心肌损伤）」与「中低危（无右心负荷过重及心肌损伤）」。

#### (2) Khorana 门诊化疗患者静脉血栓风险评估模型（**Khorana Score**）原话照录
> **Khorana 五项化疗前基线指标（总分 `0–6 分`）**：
> 1. **原发肿瘤部位（Site of Cancer）**：
>    - **极高危部位（Very High Risk，计 `+2 分`）**：**胃癌、胰腺癌**（含食管胃结合部腺癌）；
>    - **高危部位（High Risk，计 `+1 分`）**：**肺癌、淋巴瘤、妇科恶性肿瘤（卵巢癌/子宫内膜癌/宫颈癌）、膀胱癌/尿路上皮癌、睾丸癌**；
>    - 其他肿瘤部位（如乳腺癌、前列腺癌等，计 `0 分`）。
> 2. **化疗前血小板计数（Pre-chemotherapy Platelet count） `≥ 350 × 10⁹/L`**（`+1 分`）
> 3. **血红蛋白（Hemoglobin） `< 100 g/L`（`< 10 g/dL`）或正在使用促红细胞生成素（ESA）**（`+1 分`）
> 4. **化疗前白细胞计数（Pre-chemotherapy Leukocyte count） `> 11 × 10⁹/L`**（`+1 分`）
> 5. **体重指数（BMI） `≥ 35 kg/m²`**（`+1 分`）
>
> **风险分层与指南推荐原话（NCCN / ASCO / AVERT & CASSINI 研究）**：
> - **低危（`0 分`）**：6 个月症状性 VTE 发生率 `0.3%–0.8%`，门诊无需常规药物预防；
> - **中危（`1–2 分`）**：6 个月 VTE 发生率 `1.8%–2.0%`；其中 **`Khorana ≥ 2 分`（中高危/高危阈值）** 的门诊系统抗肿瘤治疗患者，若无高出血风险及药物相互作用，NCCN/ASCO 指南建议可与患者讨论采用 **阿哌沙班（Apixaban `2.5 mg bid`）、利伐沙班（Rivaroxaban `10 mg qd`）或低分子肝素（LMWH）** 进行一级血栓预防；
> - **高危（`≥ 3 分`）**：6 个月 VTE 发生率高达 **`6.7%–12.0%`**，强烈推荐在排查出血禁忌后实施药物血栓预防与高频下肢超声/D-二聚体监测。

---

### 2.3 肿瘤抗凝三大高危生死防线：血小板减少（`<50×10⁹/L`）、肾功能（CrCl）与消化道黏膜出血

1. **肿瘤抗凝伴血小板减少（CIT）阶梯剂量调整原话（NCCN / ISTH SSC 黄金共识）**：
   - **`PLT ≥ 50 × 10⁹/L`**：**全量标准治疗性抗凝**（LMWH `100%` 治疗剂量，如依诺肝素 `1 mg/kg q12h`，或标准剂量 DOACs），无需减量；
   - **`PLT 25 ~ 49 × 10⁹/L`（即 `<50 × 10⁹/L` 核心减量/转换核对窗口！）**：
     - **先暂停直接口服抗凝药（DOACs：利伐沙班/艾多沙班/阿哌沙班，因 DOACs 在 `PLT <50×10⁹/L` 缺乏安全数据且黏膜出血风险高）**，统一转换为半衰期短、剂量可精确滴定的**低分子肝素（LMWH）**！
     - **若为急性期高危血栓（确诊 `<30 天` 的近端 DVT 或症状性 PE）**：在输注单采血小板维持 `PLT ≥ 40–50 × 10⁹/L` 保护下给予全量 LMWH；若血小板输注无法维持，采用 **减量 `50%` 治疗剂量 LMWH（依诺肝素 `0.5 mg/kg q12h`）**；
     - **若为亚急性/慢性期或低危血栓（确诊 `>30 天`、远端小腿肌间血栓 IDDVT 或导管血栓 CRT）**：直接采用 **减量 `50%` 治疗剂量或预防剂量 LMWH（如依诺肝素 `0.5 mg/kg q12h` 或 `40 mg qd`）**；
   - **`PLT < 25 × 10⁹/L`（或 `<30 × 10⁹/L` 伴出血倾向）**：**必须立即暂时停用一切抗凝药物！** 若患者同时处于急性近端髂股 DVT/PE（`<2–4 周`）极高脱落期且无法通过输注血小板维持抗凝，需请介入/血管外科会诊评估置入**可回收下腔静脉滤器（Retrievable IVCF）**过渡，待血小板回升至 `≥50 × 10⁹/L` 后恢复抗凝并择期取出滤器。
2. **Cockcroft-Gault 肌酐清除率（CrCl）对抗凝药物的法定剂量适配**：
   - **`CrCl ≥ 50 mL/min`**：LMWH 与 DOACs 均可按标准剂量使用；
   - **`CrCl 30 ~ 49 mL/min`（中度肾功能不全）**：**艾多沙班（Edoxaban）必须由 `60 mg qd` 减半至 `30 mg qd`**（同样适用于体重 `≤60 kg` 或联用强效 P-gp 抑制剂者）；LMWH 与利伐沙班/阿哌沙班需密切监测抗 Xa 活性（`ANTI_XA_LEVEL`）；
   - **`CrCl 15 ~ 29 mL/min`**：避免使用艾多沙班/达比加群；依诺肝素若使用需减量至 `1 mg/kg q24h`（由 q12h 改为每日 1 次）并强制根据**抗 Xa 因子活性（峰值目标 `0.5–1.0 IU/mL`，谷值 `<0.2 IU/mL`）**滴定防蓄积出血；
   - **`CrCl < 15 mL/min` 或透析**：禁用所有 DOACs，首选经肝网状内皮系统清除的**普通肝素（UFH，根据 APTT 监测）**。

---

## 3. 九大随访指标分组架构（含 5 点趋势示例数据与离散散点示例）

为全面覆盖肿瘤相关 VTE 从血管超声管腔阻塞度与再通分级、D-二聚体动态监测、双肢对称周径差与水肿分级、肺栓塞心肺氧合与右心负荷（`SpO₂` / 静息心率 / `NT-proBNP` / `cTnI`）、化疗所致血小板减少（`<50×10⁹/L`）防线、ISTH 出血分级、抗 Xa 活性与凝血功能、Cockcroft-Gault 肌酐清除率（CrCl）肾功适配、肝功能与 CYP3A4/P-gp 药物相互作用，到远期 Villalta 血栓后综合征（PTS）与 6 分钟步行距离的全周期管理，本架构严格定义 **9 大医学随访指标分组（共 22 项明细指标）**。

> **工程映射说明（供 `@vte-builder` 实现 `METRIC_GROUPS` 与 `METRIC_DEFS`）**：
> - Builder 必须在 `prototypes/v0.1/demo-data.js`、`public/app.js` 与 `lib/db.mjs` 中完整实现下方 **9 大分组（22 项指标）**。
> - 为保证一图秀右侧末端标签零重叠（`padR >= 168`）并同时展示连续曲线（`chartMode: 'curve'`）与离散散点（`chartMode: 'dots'`），下方为每组指标均提供了完整的 **5 点纵向趋势示例数据**，其中**分组 1（`RECANALIZATION_GRADE` 静脉超声血栓再通分级 0–3 级）**、**分组 2（`EDEMA_GRADE` 患肢凹陷性水肿分级 0–3 级）** 与 **分组 5（`BLEEDING_GRADE` ISTH 出血事件分级 0–3 级）** 明确采用离散散点模式（**`chartMode: 'dots'`**，只画圆点不连折线）。

### 3.1 九大随访指标分组总览表

| 分组序号 | 分组 Key (`category`) | 分组中文名称 (`catTitle`) | 核心指标键 (`key`) | 指标中文名 (`title`) | 英文缩写 | 单位 | 参考范围 / 临床判读阈值 | 图表模式 (`chartMode`) |
|---:|---|---|---|---|---|---|---|---|
| **组 1** | `thrombus_burden_recanal` | 血栓溶解与血管超声负荷 | `THROMBUS_OCCLUSION_PCT`<br>`D_DIMER`<br>`RECANALIZATION_GRADE` | 超声责任静脉管腔血栓占据比例<br>血浆 D-二聚体定量（FEU）<br>血管超声血栓再通分级 | Occlusion<br>D-Dimer<br>Recanalization | `%`<br>`mg/L FEU`<br>`级` (0–3) | **管腔占据比**：`<10%` 为基本完全再通，`≥80%–100%` 为急性完全/次全闭塞；**D-Dimer**：正常 `<0.50 mg/L FEU`（急性 VTE 常 `>3.0–15.0`，抗凝有效时呈指数级回落；若抗凝期或停药后再次陡升 `>2.0` 警惕血栓复发）；**`RECANALIZATION_GRADE`（离散 0–3 级）**：`0 级` = 完全闭塞/无血流通过（占据 `90%–100%`）· `1 级` = 轻度部分再通（星点/细条血流，管腔恢复 `<50%`）· `2 级` = 显著部分再通（管腔恢复 `50%–89%`，残余附壁陈旧血栓）· `3 级` = 完全再通/管腔通畅（管腔恢复 `≥90%–100%`） | `curve`（`THROMBUS_OCCLUSION_PCT` / `D_DIMER`）<br>**`dots`（`RECANALIZATION_GRADE` 离散散点）** |
| **组 2** | `limb_circ_edema` | 双肢对称周径差与水肿 | `LIMB_CIRC_DIFF`<br>`EDEMA_GRADE` | 患侧与健侧肢体对称位置周径差<br>患肢水肿临床分级 | Limb ΔCirc<br>Edema Grade | `cm`<br>`级` (0–3) | **双肢周径差（`LIMB_CIRC_DIFF`）**：下肢取髌骨上缘 15cm（大腿）或髌骨下缘 10cm（小腿最粗处），上肢取鹰嘴上 10cm，正常对称差值 `<1.0 cm`（`≥2.0 cm` 提示显著深静脉回流受阻，Wells 评分小腿周径差 `>3.0 cm` 计 1 分）；**`EDEMA_GRADE`（离散 0–3 级）**：`0 级` = 无水肿（双肢对称）· `1 级` = 轻度凹陷性水肿（局限于足背/踝部或手背，抬高可消退）· `2 级` = 中度张力性水肿（累及小腿肚/前臂，下午加重）· `3 级` = 重度全肢肿胀（累及大腿/全上臂，皮肤紧绷发亮甚至伴张力性水疱/股青肿预警） | `curve`（`LIMB_CIRC_DIFF`）<br>**`dots`（`EDEMA_GRADE` 离散散点）** |
| **组 3** | `pe_cardiopulmonary_strain` | 肺栓塞心肺氧合与右心负荷 | `SPO2_PCT`<br>`RESTING_HR`<br>`NT_PROBNP`<br>`CTNI_LEVEL` | 静息不吸氧指脉氧饱和度<br>静息心率（sPESI 核心项）<br>N末端B型利钠肽原（右心室负荷）<br>高敏心肌肌钙蛋白 I（右心微梗死） | SpO₂<br>Resting HR<br>NT-proBNP<br>cTnI | `%`<br>`bpm`<br>`pg/mL`<br>`ng/mL` | **SpO₂**：正常 `95%–100%`（**`<90%` 为 sPESI 阳性危重项 `+1 分`**，需即刻氧疗并排查大面积 PE）；**静息心率**：正常 `60–99 bpm`（**`≥110 bpm` 为 sPESI 阳性项 `+1 分`**，窦性心动过速常为急性 PE 最早体征）；**NT-proBNP**：正常 `<125 pg/mL`（急性 PE 右心室后负荷骤增室壁牵张时 `≥600 pg/mL` 提示中高危右心功能不全）；**cTnI**：正常 `<0.040 ng/mL`（`≥0.040 ng/mL` 提示右心室缺血微损伤，联合 RV/LV `≥1.0` 定为中高危 PE） | `curve` |
| **组 4** | `thrombocytopenia_safety` | 肿瘤抗凝伴血小板减少防线 | `PLT`<br>`HB` | 血小板计数（`<50×10⁹/L` 抗凝减量/暂停窗口）<br>血红蛋白浓度（隐匿失血与 Khorana 项） | PLT<br>Hb | `×10⁹/L`<br>`g/L` | **PLT（肿瘤抗凝第一生死红线）**：正常 `100–300 ×10⁹/L`；**`≥50 ×10⁹/L` 允许全量标准抗凝**；**`25–49 ×10⁹/L`（`<50×10⁹/L` 预警窗口）必须暂停 DOACs 并切换为减量 `50%` 的低分子肝素（LMWH）或输注血小板护航**；**`<25 ×10⁹/L` 必须立即暂停一切抗凝药**（急性近端血栓必要时置入可回收下腔静脉滤器 IVCF 过渡）；**Hb**：正常 `120–160 g/L`（基线 `<100 g/L` 为 Khorana `+1 分`；抗凝期若无故较前下降 `≥20 g/L` 高度满足 **ISTH 大出血** 标准，必须立即排查消化道/腹膜后隐匿出血！） | `curve` |
| **组 5** | `isth_bleeding_events` | 出血风险与 ISTH 出血事件 | `BLEEDING_GRADE` | ISTH 国际血栓与止血学会出血事件分级 | ISTH Bleeding | `级` (0–3) | **`BLEEDING_GRADE`（离散 0–3 级，ISTH 标准）**：`0 级` = **无出血**（大便潜血阴性，皮肤黏膜无瘀斑）· `1 级` = **轻微出血（Minor Bleeding）**（注射部位皮下小瘀斑、刷牙偶发微量牙龈渗血，无需医疗干预及停药）· `2 级` = **临床相关非大出血（CRNMB）**（未达大出血标准但需医疗就诊/内镜止血或短暂中断/减量抗凝，如鼻衄需填塞、肉眼血尿、黑便/痔出血但 Hb 降幅 `<20 g/L`）· `3 级` = **ISTH 大出血（Major Bleeding）**（致死性出血，或关键部位如颅内/椎管内/心包/腹膜后出血，或导致 **Hb 下降 `≥20 g/L` 及/或需输注 `≥2 U` 红细胞**，必须立即停用抗凝药并启用逆转剂如鱼精蛋白/Andexanet alfa/PCC） | **`dots`（`BLEEDING_GRADE` 离散散点）** |
| **组 6** | `anticoag_pk_coag` | 抗凝药代与凝血功能 | `ANTI_XA_LEVEL`<br>`APTT`<br>`INR_VALUE`<br>`FIBRINOGEN` | 血浆抗 Xa 因子活性（LMWH/DOACs 峰谷监测）<br>活化部分凝血活酶时间<br>凝血酶原时间国际标准化比值<br>血浆纤维蛋白原浓度 | Anti-Xa<br>APTT<br>INR<br>FIB | `IU/mL`<br>`s`<br>`比值`<br>`g/L` | **抗 Xa 活性（`ANTI_XA_LEVEL`）**：未抗凝基线 `<0.05 IU/mL`；依诺肝素 `1 mg/kg q12h` 皮下注射后 4 小时**治疗峰值目标 `0.50–1.00 IU/mL`**（每日 1 次给药峰值 `1.0–2.0 IU/mL`），给药前谷值 `<0.20 IU/mL`（肾功不全、极端体重 `<40kg` / `>100kg` 或减量期必查）；**APTT**：正常 `25.0–37.0 s`（UFH 泵入时目标 `1.5–2.5×` 基线）；**INR**：未用华法林正常 `0.85–1.15`（DOACs 可致 INR 轻度非特异波动 `1.1–1.4`，不作调量依据）；**FIB**：正常 `2.00–4.00 g/L`（肿瘤高凝期常 `>4.5 g/L`；若骤降至 `<1.5 g/L` 伴 PLT 下降需警惕肿瘤相关性 DIC） | `curve` |
| **组 7** | `renal_crcl_dosing` | 肾小球滤过率与 DOACs/LMWH 适配 | `SERUM_CREATININE`<br>`CRCL_CG` | 血清肌酐（顺铂/造影剂肾损监测）<br>Cockcroft-Gault 肌酐清除率 | SCr<br>CrCl (C-G) | `μmol/L`<br>`mL/min` | **血清肌酐（SCr）**：正常 `44–106 μmol/L`；**肌酐清除率（`CRCL_CG`，所有抗凝临床试验法定公式）**：`≥60 mL/min` 肾功良好，标准给药；**`30–50 mL/min` 艾多沙班必须减半至 `30 mg qd`**；**`<30 mL/min` 禁用艾多沙班/利伐沙班，依诺肝素须减量为每日 1 次（`1 mg/kg q24h`）并监测抗 Xa 活性**；`<15 mL/min` 转换普通肝素 UFH | `curve` |
| **组 8** | `hepatic_ddi_safety` | 抗肿瘤-抗凝相互作用与肝功 | `ALT`<br>`TBIL` | 丙氨酸氨基转移酶（DILI 与 CYP3A4 评估）<br>血清总胆红素（Child-Pugh 抗凝红线） | ALT<br>TBIL | `U/L`<br>`μmol/L` | **ALT**：正常 `7–40 U/L`；**TBIL**：正常 `3.4–20.5 μmol/L`。**临床红线**：DOACs（利伐沙班、阿哌沙班）65% 经肝脏 CYP3A4 及 P-糖蛋白（P-gp）代谢，**Child-Pugh B/C 级肝硬化或肝转移致 `TBIL >2×ULN`（`>41 μmol/L`）伴凝血障碍、或 `ALT >3×ULN` 时禁用 DOACs，应改用不经肝酶代谢的 LMWH**；同时须排查强效 CYP3A4/P-gp 抑制剂（伏立康唑、泊沙康唑、伊曲康唑、利托那韦）或诱导剂（利福平、卡马西平、苯妥英钠、恩扎卢胺）与 DOACs 的相互作用 | `curve` |
| **组 9** | `pts_villalta_function` | 血栓后综合征 PTS 与活动 | `VILLALTA_SCORE`<br>`6MWD` | Villalta 血栓后综合征（PTS）评分<br>6 分钟步行距离（心肺与下肢功能恢复） | Villalta<br>6MWD | `分` (0–33)<br>`m` | **Villalta 评分（`0–33 分`，5 项主观症状：疼痛/痉挛/沉重感/感觉异常/瘙痒 + 6 项客观体征：胫前水肿/皮肤硬结/色素沉着/发红/静脉曲张/小腿挤压痛，每项 0–3 分）**：**`0–4 分` = 无 PTS** · **`5–9 分` = 轻度 PTS** · **`10–14 分` = 中度 PTS** · **`≥15 分` 或合并静脉性溃疡 = 重度 PTS**；**6MWD**：健康成人 `>450–550 m`（急性 PE/近端 DVT 期禁止剧烈活动，待抗凝稳定、血栓机化附壁后逐步恢复至 `>420 m`） | `curve` |

---

### 3.2 九大分组核心指标临床意义与 5 点纵向趋势 / 离散散点完整示例数据

以下提供每组代表性核心指标的医学释义与 **5 个标准随访时间点（`2026-06` 急性 VTE 确诊与抗凝启动基线 → `2026-07` 抗凝第 4 周暨化疗骨髓抑制期血小板减少 `<50×10⁹/L` 阶梯减量窗口 → `2026-08` 抗凝第 8 周恢复全量/桥接 DOACs 及滤器取出评估 → `2026-10` 抗凝满 3–4 个月血管超声再通里程碑 → `2026-11` 延长抗凝期满 5–6 个月 PTS 与肿瘤随访）** 的真实临床质感数据，供 Builder 直接写入 SQLite 种子与 `prototypes/v0.1/demo-data.js`。

#### 分组 1：血栓溶解与血管超声负荷（`thrombus_burden_recanal`）—— **含离散散点 `RECANALIZATION_GRADE` (`chartMode: 'dots'`)**
- **核心指标**：
  1. `THROMBUS_OCCLUSION_PCT`（彩色多普勒超声责任深静脉管腔残余血栓横截面占据比例，`%`，`chartMode: 'curve'`）；
  2. `D_DIMER`（血浆 D-二聚体定量，免疫比浊法 FEU，`mg/L FEU`，正常 `<0.50`，`chartMode: 'curve'`）；
  3. `RECANALIZATION_GRADE`（血管超声深静脉血栓再通综合分级，`级`，0–3 级，**`chartMode: 'dots'` 离散散点**）。
- **临床意义**：
  - **`RECANALIZATION_GRADE` 四级离散标准（0–3 级）**：
    - `0 级` = **完全闭塞（Complete Occlusion）**：责任静脉管腔 `90%–100%` 被低回声急性血栓填满，探头加压完全不可压缩，CDFI 无血流信号通过；
    - `1 级` = **轻度部分再通（Minimal Partial Recanalization）**：血栓开始机化回缩，管腔边缘出现星点状或细条状血流信号，管腔横截面血栓占据比仍 `>50%`（再通率 `<50%`）；
    - `2 级` = **显著部分再通（Substantial Recanalization）**：管腔内可见宽幅连续带状血流通过，血栓回声增强并紧贴管壁（陈旧性附壁血栓），残余管腔占据比降至 `11%–49%`（再通率 `50%–89%`）；
    - `3 级` = **完全再通 / 管腔通畅（Complete Recanalization）**：责任静脉管腔几乎完全恢复通畅（残余纤维条索占据 `<10%`，再通率 `≥90%–100%`），血流充盈良好。
- **5 点趋势与离散散点示例数据**：
  - **档案 A（周建平 · 63 岁男性 · 胃窦低分化腺癌 IV 期 `Khorana 3 分` 高危 · 突发左下肢近端股总-股浅-腘静脉 DVT 合并肺动脉右叶及双下叶段动脉偶发性 PE `sPESI 2 分` · 因未切除胃原发灶首选依诺肝素 LMWH 抗凝，经历 C3 化疗后 `PLT 36×10⁹/L` 减半抗凝，3–5 个月实现深静脉显著/完全再通且肺动脉血栓完全吸收）**：
    - `2026-06-12`（急性左下肢近端 DVT + 偶发性 PE 确诊基线）：`THROMBUS_OCCLUSION_PCT = 95.0 %`（左侧股浅及腘静脉完全闭塞）· `D_DIMER = 12.80 mg/L FEU` · `RECANALIZATION_GRADE = 0 级`（完全闭塞，启动依诺肝素 `1 mg/kg q12h`）
    - `2026-07-10`（抗凝第 4 周 · SOX 化疗后骨髓抑制期）：`THROMBUS_OCCLUSION_PCT = 62.0 %`（血栓机化附壁，无漂浮尾端）· `D_DIMER = 3.45 mg/L FEU` · `RECANALIZATION_GRADE = 1 级`（轻度部分再通，管腔边缘出现带状血流）
    - `2026-08-14`（抗凝第 8 周 · 血小板恢复后全量 LMWH）：`THROMBUS_OCCLUSION_PCT = 32.0 %` · `D_DIMER = 1.18 mg/L FEU` · `RECANALIZATION_GRADE = 2 级`（显著部分再通，再通率 `68%`）
    - `2026-10-09`（抗凝满 4 个月 · 胃原发灶转化手术切除后过渡至艾多沙班 `30 mg qd`）：`THROMBUS_OCCLUSION_PCT = 14.0 %`（仅腘静脉后壁薄层陈旧纤维增厚，胸部增强 CT 复查双肺动脉分支充盈缺损完全消失！）· `D_DIMER = 0.62 mg/L FEU` · `RECANALIZATION_GRADE = 2 级`（接近完全再通）
    - `2026-11-20`（抗凝满 5.5 个月随访）：`THROMBUS_OCCLUSION_PCT = 6.0 %` · `D_DIMER = 0.44 mg/L FEU`（`<0.50` 恢复正常基线）· `RECANALIZATION_GRADE = 3 级`（左下肢深静脉完全再通）
  - **档案 B（林婉清 · 54 岁女性 · 右肺腺癌 IIIB 期 `EGFR L858R` + 右胸壁植入式静脉输液港 Port · 并发右侧锁骨下-腋静脉导管相关性血栓 CRT 合并右下肢孤立性肌间静脉血栓，`sPESI 1 分` · 满足保留输液港 4 大条件，采用「保留 Port 导管 + 依诺肝素 7 天桥接阿哌沙班 `10 mg→5 mg bid` 规范抗凝」，3 个月锁骨下静脉完全再通且输液港全程通畅）**：
    - `2026-06-18`（右侧输液港 CRT 确诊基线）：`THROMBUS_OCCLUSION_PCT = 82.0 %`（右侧锁骨下静脉及腋静脉围绕导管外壁次全闭塞性附壁血栓，但导管尖端位于 CAJ 正常且抽回血通畅）· `D_DIMER = 6.40 mg/L FEU` · `RECANALIZATION_GRADE = 0 级`（次全闭塞）
    - `2026-07-16`（保留输液港 + 阿哌沙班 `5 mg bid` 抗凝满 4 周）：`THROMBUS_OCCLUSION_PCT = 45.0 %` · `D_DIMER = 1.85 mg/L FEU` · `RECANALIZATION_GRADE = 2 级`（血栓快速退缩过半，输液港推注无阻力）
    - `2026-08-20`（抗凝满 8 周）：`THROMBUS_OCCLUSION_PCT = 18.0 %` · `D_DIMER = 0.78 mg/L FEU` · `RECANALIZATION_GRADE = 2 级`
    - `2026-10-15`（抗凝满 4 个月超声复查）：`THROMBUS_OCCLUSION_PCT = 5.0 %` · `D_DIMER = 0.42 mg/L FEU` · `RECANALIZATION_GRADE = 3 级`（右侧锁骨下-腋静脉完全再通，导管外壁光滑无纤维蛋白鞘）
    - `2026-11-22`（延长维持抗凝阿哌沙班 `2.5 mg bid` 随访）：`THROMBUS_OCCLUSION_PCT = 0.0 %` · `D_DIMER = 0.36 mg/L FEU` · `RECANALIZATION_GRADE = 3 级`（持续完全通畅）

#### 分组 2：双肢对称周径差与水肿（`limb_circ_edema`）—— **含离散散点 `EDEMA_GRADE` (`chartMode: 'dots'`)**
- **核心指标**：
  1. `LIMB_CIRC_DIFF`（患侧与健侧肢体同一解剖平面周径差，`cm`，下肢取髌骨下缘 10 cm 小腿肚最宽处及髌骨上缘 15 cm，上肢 CRT 取鹰嘴上缘 10 cm 上臂中段，`chartMode: 'curve'`）；
  2. `EDEMA_GRADE`（患肢水肿严重程度分级，`级`，0–3 级，**`chartMode: 'dots'` 离散散点**）。
- **临床意义**：
  - 双侧肢体对称周径测量是居家与门诊监测 DVT/CRT 静脉回流改善或血栓复发最直观、零成本的客观体征：急性近端下肢 DVT 或锁骨下静脉 CRT 常导致患侧比健侧粗 `2.5–6.0 cm`；
  - **`EDEMA_GRADE` 四级离散标准（0–3 级）**：`0 级` = 无水肿（周径差 `<1.0 cm`）；`1 级` = 轻度凹陷性水肿（局限于踝部/腕手背，周径差 `1.0–1.9 cm`）；`2 级` = 中度张力性水肿（累及整个小腿或前臂/上臂，周径差 `2.0–3.9 cm`）；`3 级` = 重度全肢肿胀（周径差 `≥4.0 cm`，皮肤紧绷发亮，伴剧痛或青紫时须急诊排查股青肿）。
- **5 点趋势与离散散点示例数据**：
  - **档案 A（周建平 · 左下肢近端股腘 DVT · 髌下 10 cm 左小腿周径较右侧粗 `4.6 cm` 伴 `3 级` 全下肢高度肿胀，经抗凝与抬高患肢逐步回落至 `0.6 cm` 对称）**：
    - `2026-06-12`（急性 DVT 首诊）：`LIMB_CIRC_DIFF = 4.6 cm`（左小腿 `41.2 cm` vs 右小腿 `36.6 cm`）· `EDEMA_GRADE = 3 级`（左下肢大腿至足背重度张力性水肿，足背动脉搏动存在，严格卧床抬高患肢禁止按摩挤压！）
    - `2026-07-10`（抗凝第 4 周）：`LIMB_CIRC_DIFF = 2.4 cm` · `EDEMA_GRADE = 2 级`（大腿消肿明显，小腿中度凹陷性水肿）
    - `2026-08-14`（抗凝第 8 周 · 血栓机化稳固后穿戴二级压力医用循序减压弹力袜）：`LIMB_CIRC_DIFF = 1.4 cm` · `EDEMA_GRADE = 1 级`（仅傍晚久站后内踝轻度水肿）
    - `2026-10-09`（抗凝满 4 个月）：`LIMB_CIRC_DIFF = 0.8 cm` · `EDEMA_GRADE = 0 级`（双下肢基本对称，无凹陷性水肿）
    - `2026-11-20`（抗凝满 5.5 个月）：`LIMB_CIRC_DIFF = 0.5 cm` · `EDEMA_GRADE = 0 级`
  - **档案 B（林婉清 · 右侧输液港锁骨下静脉 CRT · 鹰嘴上 10 cm 右上臂较左侧粗 `3.2 cm` 伴右颈肩轻度坠胀 `2 级` 水肿，保留导管抗凝 4 周后迅速消肿至 `0.3 cm`）**：
    - `2026-06-18`（急性 CRT 首诊）：`LIMB_CIRC_DIFF = 3.2 cm`（右上臂 `30.4 cm` vs 左上臂 `27.2 cm`）· `EDEMA_GRADE = 2 级`（右上肢及右锁骨上窝中度非对称水肿，无颜面水肿及呼吸困难，排除上腔静脉综合征）
    - `2026-07-16`（抗凝第 4 周）：`LIMB_CIRC_DIFF = 1.2 cm` · `EDEMA_GRADE = 1 级`（右上臂肿胀基本消退，仅右手背晨起轻微发胀）
    - `2026-08-20`（抗凝第 8 周）：`LIMB_CIRC_DIFF = 0.6 cm` · `EDEMA_GRADE = 0 级`（双上肢对称无水肿）
    - `2026-10-15`（抗凝满 4 个月）：`LIMB_CIRC_DIFF = 0.4 cm` · `EDEMA_GRADE = 0 级`
    - `2026-11-22`（抗凝满 5 个月）：`LIMB_CIRC_DIFF = 0.3 cm` · `EDEMA_GRADE = 0 级`

#### 分组 3：肺栓塞心肺氧合与右心负荷（`pe_cardiopulmonary_strain`）
- **核心指标**：`SPO2_PCT`（静息不吸氧指脉氧饱和度，`%`，`chartMode: 'curve'`）、`RESTING_HR`（静息心率，`bpm`，`chartMode: 'curve'`）、`NT_PROBNP`（N 末端 B 型利钠肽原，`pg/mL`，`chartMode: 'curve'`）、`CTNI_LEVEL`（高敏心肌肌钙蛋白 I，`ng/mL`，正常 `<0.040`，`chartMode: 'curve'`）。
- **临床意义**：
  - 急性肺血栓栓塞症（PE）的致死机制并非肺梗死本身，而是肺血管床急性机械阻塞 + 神经体液缩血管因子释放导致**肺动脉高压与急性右心室后负荷骤增**：右心室壁张力急剧升高释放 **`NT-proBNP`（`≥600 pg/mL`）**，右心室扩张压迫左心室（室间隔左移）并导致右冠状动脉灌注压下降引起右心室心内膜下缺血释放 **`cTnI`（`≥0.040 ng/mL`）**；
  - 结合 **`sPESI` 评分中的两大生命体征红线（静息心率 `RESTING_HR ≥110 bpm` 与不吸氧指脉氧 `SPO2_PCT <90%`）**，本组 4 项指标构成了肿瘤合并 PE 患者住院/门诊安全分流与早期识别血流动力学恶化的核心仪表盘。
- **5 点趋势示例数据**：
  - **档案 A（周建平 · 左下肢近端 DVT 合并右肺中下叶及左肺下叶多发段肺动脉栓塞 · 首诊心率 `114 bpm` [`sPESI = 2 分`：肿瘤 1 分 + 心率 `≥110` 1 分]、`SpO₂ 92%`、`NT-proBNP 860 pg/mL` 轻度右心室负荷升高、`cTnI 0.028 ng/mL` 阴性；经低分子肝素规范抗凝后心率回落至 `72 bpm`、`SpO₂ 98%`、`NT-proBNP 110 pg/mL`）**：
    - `2026-06-12`（急性 DVT+PE 确诊基线）：`SPO2_PCT = 92.0 %`（活动后气促，未吸氧指脉氧 92%）· `RESTING_HR = 114 bpm`（`≥110 bpm`，触发 sPESI 第二项阳性，总分 `2 分`）· `NT_PROBNP = 860 pg/mL`（`>600 pg/mL` 提示右心室壁轻中度张力负荷，超声心动图 RV/LV `0.92`）· `CTNI_LEVEL = 0.028 ng/mL`（`<0.040` 无心肌坏死，综合定为中低危 PE）
    - `2026-07-10`（抗凝第 4 周）：`SPO2_PCT = 96.0 %` · `RESTING_HR = 86 bpm`（`<110 bpm`，sPESI 降至 `1 分` 基线）· `NT_PROBNP = 310 pg/mL` · `CTNI_LEVEL = 0.015 ng/mL`
    - `2026-08-14`（抗凝第 8 周）：`SPO2_PCT = 97.0 %` · `RESTING_HR = 78 bpm` · `NT_PROBNP = 165 pg/mL` · `CTNI_LEVEL = 0.012 ng/mL`
    - `2026-10-09`（抗凝满 4 个月，CTPA 证实肺动脉血栓完全溶解）：`SPO2_PCT = 98.0 %` · `RESTING_HR = 74 bpm` · `NT_PROBNP = 118 pg/mL`（恢复 `<125 pg/mL` 正常范围）· `CTNI_LEVEL = 0.010 ng/mL`
    - `2026-11-20`（抗凝满 5.5 个月）：`SPO2_PCT = 98.0 %` · `RESTING_HR = 72 bpm` · `NT_PROBNP = 96 pg/mL` · `CTNI_LEVEL = 0.008 ng/mL`
  - **档案 B（林婉清 · 右侧输液港 CRT · 胸部增强 CT 排除肺栓塞，心肺氧合与右心负荷指标全程稳定正常，`sPESI = 1 分` [仅肿瘤病史 1 分]）**：
    - `2026-06-18`（CRT 首诊）：`SPO2_PCT = 97.0 %` · `RESTING_HR = 84 bpm` · `NT_PROBNP = 95 pg/mL` · `CTNI_LEVEL = 0.009 ng/mL`
    - `2026-07-16`（抗凝第 4 周）：`SPO2_PCT = 98.0 %` · `RESTING_HR = 78 bpm` · `NT_PROBNP = 88 pg/mL` · `CTNI_LEVEL = 0.008 ng/mL`
    - `2026-08-20`（抗凝第 8 周）：`SPO2_PCT = 98.0 %` · `RESTING_HR = 76 bpm` · `NT_PROBNP = 82 pg/mL` · `CTNI_LEVEL = 0.008 ng/mL`
    - `2026-10-15`（抗凝满 4 个月）：`SPO2_PCT = 98.0 %` · `RESTING_HR = 75 bpm` · `NT_PROBNP = 78 pg/mL` · `CTNI_LEVEL = 0.007 ng/mL`
    - `2026-11-22`（抗凝满 5 个月）：`SPO2_PCT = 98.0 %` · `RESTING_HR = 74 bpm` · `NT_PROBNP = 75 pg/mL` · `CTNI_LEVEL = 0.007 ng/mL`

#### 分组 4：肿瘤抗凝伴血小板减少防线（`thrombocytopenia_safety`）
- **核心指标**：`PLT`（外周血血小板计数，`×10⁹/L`，**`<50 × 10⁹/L` 触发抗凝减量/暂停核对窗口**，`chartMode: 'curve'`）、`HB`（血红蛋白浓度，`g/L`，`chartMode: 'curve'`）。
- **临床意义**：
  - 含铂类（奥沙利铂/顺铂/卡铂）、吉西他滨、紫杉类或 PARP 抑制剂等抗肿瘤方案极易在给药后第 7–14 天诱发**化疗所致血小板减少症（CIT）**；
  - **工作台核心临床价值**：在抗凝随访曲线上直观呈现 **`PLT = 50 × 10⁹/L`（全量抗凝安全底线）** 与 **`PLT = 25 × 10⁹/L`（强制停药红线）**。一旦化疗谷值血常规检出 `PLT < 50 × 10⁹/L`（例如跌至 `36 × 10⁹/L`），必须立即提醒患者联系主诊医师核对 **「暂停 DOACs / 依诺肝素减半为 `0.5 mg/kg q12h` + 重组人血小板生成素 rhTPO / 海曲泊帕支持」**，待血小板回升 `≥50 × 10⁹/L` 后恢复全量抗凝，从而既避免颅内/消化道大出血，又防止盲目长期停药导致致命性 PE 复发。
- **5 点趋势示例数据**：
  - **档案 A（周建平 · 胃癌 SOX 方案化疗合并 DVT+PE · 基线 `PLT 365×10⁹/L` & `HB 96 g/L` 均触发 Khorana 评分项；第 4 周 SOX 化疗后谷值出现 `PLT 36×10⁹/L < 50×10⁹/L`，严格执行依诺肝素减半 dose `0.5 mg/kg q12h` + 海曲泊帕促血小板治疗 8 天后回升至 `>100×10⁹/L` 恢复全量抗凝，全程无大出血！）**：
    - `2026-06-12`（首诊基线，满足 Khorana 血小板 `≥350` [+1 分] 及 `Hb <100` [+1 分]，叠加胃癌 [+2 分] 共 `4 分` 极高危）：`PLT = 365 ×10⁹/L` · `HB = 96 g/L`
    - `2026-07-10`（SOX 化疗 C3 后第 11 天骨髓抑制谷值！）：`PLT = 36 ×10⁹/L`（**跌破 `<50 × 10⁹/L` 抗凝减量核对红线**，介于 `25–49 ×10⁹/L` 区间！主诊医师即刻将依诺肝素由 `60 mg (1 mg/kg) q12h` 减半至 **`30 mg (0.5 mg/kg) q12h`**，并联用海曲泊帕 `5 mg qd` + rhTPO）· `HB = 94 g/L`（稳定，无消化道隐匿失血）
    - `2026-08-14`（抗凝第 8 周 · 血小板恢复正常，重启全量依诺肝素 `60 mg q12h`）：`PLT = 148 ×10⁹/L`（`≥50 ×10⁹/L` 安全达标）· `HB = 108 g/L`
    - `2026-10-09`（胃根治术后满 1 个月 · 转换艾多沙班 `30 mg qd`）：`PLT = 192 ×10⁹/L` · `HB = 118 g/L`
    - `2026-11-20`（维持抗凝随访）：`PLT = 210 ×10⁹/L` · `HB = 126 g/L`
  - **档案 B（林婉清 · 肺腺癌奥希替尼靶向联合培美曲塞巩固期并发输液港 CRT · 血小板全程维持在 `135–220 × 10⁹/L` 安全线 `≥50×10⁹/L` 以上，阿哌沙班无需因血小板减量）**：
    - `2026-06-18`（CRT 首诊）：`PLT = 224 ×10⁹/L` · `HB = 122 g/L`
    - `2026-07-16`（抗凝第 4 周）：`PLT = 142 ×10⁹/L` · `HB = 118 g/L`
    - `2026-08-20`（抗凝第 8 周）：`PLT = 168 ×10⁹/L` · `HB = 124 g/L`
    - `2026-10-15`（抗凝满 4 个月）：`PLT = 185 ×10⁹/L` · `HB = 128 g/L`
    - `2026-11-22`（抗凝满 5 个月）：`PLT = 196 ×10⁹/L` · `HB = 130 g/L`

#### 分组 5：出血风险与 ISTH 出血事件（`isth_bleeding_events`）—— **含离散散点 `BLEEDING_GRADE` (`chartMode: 'dots'`)**
- **核心指标**：`BLEEDING_GRADE`（ISTH 国际血栓与止血学会抗凝相关性出血事件分级，`级`，0–3 级，**`chartMode: 'dots'` 离散散点**）。
- **临床意义**：
  - **`BLEEDING_GRADE` 四级离散标准（0–3 级）**：
    - `0 级` = **无出血事件**：皮肤无瘀斑，刷牙无牙龈出血，尿常规潜血阴性，大便潜血（FOBT）阴性；
    - `1 级` = **ISTH 轻微出血（Minor Bleeding）**：如腹部皮下注射低分子肝素处直径 `<2 cm` 小瘀斑、偶发鼻腔血丝或刷牙微量渗血，局部按压即止，无需医疗就诊，**绝对不可因此自行停用抗凝药**；
    - `2 级` = **ISTH 临床相关非大出血（Clinically Relevant Non-Major Bleeding, CRNMB）**：未达到大出血标准，但需要临床医师医疗干预、内镜/专科处理或临时调整抗凝方案（如胃黏膜渗血致大便潜血弱阳性/少量黑便但 Hb 降幅 `<20 g/L`、持续鼻衄需耳鼻喉科填塞、肉眼血尿）；
    - `3 级` = **ISTH 大出血（Major Bleeding）**：致死性出血，或关键器官部位出血（颅内、椎管内、眼内、腹膜后、心包、关节腔），或引起 **血红蛋白下降 `≥20 g/L`（`≥2 g/dL`）及/或需要输注 `≥2 单位` 全血或浓缩红细胞**（必须立即急诊停用一切抗凝药并给予特异性逆转剂：LMWH/UFH 用鱼精蛋白，利伐沙班/阿哌沙班/艾多沙班用 Andexanet alfa 或四因子凝血酶原复合物 4F-PCC）。
- **5 点离散散点示例数据**：
  - **档案 A（周建平 · 胃癌未切除期首选依诺肝素 LMWH 规避了 DOACs 消化道大出血风险；仅在第 4 周 `PLT 36×10⁹/L` 时出现腹部注射点皮下小瘀斑与刷牙微量血丝 [`1 级` 轻微出血]，经减半 LMWH 后迅速消退，全程 `0 级` 大便潜血阴性、无 CRNMB 及大出血）**：
    - `2026-06-12`（抗凝启动基线）：`BLEEDING_GRADE = 0 级`（大便潜血阴性，无呕血黑便）
    - `2026-07-10`（抗凝第 4 周 `PLT 36×10⁹/L` 谷值期）：`BLEEDING_GRADE = 1 级`（脐周皮下注射点 `1.5 cm` 浅表瘀斑及刷牙微量牙龈血丝，大便潜血阴性，减量 LMWH 后 3 天消退）
    - `2026-08-14`（抗凝第 8 周）：`BLEEDING_GRADE = 0 级`
    - `2026-10-09`（抗凝满 4 个月，胃原发灶已切除转换艾多沙班 `30 mg qd`）：`BLEEDING_GRADE = 0 级`
    - `2026-11-20`（抗凝满 5.5 个月）：`BLEEDING_GRADE = 0 级`
  - **档案 B（林婉清 · 肺腺癌合并输液港 CRT · 阿哌沙班抗凝全程平顺，5 次随访均为 `0 级` 零出血事件）**：
    - `2026-06-18`、`2026-07-16`、`2026-08-20`、`2026-10-15`、`2026-11-22`：`BLEEDING_GRADE` 5 点均为 `0 级`

#### 分组 6：抗凝药代与凝血功能（`anticoag_pk_coag`）
- **核心指标**：`ANTI_XA_LEVEL`（发色底物法血浆抗 Xa 因子活性，`IU/mL`，给药后 4 小时峰值，`chartMode: 'curve'`）、`APTT`（活化部分凝血活酶时间，`s`，`chartMode: 'curve'`）、`INR_VALUE`（国际标准化比值，`比值`，`chartMode: 'curve'`）、`FIBRINOGEN`（血浆纤维蛋白原，`g/L`，`chartMode: 'curve'`）。
- **临床意义**：
  - 常规低分子肝素（LMWH）或 DOACs 在肾功能正常、体重适中的患者中无需频繁监测凝血，但在**肿瘤合并中度肾功能不全（`CrCl 30–50 mL/min`）、低体重（`<50 kg`）、化疗伴血小板减少减量（`0.5 mg/kg q12h`）或怀疑突破性血栓/蓄积出血**时，测定皮下注射或口服后 4 小时的**血浆抗 Xa 因子活性峰值（`ANTI_XA_LEVEL`）**是国际指南推荐的金标准：
    - 依诺肝素 `1 mg/kg q12h` 全量治疗峰值目标：**`0.50 ~ 1.00 IU/mL`**；
    - 依诺肝素 `0.5 mg/kg q12h` 半量（血小板减少期）峰值目标：**`0.25 ~ 0.45 IU/mL`**。
  - 同时监测 `APTT`、`INR_VALUE` 与 `FIBRINOGEN` 可及时发现肿瘤相关性弥散性血管内凝血（DIC）或肝转移引起的凝血因子合成障碍。
- **5 点趋势示例数据**：
  - **档案 A（周建平 · 依诺肝素全量期抗 Xa 峰值稳定在 `0.72–0.78 IU/mL` 治疗窗正中；第 4 周 `PLT 36×10⁹/L` 减半剂量时抗 Xa 峰值为 `0.36 IU/mL` 安全保护窗；第 4 个月转换艾多沙班 `30 mg qd` 后抗 Xa 活性稳定）**：
    - `2026-06-12`（抗凝给药前高凝基线）：`ANTI_XA_LEVEL = 0.02 IU/mL` · `APTT = 26.5 s` · `INR_VALUE = 0.96` · `FIBRINOGEN = 4.85 g/L`（肿瘤伴急性血栓高纤维蛋白原状态）
    - `2026-07-10`（抗凝第 4 周 · `PLT 36×10⁹/L` 依诺肝素减半为 `30 mg q12h` 后 4h 峰值）：`ANTI_XA_LEVEL = 0.36 IU/mL`（处于半量抗凝 `0.25–0.45 IU/mL` 理想区间，既防血栓蔓延又防血小板减少出血）· `APTT = 31.2 s` · `INR_VALUE = 1.02` · `FIBRINOGEN = 3.60 g/L`
    - `2026-08-14`（抗凝第 8 周 · 恢复全量依诺肝素 `60 mg q12h` 后 4h 峰值）：`ANTI_XA_LEVEL = 0.76 IU/mL`（精准命中 `0.50–1.00 IU/mL` 标准治疗窗）· `APTT = 34.5 s` · `INR_VALUE = 1.05` · `FIBRINOGEN = 3.25 g/L`
    - `2026-10-09`（抗凝满 4 个月 · 转换艾多沙班 `30 mg qd` 服药后 3h 复核）：`ANTI_XA_LEVEL = 0.64 IU/mL` · `APTT = 33.0 s` · `INR_VALUE = 1.12` · `FIBRINOGEN = 2.98 g/L`
    - `2026-11-20`（抗凝满 5.5 个月）：`ANTI_XA_LEVEL = 0.62 IU/mL` · `APTT = 32.4 s` · `INR_VALUE = 1.10` · `FIBRINOGEN = 2.86 g/L`
  - **档案 B（林婉清 · 保留输液港 CRT · 依诺肝素 7 天桥接阿哌沙班 `5 mg bid` 治疗 4 个月后降阶为 `2.5 mg bid` 延长预防，抗 Xa 与凝血指标全程平稳）**：
    - `2026-06-18`（CRT 给药前基线）：`ANTI_XA_LEVEL = 0.01 IU/mL` · `APTT = 28.0 s` · `INR_VALUE = 0.98` · `FIBRINOGEN = 4.32 g/L`
    - `2026-07-16`（阿哌沙班 `5 mg bid` 满 4 周峰值）：`ANTI_XA_LEVEL = 0.82 IU/mL` · `APTT = 32.8 s` · `INR_VALUE = 1.08` · `FIBRINOGEN = 3.40 g/L`
    - `2026-08-20`（阿哌沙班 `5 mg bid` 满 8 周）：`ANTI_XA_LEVEL = 0.79 IU/mL` · `APTT = 32.2 s` · `INR_VALUE = 1.06` · `FIBRINOGEN = 3.15 g/L`
    - `2026-10-15`（满 4 个月锁骨下静脉完全再通）：`ANTI_XA_LEVEL = 0.75 IU/mL` · `APTT = 31.8 s` · `INR_VALUE = 1.06` · `FIBRINOGEN = 2.92 g/L`
    - `2026-11-22`（延长维持期阿哌沙班 `2.5 mg bid` 低剂量预防）：`ANTI_XA_LEVEL = 0.42 IU/mL` · `APTT = 30.2 s` · `INR_VALUE = 1.03` · `FIBRINOGEN = 2.85 g/L`

#### 分组 7：肾小球滤过率与 DOACs/LMWH 适配（`renal_crcl_dosing`）
- **核心指标**：`SERUM_CREATININE`（血清肌酐，`μmol/L`，`chartMode: 'curve'`）、`CRCL_CG`（Cockcroft-Gault 肌酐清除率，`mL/min`，`chartMode: 'curve'`）。
- **临床意义**：
  - 肿瘤患者因铂类化疗、增强 CT 碘对比剂、腹泻呕吐脱水或高龄低体重，肌酐清除率（**`CRCL_CG`**）常在 `35–55 mL/min` 临界区波动；
  - **Hokusai VTE Cancer 试验与 NCCN 指南核心剂量法则**：当患者满足以下任一条件——**1) 肌酐清除率 `CRCL_CG` 为 `30 ~ 50 mL/min`；2) 体重 `≤ 60 kg`；3) 联用特定 P-gp 抑制剂**时，**艾多沙班（Edoxaban）必须由 `60 mg qd` 减量至 `30 mg qd`**，减量后疗效不减且大出血风险显著降低！而当 `CRCL_CG < 30 mL/min` 时，必须停用艾多沙班/利伐沙班，切换为肾脏调整剂量的依诺肝素（`1 mg/kg q24h`）或普通肝素。
- **5 点趋势示例数据**：
  - **档案 A（周建平 · 63 岁男性 · 胃癌术后体重 `58 kg` [`≤60 kg`] 且奥沙利铂化疗后 `CRCL_CG` 在 `44.5–48.2 mL/min` [`30–50 mL/min` 区间] · 在第 4 个月由依诺肝素转换为口服艾多沙班时，主诊医师严格依据 `CrCl 46.5 mL/min + 体重 58 kg` 双重指征精准处方减量版 **艾多沙班 `30 mg qd`**，无药物蓄积）**：
    - `2026-06-12`（首诊基线，体重 `60 kg`）：`SERUM_CREATININE = 108.0 μmol/L` · `CRCL_CG = 49.2 mL/min`
    - `2026-07-10`（SOX 化疗 C3 后轻度纳差脱水）：`SERUM_CREATININE = 118.0 μmol/L` · `CRCL_CG = 44.5 mL/min`（予充分水化护肾）
    - `2026-08-14`（抗凝第 8 周）：`SERUM_CREATININE = 112.0 μmol/L` · `CRCL_CG = 47.0 mL/min`
    - `2026-10-09`（胃切除术后体重 `58 kg`，转换口服艾多沙班核对节点）：`SERUM_CREATININE = 110.0 μmol/L` · `CRCL_CG = 46.5 mL/min`（命中 `CrCl 30–50 mL/min` 且体重 `≤60 kg` 法定减量指征，精准启用 **艾多沙班 `30 mg qd`**）
    - `2026-11-20`（抗凝满 5.5 个月）：`SERUM_CREATININE = 104.0 μmol/L` · `CRCL_CG = 49.8 mL/min`
  - **档案 B（林婉清 · 54 岁女性 · 体重 `56 kg` · 肾功能全程优良 `CRCL_CG 74–78 mL/min ≥ 50 mL/min`，符合阿哌沙班标准给药条件）**：
    - `2026-06-18`（首诊基线）：`SERUM_CREATININE = 64.0 μmol/L` · `CRCL_CG = 76.5 mL/min`
    - `2026-07-16`（抗凝第 4 周）：`SERUM_CREATININE = 66.0 μmol/L` · `CRCL_CG = 74.2 mL/min`
    - `2026-08-20`（抗凝第 8 周）：`SERUM_CREATININE = 65.0 μmol/L` · `CRCL_CG = 75.4 mL/min`
    - `2026-10-15`（抗凝满 4 个月）：`SERUM_CREATININE = 63.0 μmol/L` · `CRCL_CG = 77.8 mL/min`
    - `2026-11-22`（抗凝满 5 个月）：`SERUM_CREATININE = 62.0 μmol/L` · `CRCL_CG = 79.0 mL/min`

#### 分组 8：抗肿瘤-抗凝相互作用与肝功（`hepatic_ddi_safety`）
- **核心指标**：`ALT`（丙氨酸氨基转移酶，`U/L`，`chartMode: 'curve'`）、`TBIL`（血清总胆红素，`μmol/L`，`chartMode: 'curve'`）。
- **临床意义**：
  1. **Child-Pugh 肝功能对抗凝药的硬性约束**：利伐沙班、阿哌沙班与艾多沙班在 Child-Pugh C 级重度肝功能不全、或任何合并凝血功能障碍的肝病（如弥漫性肝转移伴 `TBIL > 2×ULN` [`>41 μmol/L`] 或 `ALT > 3×ULN` [`>120 U/L`]）中均属禁忌，此时应优选不依赖肝脏细胞色素 P450 代谢的**低分子肝素（LMWH）**。
  2. **抗肿瘤靶向药 / 支持用药与 DOACs 的 CYP3A4 & P-gp 相互作用（DDI）排查**：
     - 阿哌沙班与利伐沙班是 **CYP3A4 和 P-糖蛋白（P-gp）双底物**；艾多沙班主要为 **P-gp 底物**（极少经 CYP3A4 代谢，故与靶向药相互作用相对更少）；
     - 肿瘤患者若联用**强效 CYP3A4/P-gp 抑制剂**（如三唑类抗真菌药伏立康唑/泊沙康唑/伊曲康唑、部分大环内酯类或强效 TKI）会使阿哌沙班/利伐沙班血药浓度翻倍诱发大出血；若联用**强效 CYP3A4/P-gp 诱导剂**（如脑转移抗癫痫药苯妥英钠/卡马西平、抗结核药利福平、前列腺癌恩扎卢胺/阿帕他胺）则会使 DOACs 浓度降低 >50% 导致突破性血栓复发！
- **5 点趋势示例数据**：
  - **档案 A（周建平 · 胃癌 SOX 化疗期 ALT 一过性轻度升至 `56 U/L`、TBIL `18.6 μmol/L` [Child-Pugh A 级]，经双环醇护肝后迅速恢复正常，转换艾多沙班 `30 mg qd` 后肝功全程正常，无强效 CYP3A4/P-gp 冲突药物）**：
    - `2026-06-12`（首诊基线）：`ALT = 28 U/L` · `TBIL = 14.5 μmol/L`
    - `2026-07-10`（SOX 化疗 C3 后）：`ALT = 56 U/L`（CTCAE 1 级轻度升高 `<3×ULN`，口服双环醇护肝）· `TBIL = 18.6 μmol/L`
    - `2026-08-14`（抗凝第 8 周）：`ALT = 34 U/L` · `TBIL = 15.2 μmol/L`
    - `2026-10-09`（转换艾多沙班 `30 mg qd` 核对节点）：`ALT = 24 U/L` · `TBIL = 13.0 μmol/L`（Child-Pugh A 级，肝功完全正常）
    - `2026-11-20`（抗凝满 5.5 个月）：`ALT = 22 U/L` · `TBIL = 12.4 μmol/L`
  - **档案 B（林婉清 · 肺腺癌口服三代 EGFR-TKI 奥希替尼 `80 mg qd` 联合阿哌沙班 `5 mg→2.5 mg bid` · 临床药师核对奥希替尼对 CYP3A4/P-gp 无强效抑制或诱导作用，可安全联用阿哌沙班，全程 `ALT` 与 `TBIL` 保持正常）**：
    - `2026-06-18`（首诊基线）：`ALT = 22 U/L` · `TBIL = 11.8 μmol/L`
    - `2026-07-16`（联用满 4 周）：`ALT = 26 U/L` · `TBIL = 12.5 μmol/L`
    - `2026-08-20`（联用满 8 周）：`ALT = 24 U/L` · `TBIL = 12.0 μmol/L`
    - `2026-10-15`（联用满 4 个月）：`ALT = 21 U/L` · `TBIL = 11.4 μmol/L`
    - `2026-11-22`（联用满 5 个月）：`ALT = 20 U/L` · `TBIL = 11.2 μmol/L`

#### 分组 9：血栓后综合征 PTS 与活动（`pts_villalta_function`）
- **核心指标**：`VILLALTA_SCORE`（Villalta 血栓后综合征量表总分，`分`，0–33 分，`<5 分` 为无 PTS，`chartMode: 'curve'`）、`6MWD`（6 分钟步行试验距离，`m`，`chartMode: 'curve'`）。
- **临床意义**：
  - 约 20%–50% 的近端下肢 DVT 患者在急性期后 3–24 个月内会因静脉瓣膜破坏、静脉高压或残余血栓机化阻塞发展为**血栓后综合征（Post-Thrombotic Syndrome, PTS）**，表现为慢性下肢沉重胀痛、水肿、皮肤色素沉着、脂性硬皮病乃至静脉性溃疡；
  - **Villalta 量表（`0–33 分`）** 是 ISTH 法定 PTS 诊断与分级标准：早期足量规范抗凝促进静脉完全再通，并在急性血栓机化附壁（通常抗凝 2–4 周消肿后）规范穿戴踝部压力 `20–30 mmHg` 的医用循序减压弹力袜，可将 `VILLALTA_SCORE` 压制在 **`<5 分`（无 PTS）**，同时使患者 **6 分钟步行距离（`6MWD`）** 稳步恢复至 `450 m` 以上。
- **5 点趋势示例数据**：
  - **档案 A（周建平 · 左下肢近端股腘 DVT 合并 PE · 急性期症状评分 `14 分` 且卧床制动 `6MWD = 120 m`；经规范 LMWH→艾多沙班抗凝实现深静脉完全再通，4 个月起 `VILLALTA_SCORE` 降至 `3 分 → 2 分 < 5 分` [成功避免 PTS 发生！]，`6MWD` 恢复至 `465 m`）**：
    - `2026-06-12`（急性 DVT+PE 首诊，左下肢重度胀痛水肿，限制下床剧烈活动）：`VILLALTA_SCORE = 14 分`（急性期肢体症状体征基线）· `6MWD = 120 m`（仅床旁短距缓步评估）
    - `2026-07-10`（抗凝第 4 周，血栓机化附壁，开始室内步行）：`VILLALTA_SCORE = 8 分` · `6MWD = 285 m`
    - `2026-08-14`（抗凝第 8 周，配合医用减压弹力袜与呼吸康复）：`VILLALTA_SCORE = 5 分`（临界轻度，无皮肤色素沉着及硬结）· `6MWD = 380 m`
    - `2026-10-09`（抗凝满 4 个月，左下肢显著再通 + 肺动脉完全再通）：`VILLALTA_SCORE = 3 分`（**`<5 分`，正式排除血栓后综合征 PTS！**）· `6MWD = 440 m`
    - `2026-11-20`（抗凝满 5.5 个月随访）：`VILLALTA_SCORE = 2 分`（无 PTS，仅长途步行后小腿轻微酸胀，休息即解）· `6MWD = 468 m`
  - **档案 B（林婉清 · 右侧输液港锁骨下静脉 CRT 合并右下肢肌间小静脉血栓 · 经保留输液港 + 阿哌沙班抗凝，Villalta 评分由 `7 分` 迅速归零至 `1 分 < 5 分`，`6MWD` 由 `360 m` 恢复至 `515 m`）**：
    - `2026-06-18`（CRT + 肌间血栓首诊）：`VILLALTA_SCORE = 7 分` · `6MWD = 360 m`
    - `2026-07-16`（抗凝第 4 周）：`VILLALTA_SCORE = 3 分`（`<5 分` 无 PTS）· `6MWD = 445 m`
    - `2026-08-20`（抗凝第 8 周）：`VILLALTA_SCORE = 2 分` · `6MWD = 480 m`
    - `2026-10-15`（抗凝满 4 个月）：`VILLALTA_SCORE = 1 分` · `6MWD = 505 m`
    - `2026-11-22`（抗凝满 5 个月）：`VILLALTA_SCORE = 1 分` · `6MWD = 518 m`

---

## 4. 真实肿瘤相关静脉血栓栓塞症（CAT / VTE）代表性抗凝与滤器/导管方案库

供 `treatment_courses` 表、治疗泳道与新增治疗 `<dialog>` 弹窗预设下拉及演示数据使用：

| 方案类别 (`courseKind`) | 代表性方案名称 | 适用人群与临床场景 | 核心给药剂量与标准时序 | 关键毒性监测与随访重点 |
|---|---|---|---|---|
| `lmwh_enoxaparin_dalteparin` | **低分子肝素（LMWH）标准一线抗凝方案：依诺肝素（Enoxaparin `1 mg/kg q12h`）或达肝素（Dalteparin `200→150 IU/kg qd`）皮下注射** | • **未切除的胃癌/食管癌/结直肠癌/膀胱尿路上皮癌合并急性 DVT/PE/SVT 首选**（规避 DOACs 消化道/泌尿道黏膜大出血风险）；<br>• 急性中高危 PE 初始 48–72h 肠外抗凝，或合并严重恶心呕吐/肠梗阻/肝功能不全无法口服者 | • **依诺肝素（Enoxaparin）**：**`1.0 mg/kg` 皮下注射，每 12 小时 1 次（q12h）**（或稳定期 `1.5 mg/kg q24h`）；<br>• **达肝素（Dalteparin，CLOT 经典方案）**：第 1 个月 `200 IU/kg` 皮下注射 qd，第 2–6 个月降为 `150 IU/kg` qd；<br>• **肾功调整**：当 **`CrCl < 30 mL/min`** 时，依诺肝素必须减量为 **`1.0 mg/kg q24h`（每日 1 次）** 并根据抗 Xa 活性峰值（`0.5–1.0 IU/mL`）调整 | • **每 1–2 周及化疗骨髓抑制谷值必查血小板 `PLT`**：防范肝素诱导的血小板减少症（HIT，用药第 5–14 天 `PLT` 突降 `>50%`）及化疗所致血小板减少（`<50×10⁹/L` 时减半至 `0.5 mg/kg q12h`）；<br>• 轮换左右腹壁脐周 5cm 外注射部位，按压 5 分钟不揉搓防皮下血肿 |
| `doac_apixaban_edoxaban_rivaroxaban` | **直接口服抗凝药（DOACs / Xa 因子抑制剂）方案：阿哌沙班（Apixaban） / 艾多沙班（Edoxaban `60→30 mg qd`） / 利伐沙班（Rivaroxaban）** | • **非胃肠道/非泌尿生殖道未切除腔内肿瘤**（如肺癌、乳腺癌、淋巴瘤、妇科肿瘤或胃肠原发灶已根治切除后）合并 DVT / PE / CRT 的一线优选口服方案（CARAVAGGIO / Hokusai VTE Cancer / SELECT-D 研究） | • **阿哌沙班（Apixaban，CARAVAGGIO 方案，无需肝素预治疗）**：前 7 天负荷剂量 **`10 mg bid`**，第 8 天起维持剂量 **`5 mg bid`**；满 6 个月后延长二级预防可降阶为 **`2.5 mg bid`**；<br>• **艾多沙班（Edoxaban，Hokusai 方案）**：必须先接受 **≥5 天 LMWH 肠外抗凝导入**，随后切换为艾多沙班 **`60 mg qd`**；**若满足 `CrCl 30–50 mL/min`、体重 `≤60 kg` 或联用特定 P-gp 抑制剂任一条件，法定减半为 `30 mg qd`**；<br>• **利伐沙班（Rivaroxaban，SELECT-D 方案）**：前 21 天 **`15 mg bid`（与餐同服）**，第 22 天起 **`20 mg qd`** | • **启用前三大核对**：1) 确认原发胃肠/泌尿道腔内肿瘤已切除或无活动性黏膜溃疡；2) 确认 **`PLT ≥ 50 × 10⁹/L`** 且 **`CrCl ≥ 30 mL/min`**；3) 核对无强效 CYP3A4 / P-gp 抑制剂（伏立康唑/泊沙康唑）或诱导剂（利福平/卡马西平/苯妥英钠）联用；<br>• 每次随访监测 `Hb`、大便潜血与 ISTH 出血分级 |
| `thrombocytopenia_stepdown_protocol` | **肿瘤抗凝伴血小板减少（CIT，`PLT < 50×10⁹/L`）阶梯减量与暂停核对方案（ISTH / NCCN 防线）** | • 化疗/放疗/骨髓浸润导致 **血小板跌破 `<50 × 10⁹/L`** 的肿瘤抗凝患者（分 `25–49 ×10⁹/L` 减量窗口与 `<25 ×10⁹/L` 暂停窗口） | • **当 `PLT 25 ~ 49 × 10⁹/L` 时**：<br>  1) **立即暂停一切口服 DOACs（阿哌沙班/利伐沙班/艾多沙班）**；<br>  2) 切换为 **减量 50% 的低分子肝素（如依诺肝素 `0.5 mg/kg q12h` 或预防量 `40 mg qd`）**（若为 `<30 天` 急性近端髂股 DVT/大面积 PE，可在输注单采血小板维持 `PLT ≥ 40–50×10⁹/L` 下予全量 LMWH）；<br>  3) 同步启动 **海曲泊帕 / 阿伐曲泊帕或 rhTPO** 升血小板支持；<br>• **当 `PLT < 25 × 10⁹/L` 时**：**立即暂停一切抗凝药物**；待 `PLT` 回升至 `≥50 × 10⁹/L` 后即刻恢复标准全量抗凝 | • **血小板 `<50×10⁹/L` 期间每 2–3 天复查血常规 `PLT`、`Hb` 与抗 Xa 活性峰值（半量目标 `0.25–0.45 IU/mL`）**；<br>• 严禁在 `PLT` 已回升 `≥50×10⁹/L` 后遗忘恢复全量抗凝（否则极易导致血栓回弹复发） |
| `crt_keep_catheter_anticoag` | **中心静脉导管 / 输液港相关性血栓（CRT）保留导管规范抗凝方案（PICC / Port 保管方案）** | • 携带 **PICC、植入式静脉输液港（Port）或 CVC** 并发上肢/锁骨下/颈内静脉血栓，且满足 **NCCN 四大保留导管条件（仍需使用 + 功能通畅 + 尖端位置正常 + 无导管感染）** 的肿瘤患者 | • **保留导管不拔管（Keep Catheter In Place）**：急性期启动 **依诺肝素 `1 mg/kg q12h`** 或 **阿哌沙班（`10 mg bid × 7d → 5 mg bid`）/ 利伐沙班**；<br>• **抗凝与导管同步周期**：只要输液港/PICC 留置体内，抗凝治疗持续进行（满 3–6 个月完全再通后可采用阿哌沙班 `2.5 mg bid` 维持预防直至最终治疗结束拔管）；<br>• **若需拔管**：必须先规范抗凝 **≥5–7 天** 待血栓机化附壁后再拔管，拔管后继续抗凝满 **3 个月** | • 每日观察置管侧上臂周径差（鹰嘴上 10cm）、肩颈部胀痛及胸壁浅表静脉；<br>• **严禁在未抗凝状态下直接强行拔除带血栓导管**（防血栓脱落致急性肺栓塞）；严禁对已形成附壁血栓的肢体剧烈甩臂或重体力提物 |
| `retrievable_ivcf_filter_bridge` | **可回收下腔静脉滤器（Retrievable IVCF）置入过渡与窗口期取出闭环方案** | • **仅限急性近端下肢 DVT（髂股腘静脉）或急性 PE 合并绝对抗凝禁忌证**（如活动性消化道/颅内大出血、重度血小板减少 `PLT < 20–25×10⁹/L` 无法输血维持、或急诊限期高出血风险肿瘤根治手术围术期） | • **置入期**：局麻下经股静脉或颈内静脉在肾静脉开口下方置入**可回收型下腔静脉滤器（Retrievable IVC Filter）**拦截脱落大血栓；<br>• **恢复抗凝与滤器取出（核心闭环！）**：一旦活动性出血止住、术后止血稳固或 `PLT ≥ 50×10⁹/L`，**立即恢复治疗性抗凝（LMWH 或 DOACs）**，并在滤器回收时间窗（通常置入后 **2–8 周内**）复查下腔静脉造影/CTV 确认滤器内无大块捕获血栓后**微创取出滤器** | • **NCCN 警告**：下腔静脉滤器仅能拦截大块下肢血栓引起的致命性 PE，**不能阻止深静脉血栓生长，反而若长期留置不取会显著增加滤器血栓形成、下腔静脉闭塞与下肢重度 PTS 风险**；因此凡置入可回收滤器者必须在工作台建立「滤器取出倒计时核对」！ |

---

## 5. 精准临床试验快照与粗筛入排匹配规则（6 项真实代表性试验 + 硬性排除规则）

### 5.1 六项代表性临床试验快照（供 `TRIAL_SAMPLES` 与 `research/trials-snapshot.json` 对齐）

| 序号 | NCT 编号 | 中文标题与英文原题 | 适应症 (`conditions`) | 干预方案 (`interventions`) | 分期与类型 | 中国中心 | 核心入排关注点 |
|---:|---|---|---|---|---|---|---|
| **1** | `NCT03045406` | **阿哌沙班（Apixaban）对比达肝素（Dalteparin，低分子肝素）用于肿瘤相关急性深静脉血栓形成（DVT）或肺血栓栓塞症（PE）治疗的随机对照 III 期临床研究（CARAVAGGIO 研究）**<br>*Apixaban for the Treatment of Venous Thromboembolism in Patients With Cancer: A Multinational Randomized Phase III Trial (CARAVAGGIO)* | `Cancer-Associated Venous Thromboembolism (CAT)`、`Deep Vein Thrombosis (DVT)`、`Pulmonary Embolism (PE)` | `Apixaban (10 mg BID × 7 days -> 5 mg BID × 6 months)` vs `Dalteparin (200 IU/kg QD × 1 month -> 150 IU/kg QD × 5 months)` | `PHASE3` · `INTERVENTIONAL` | 国际多中心协作组 (`hasChinaSite: false`) | **入组**：成人活动期恶性肿瘤合并新确诊症状性或偶发性近端下肢 DVT 及/或肺栓塞（PE），`PLT ≥ 75×10⁹/L`（临床实践延展至 `≥50×10⁹/L`），`CrCl ≥ 30 mL/min`；**里程碑结论**：阿哌沙班抗血栓复发疗效非劣于达肝素（复发率 5.6% vs 7.9%），且未增加包括消化道在内的 ISTH 大出血风险 |
| **2** | `NCT02073682` | **低分子肝素导入后口服艾多沙班（Edoxaban，含 `CrCl 30–50 mL/min` 或体重 `≤60 kg` 减半至 `30 mg qd` 方案）对比达肝素治疗肿瘤相关静脉血栓栓塞症（CAT）的随机 III 期研究（Hokusai VTE Cancer）**<br>*Edoxaban for the Treatment of Cancer-Associated Venous Thromboembolism: The Hokusai VTE Cancer Randomized Phase III Trial* | `Cancer-Associated Thrombosis`、`Acute Symptomatic or Incidental DVT and PE`、`Renal-Adjusted Edoxaban Dosing` | `LMWH Lead-in (≥5 days) followed by Edoxaban 60 mg QD (or 30 mg QD if CrCl 30-50 mL/min or Weight ≤60 kg)` vs `Dalteparin` | `PHASE3` · `INTERVENTIONAL` | **含亚太及中国合作中心** (`hasChinaSite: true`) | **入组**：成人活动期肿瘤合并急性近端 DVT 或 PE，接受至少 5 天 LMWH 后切换口服艾多沙班 6–12 个月；确立了 **`CrCl 30–50 mL/min` 或体重 `≤60 kg` 患者减量至 `30 mg qd`** 的国际标准，并提示未切除上消化道癌患者首选 LMWH 以规避黏膜出血 |
| **3** | `NCT05171049` | **阿贝西单抗（Abelacimab，长效抗凝血因子 XI/XIa 单克隆抗体，每月 1 次给药）对比阿哌沙班或达肝素用于肿瘤相关静脉血栓栓塞症（CAT，含高出血风险消化道/泌尿生殖道肿瘤）的全球多中心 III 期临床研究（ASTER & MAGNOLIA 研究）**<br>*A Multicenter Phase III Study Comparing Abelacimab (Anti-Factor XI Monoclonal Antibody) With Apixaban or Dalteparin for the Treatment of Cancer-Associated Venous Thromboembolism (ASTER / MAGNOLIA)* | `Cancer-Associated Venous Thromboembolism`、`GI and Genitourinary Cancer With High Bleeding Risk`、`Factor XI Inhibition` | `Abelacimab (150 mg IV Loading -> 150 mg SC Monthly × 6 months)` vs `Apixaban (5 mg BID) or Dalteparin` | `PHASE3` · `INTERVENTIONAL` | **中国多中心** (`hasChinaSite: true`) | **入组**：≥18 岁活动期实体瘤（特别包含未切除的胃癌、结直肠癌、胰腺癌、膀胱癌等高黏膜出血风险患者）新发确诊近端 DVT 或 PE；通过特异性抑制内源性凝血因子 XI 实现「解耦抗栓与止血（抗血栓同时极少引起黏膜大出血）」；`healthyVolunteers: false` |
| **4** | `NCT02048865` | **阿哌沙班（Apixaban `2.5 mg bid`）用于 Khorana 评分 `≥2 分` 的中高危门诊化疗恶性肿瘤患者一级预防静脉血栓栓塞症（VTE）的随机双盲安慰剂对照 III 期研究（AVERT 研究）**<br>*Apixaban to Prevent Venous Thromboembolism in Ambulatory Cancer Patients at Intermediate-to-High Risk (Khorana Score ≥2) Starting Chemotherapy (AVERT Trial)* | `Primary VTE Prophylaxis in Ambulatory Cancer Patients`、`Khorana Score >= 2`、`High-Risk Solid Tumors and Lymphoma` | `Apixaban 2.5 mg BID × 180 days` vs `Placebo` | `PHASE3` · `INTERVENTIONAL` | 国际多中心 (`hasChinaSite: false`) | **入组**：初诊或复发恶性肿瘤准备启动门诊系统化疗、且 **Khorana 血栓风险评分 `≥2 分`**（如胃癌/胰腺癌，或肺癌/淋巴瘤/妇科肿瘤合并基线 `PLT ≥350×10⁹/L`、`Hb <100 g/L`、`WBC >11×10⁹/L`）的患者，将 6 个月 VTE 发生率从 10.2% 大幅降至 4.2% |
| **5** | `NCT04354155` | **肿瘤患者中心静脉导管/植入式输液港相关性上肢深静脉血栓（CRT，PICC / Port 血栓）保留导管条件下采用直接口服抗凝药（阿哌沙班/利伐沙班）或低分子肝素抗凝再通与导管保全的前瞻性多中心临床研究**<br>*Prospective Multicenter Study of Catheter-Related Upper Extremity Deep Vein Thrombosis (CRT) Management With Catheter Retention and Anticoagulation (DOACs or LMWH) in Oncology Patients With PICC or Implanted Port* | `Catheter-Related Thrombosis (CRT)`、`Upper Extremity Deep Vein Thrombosis`、`PICC and Implanted Venous Port in Cancer` | `Catheter Retention + Apixaban / Rivaroxaban or Enoxaparin Anticoagulation for ≥3 Months` | `PHASE2` · `INTERVENTIONAL` | **中国多中心** (`hasChinaSite: true`) | **入组**：携带 PICC 或植入式输液港（Port）并发症状性或超声确诊锁骨下/腋/颈内静脉 CRT 的肿瘤患者，满足保留导管 4 项条件（仍需输液、功能良好、尖端位置正常、无导管感染），评估 12 周导管保全率、超声再通分级（`RECANALIZATION_GRADE`）、PE 发生率与 ISTH 出血率 |
| **6** | `NCT03581877` | **恶性肿瘤合并急性静脉血栓栓塞症（DVT/PE）伴严重血小板减少症（CIT，`PLT < 50×10⁹/L`）患者采用阶梯减量低分子肝素（LMWH `50%` 剂量）对比全量抗凝联合血小板输注或暂停抗凝的前瞻性队列与真实世界注册研究（TROVE / CAVEaT）**<br>*Management of Cancer-Associated Venous Thromboembolism With Concurrent Thrombocytopenia (Platelet Count < 50×10⁹/L): Modified-Dose LMWH and ISTH Bleeding / Recurrent VTE Registry* | `Cancer-Associated VTE With Thrombocytopenia`、`Chemotherapy-Induced Thrombocytopenia (PLT < 50x10^9/L)`、`Retrievable IVC Filter` | `50% Reduced-Dose LMWH (Enoxaparin 0.5 mg/kg Q12H for PLT 25-49x10^9/L) / Temporary Hold for PLT <25x10^9/L ± Retrievable IVCF` | `OBSERVATIONAL` · `PROSPECTIVE` | **国际与中国肿瘤血栓协作中心** (`hasChinaSite: true`) | **入组**：活动期实体瘤或血液肿瘤合并确诊 VTE（DVT/PE/CRT/SVT）且在治疗期间发生血小板计数 `<50 × 10⁹/L` 的成人患者，追踪 ISTH 大出血/CRNMB 发生率、血栓复发率及可回收下腔静脉滤器（IVCF）取出率；`healthyVolunteers: false` |

---

### 5.2 临床试验粗筛纯函数规范（`public/trial-match.js` & `prototypes/v0.1/trial-match.js`）

`@vte-builder` 实现 `trial-match.js` 时，必须挂载到 `globalThis.TRIAL_MATCH`（并同时兼容 `globalThis.VteTrialMatch`），满足以下 **6 条硬性契约**（直接对齐 `test/trial-match.test.mjs`）：

1. **疾病相关性正则（硬性条件 `hard: true`）**：
   ```js
   var RELEVANT = /venous\s+thromboembol|deep\s+vein\s+thrombos|pulmonary\s+embol|catheter[-\s]?related\s+thrombos|cancer[-\s]?associated\s+thrombos|splanchnic\s+vein\s+thrombos|portal\s+vein\s+thrombos|\bvte\b|\bdvt\b|\bcrt\b|spesi|khorana|villalta|post[-\s]?thrombotic|apixaban|edoxaban|rivaroxaban|enoxaparin|dalteparin|low[-\s]?molecular[-\s]?weight\s+heparin|\blmwh\b|\bdoacs?\b|abelacimab|factor\s+xi|vena\s+cava\s+filter|\bivcf\b|静脉血栓|深静脉血栓|肺栓塞|肺血栓栓塞|导管相关.*血栓|输液港.*血栓|门静脉血栓|内脏静脉血栓|血栓后综合征|阿哌沙班|艾多沙班|利伐沙班|依诺肝素|达肝素|低分子肝素|阿贝西单抗|腔静脉滤器/i
   ```
   若 `!facts.isVteSpecific && !RELEVANT.test(haystack)`，该硬性条目判 `state: '✕', hard: true`。
2. **受试人群红线（健康志愿者 / 预防性疫苗硬性排除 `hard: true`）**：
   - 当 `facts.healthyVolunteers === true`，或标题/适应症命中 `/healthy\s+(volunteer|participant|female|male|adult|child|subject|women|men)s?|健康(人群|志愿者|受试者)/i`，或命中预防性疫苗研究（`/vaccin|疫苗/i` 且含 `/immunogenicity|prophylactic|preventive|phase\s*1\s*healthy|免疫原性|预防性/i` 且不含 `/therapeutic|treatment of|thrombos|embolism|治疗性|血栓|栓塞/i`）时：
   - 推入硬性失败项 `{ state: '✕', hard: true, label: '受试人群为肿瘤相关静脉血栓栓塞症（VTE/DVT/PE/CRT）患者（非健康人群 / 预防性疫苗试验）', ... }`；
   - **`score()` 必须直接返回 `{ pct: 0, tier: '硬性条件不满足', ... }`**！
3. **研究类型（`prefs.type`）与地区偏好（`prefs.region === 'china'`）**：
   - 对照 `INTERVENTIONAL` / `OBSERVATIONAL` 与 `facts.hasChinaSite`。
4. **肿瘤相关 VTE 亚型与抗凝场景精准偏好（`prefs.subtype`）**：
   - `'vte_dvt_pe_doac_lmwh'`：匹配近端/远端 DVT 与肺栓塞（PE）一线 DOACs（阿哌沙班/艾多沙班/利伐沙班）或低分子肝素（LMWH）抗凝（`deep\s+vein|pulmonary\s+embol|\bdvt\b|\bpe\b|caravaggio|hokusai|apixaban|edoxaban|rivaroxaban|dalteparin|enoxaparin|深静脉血栓|肺栓塞|阿哌沙班|艾多沙班|利伐沙班|低分子肝素`）；
   - `'vte_gi_high_bleed_fxi'`：匹配胃肠道/泌尿道高出血风险肿瘤抗凝与新型 XI 因子抑制剂（Abelacimab）（`gastrointestinal|genitourinary|\bgi\b|bleeding\s+risk|abelacimab|factor\s+xi|aster|magnolia|hokusai|dalteparin|胃肠|消化道|泌尿|出血风险|阿贝西单抗|因子\s*xi`）；
   - `'vte_crt_port_picc'`：匹配中心静脉导管/输液港相关性血栓（CRT）与保留导管抗凝（`catheter|port\b|picc|upper\s+extremity|\bcrt\b|导管|输液港|上肢深静脉`）；
   - `'vte_cit_plt_ivcf_khorana'`：匹配伴血小板减少（`PLT <50×10⁹/L`）阶梯减量抗凝、可回收下腔静脉滤器（IVCF）或 Khorana `≥2 分` 高危一级预防（`thrombocytopen|platelet|plt|filter|ivcf|khorana|avert|prophylaxis|血小板减少|滤器|预防`）。
5. **待确认项（`state: '?'`）与分母规则**：
   - 实时招募与入排资格始终推入 `state: '?'`（不计入已对照分母 `checked`）；
   - 已对照项 `checked < 2` 且无硬性失败时，`pct: null, tier: '需补充信息'`。
6. **`score` 函数双调用签名兼容**：
   - 无论调用方传入 `TRIAL_MATCH.score(facts, prefs)`，还是传入 `TRIAL_MATCH.score(TRIAL_MATCH.items(facts, prefs))`，都能自动识别参数是否为 `Array` 并返回包含 `{ items, pct, tier, ok, matched, m, checked, unknown, reason, note }` 的统一结果对象！

---

## 6. 双演示患者档案（供 SQLite 种子与 `prototypes/v0.1/demo-data.js` 落地）

1. **档案 A：`profile-a` · 周建平（63 岁男性 · 模拟档案 A）**
   - **肿瘤原发灶与 VTE 诊断分型**：胃窦低分化腺癌 cT4aN2M1 IV 期（腹膜后淋巴结转移，HER2 阴性，pMMR），正在接受一线 SOX 方案（替吉奥 + 奥沙利铂）化疗。**Khorana 血栓风险评分 = `4 分`（极高危：胃癌原发部位 `+2 分`、化疗前基线 `PLT 365×10⁹/L ≥ 350` `+1 分`、基线 `Hb 96 g/L < 100` `+1 分`）**。于第 2 周期化疗后突发**左下肢近端深静脉血栓形成（股总静脉远段-股浅静脉全段-腘静脉完全闭塞性急性血栓，管腔占据比 `95.0%`，左小腿髌下 10 cm 周径较右侧粗 `4.6 cm`，`EDEMA_GRADE = 3 级`）**，急诊同期行胸部增强 CT（CTPA）检出**右肺下叶基底干及左肺下叶后基底段肺动脉栓塞（PE）**。
   - **sPESI 肺栓塞风险分层与初始抗凝决策**：首诊血压 `126/78 mmHg`（`≥100 mmHg`），但**静息心率 `114 bpm`（`≥110 bpm`，`+1 分`）**、加上**恶性肿瘤病史（`+1 分`）**，不吸氧指脉氧 `SpO₂ 92.0%`（`≥90%`），故 **`sPESI = 2 分`（高危分层组）**；进一步查 `NT-proBNP 860 pg/mL` 轻度升高、`cTnI 0.028 ng/mL` 阴性、超声心动图 `RV/LV 0.92 < 1.0`，综合判定为**中低危肺栓塞合并近端下肢 DVT**。鉴于患者**胃窦原发肿瘤尚未手术切除（DOACs 直接口服抗凝药在未切除胃癌中易诱发上消化道黏膜大出血）**，主诊团队严格遵循 NCCN/ASCO 指南，首选**依诺肝素（Enoxaparin `1.0 mg/kg = 60 mg q12h` 皮下注射）**全量抗凝。
   - **随访主线（覆盖 `<50×10⁹/L` 血小板减少减量防线与 `CrCl 30–50 mL/min` 艾多沙班减半转换）**：
     1) **第 4 周（`2026-07-10`）化疗后 `PLT 36×10⁹/L` 生死防线精准减量**：SOX 第 3 周期后第 11 天血常规报警 **`PLT = 36 × 10⁹/L`（跌入 `<50 × 10⁹/L` [`25–49×10⁹/L`] 核心核对窗口）**，伴脐周注射点 `1.5 cm` 小瘀斑（`BLEEDING_GRADE = 1 级` 轻微出血，大便潜血阴性，`Hb 94 g/L` 稳定）；团队即刻按 ISTH 指南将依诺肝素**减半为 `30 mg (0.5 mg/kg) q12h`**（给药后 4h 抗 Xa 活性峰值 `0.36 IU/mL`），并予海曲泊帕 + rhTPO 升血小板，8 天后 `PLT` 回升至 `>100×10⁹/L` 即恢复全量依诺肝素 `60 mg q12h`（抗 Xa 峰值 `0.76 IU/mL`），成功避免大出血与血栓复发！
     2) **第 4 个月（`2026-10-09`）胃原发灶切除后基于 `CrCl` 与体重精准转换艾多沙班 `30 mg qd`**：患者转化治疗降期后顺利完成腹腔镜远端胃癌根治术（围术期规范桥接，未置入滤器）；术后满 1 个月胃肠吻合口愈合良好，拟由皮下注射转换口服 DOACs。此时核对患者体重 **`58 kg`（`≤60 kg`）** 且 Cockcroft-Gault 肌酐清除率 **`CRCL_CG = 46.5 mL/min`（处于 `30–50 mL/min` 法定减量区间）**，故精准启用减量版 **艾多沙班（Edoxaban `30 mg qd`）**。
     3) **5.5 个月（`2026-11-20`）血管完全再通与零 PTS 收官**：复查双下肢静脉超声示左股浅及腘静脉残余管腔占据比仅 `6.0%`（**`RECANALIZATION_GRADE = 3 级` 完全再通**），CTPA 示双下肺动脉血栓完全吸收；`D-Dimer` 由 `12.80` 降至 `0.44 mg/L FEU` 正常；双小腿周径差缩至 `0.5 cm`（`EDEMA_GRADE = 0 级`）；**Villalta 评分降至 `2 分`（`<5 分`，无血栓后综合征 PTS）**，6 分钟步行距离恢复至 `468 m`。

2. **档案 B：`profile-b` · 林婉清（54 岁女性 · 模拟档案 B）**
   - **肿瘤原发灶与 VTE 诊断分型**：右肺腺癌 cT2bN2M0 IIIB 期（`EGFR` 21 外显子 `L858R` 突变阳性），经右颈内静脉置入右胸壁**植入式静脉输液港（Implanted Port）**行培美曲塞+卡铂联合奥希替尼（Osimertinib `80 mg qd`）治疗。**Khorana 血栓风险评分 = `1 分`（中危：肺癌原发部位 `+1 分`，基线 `PLT 224×10⁹/L`、`Hb 122 g/L`、`WBC 7.4×10⁹/L`、`BMI 22.8 kg/m²` 均 `0 分`）**。置港后第 10 周出现右上肢及右肩颈部酸胀水肿（鹰嘴上 10 cm 右上臂周径较左侧粗 `3.2 cm`，`EDEMA_GRADE = 2 级`），上肢及锁骨下静脉彩超确诊**右侧锁骨下静脉及腋静脉中心静脉导管相关性血栓形成（CRT，围绕输液港导管外壁次全闭塞性附壁血栓，管腔占据比 `82.0%`，`RECANALIZATION_GRADE = 0 级`）**，同时双下肢静脉超声筛查发现右侧小腿比目鱼肌肌间静脉丛小血栓；胸部增强 CT 排除肺栓塞（`sPESI = 1 分`，`SpO₂ 97%`、静息心率 `84 bpm`、`NT-proBNP 95 pg/mL`）。
   - **NCCN 保留输液港（Keep Port In Place）四大条件核对与阿哌沙班抗凝决策**：血管外科与肿瘤科联合核对：1) **输液港仍需用于后续抗肿瘤治疗与定期增强 CT 高压注射**；2) **输液港抽回血顺畅、推注生理盐水无阻力（功能良好）**；3) **胸片确认导管尖端位于上腔静脉下 1/3 与右心房交界处（CAJ 位置正常，无折管异位）**；4) **体温正常、港体局部皮肤无红肿热痛、血培养阴性（无导管相关感染 CRBSI）**。完全满足 NCCN **保留输液港不拔管**指征！鉴于患者为肺腺癌（非消化道/泌尿道腔内肿瘤）、`PLT 224×10⁹/L ≥ 50×10⁹/L`、`CRCL_CG 76.5 mL/min ≥ 50 mL/min`、肝功正常（`ALT 22 U/L`、`TBIL 11.8 μmol/L`），且临床药师确认奥希替尼与阿哌沙班无强效 CYP3A4/P-gp 冲突，遂采用 **依诺肝素桥接后直接口服阿哌沙班（Apixaban `10 mg bid × 7d → 5 mg bid`）保留输液港抗凝**。
   - **随访主线（保留输液港 100% 再通与延长期低剂量二级预防）**：
     1) **抗凝 4–8 周迅速消肿与输液港零中断**：抗凝满 4 周（`2026-07-16`）右上臂周径差由 `3.2 cm` 缩至 `1.2 cm`（`EDEMA_GRADE = 1 级`），超声示锁骨下静脉附壁血栓退缩至 `45.0%`（`RECANALIZATION_GRADE = 2 级`），`D-Dimer` 由 `6.40` 降至 `1.85 mg/L FEU`，抗肿瘤治疗全程使用该输液港未受任何延误。
     2) **满 4 个月（`2026-10-15`）锁骨下静脉完全再通**：超声证实右侧锁骨下静脉及腋静脉管腔完全恢复通畅（残余占据比 `5.0%`，**`RECANALIZATION_GRADE = 3 级` 完全再通**），右下肢肌间静脉血栓完全消失，`D-Dimer 0.42 mg/L FEU` 正常，双上臂周径差 `0.4 cm`（`EDEMA_GRADE = 0 级`）。
     3) **满 5 个月（`2026-11-22`）留置期降阶延长预防与零出血**：因输液港仍留置体内且继续口服奥希替尼维持，满 4 个月后将阿哌沙班平稳降阶为 **`2.5 mg bid` 延长维持抗凝**；5 次随访 `PLT` 均 `>140×10⁹/L`、**ISTH 出血分级全程 `0 级`**、`VILLALTA_SCORE = 1 分`（无 PTS）、`6MWD = 518 m`，实现「保港、溶栓、抗癌、零出血」四重圆满。
