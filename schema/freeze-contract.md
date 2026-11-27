# Schema 冻结契约（小栓宝 VtePal · 肿瘤相关静脉血栓栓塞症 · CX-007）

- 冻结迁移文件：`schema/0001_initial.sql`
- 全量镜像文件：`schema/schema.sql`
- SHA-256：`09242d3c8137b7ed7a6f49606c12fadd3e451e840ec25a435df0cc7e94ef85b2`
- 冻结日期：`2026-11-27`

## 不可变契约

1. `0001_initial.sql` 冻结后禁止原地修改，后续变更只能新增 `0002_*.sql` 增量迁移。
2. `schema/schema.sql` 必须与 `schema/0001_initial.sql` 保持逐字节一致。
3. 全库 25 张表严禁出现任何判读类、分期推算类、危险度推算类或入选资格类列名；DVT/PE/CRT/SVT 解剖定位、Khorana 评分、sPESI 风险分层、PICC/输液港保留导管四条件与可回收滤器指征仅原话照录。
4. 所有私密敏感表均带 `is_private` 字段（`feelings_logs` 缺省为 `1`），看板摘要 / 复诊导出 / AI 对话上下文三出口共享 `lib/privacy.mjs` 强制隔离。
