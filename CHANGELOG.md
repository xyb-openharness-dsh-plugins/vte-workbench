# 变更记录

只增不删；每条写清"改了什么 + 为什么 + 用户可见结果"。版本号与 VERSION、package.json 三处必须一致。

## 0.2.0 — 2026-11-30

- 升级 5 步急诊闭环标准与 GBS 级交互式统一多维评分：`topbar` 新增「🚑 急诊医生接手卡」30 秒接手弹窗；「抗凝与血栓分型」新增 4 大干预路径卡片与 6 维对比表（`DOAC_LMWH` / `THROMBOLYSIS_CDT` / `IVCF_BRIDGE` / `CRT_KEEP_PORT`）；「应急医院和医生」支持按救治分组筛选、TOP 1-3 拖拽/上下调序、首选送医标记与防送错医院救治能力强制打勾门禁。
- 「安全专护」新增统一多维评分与实时试算（`care/scores_unified`）：支持手工实时试算与急诊语音/一句话口述录入，联动 Khorana（0–6 分）、sPESI（0–6 分）与 Wells-DVT/PE + Cockcroft-Gault CrCl & PLT 防线对照（缺项严格显示 `待补`，不伪造 0 分），并持久化至本机 SQLite `profile_facts` 与 `lab_results`。

## 0.1.0 — 2026-11-27

- 由社区脚手架 dsh-wb-cli@1.10.0-rc.64 (a1d1dc5+dirty) 初始化，仅有注册骨架与健康接口，无业务功能。
