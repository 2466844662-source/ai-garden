# Garden AI 产品 Backlog

> 本文管理 v1 Epic 和 v1 之后的产品方向。工程级任务、依赖与验收见 [V1_TASKS.md](./V1_TASKS.md)，长期更新路线见 [PRODUCT_ROADMAP.md](./PRODUCT_ROADMAP.md)，跨版本状态与开发批次见 [DEVELOPMENT_TRACKER.md](./DEVELOPMENT_TRACKER.md)。
> 状态快照：2026-06-26；v1 后端与 v1.1 后端基线本地实现完成，生产与完整产品验收未完成。

## 1. 状态定义

- `BASELINE`：当前原型已有，但不代表达到 v1 生产质量。
- `TODO`：v1 尚未实施。
- `IN_PROGRESS`：实施中。
- `BLOCKED`：存在明确外部阻塞。
- `DONE`：达到任务验收并通过验证。

## 2. 当前原型 Baseline

| 状态 | 能力 | v1 差距 |
| --- | --- | --- |
| BASELINE | Next.js 分步流程 | 身份边界和游客恢复需调整 |
| BASELINE | Zustand 本地恢复 | 需版本化 guest draft 和登录迁移 |
| BASELINE | 加州植物库与推荐 | 需明确数据边界和测试 |
| BASELINE | 蒙版、透视、点位 | 需服务端输入与几何校验 |
| BASELINE | DashScope/文生图回退 | 需改为 OpenAI 主链、DashScope 高可信备用 |
| BASELINE | Supabase Auth/表/Storage | 需 migration、配额、项目限制和完整 RLS |
| BASELINE | 项目保存与恢复 | 需完整资产生命周期和乐观并发 |
| BASELINE | 中英文基础 | v1 以英文发布验收 |

## 3. v1 Epic

| Epic | Priority | Status | 目标 | 任务范围 |
| --- | --- | --- | --- | --- |
| 基础工程 | P0 | IN_PROGRESS | 依赖、CI、错误契约已落地；环境启动校验与完整测试分层待收口 | [V1-FND-001 - V1-FND-005](./V1_TASKS.md#v1-fnd-基础工程) |
| 身份与游客草稿 | P0 | IN_PROGRESS | v1 API 鉴权、安全回调、单一 Magic Link 页面和版本化本地草稿已完成；真实登录往返与完整草稿迁移 E2E 未完成 | [V1-AUTH-001 - V1-AUTH-006](./V1_TASKS.md#v1-auth-身份与游客草稿) |
| 数据与权限 | P0 | BLOCKED | migration、RLS 和原子 RPC 已实现；等待独立 Supabase 验证 | [V1-DATA-001 - V1-DATA-007](./V1_TASKS.md#v1-data-数据与权限) |
| 图片资产 | P0 | BLOCKED | signed upload、内容验证和递归清理已实现；等待 Storage 集成测试 | [V1-ASSET-001 - V1-ASSET-007](./V1_TASKS.md#v1-asset-图片资产) |
| 可信图像生成 | P0 | BLOCKED | 正式主备链、可信合成和显式生成确认 UI 已实现；等待前端 `/api/v1` job 恢复、真实供应商和数据库故障注入 | [V1-GEN-001 - V1-GEN-012](./V1_TASKS.md#v1-gen-图像生成) |
| 项目闭环 | P0 | IN_PROGRESS | 后端项目 API 与限制已实现；前端自动保存恢复仍在旧路径 | [V1-PROJ-001 - V1-PROJ-006](./V1_TASKS.md#v1-proj-项目闭环) |
| 植物与气候 | P1 | IN_PROGRESS | PlantNet 服务端代理已实现；领域内容与交互测试未完成 | [V1-PLANT-001 - V1-PLANT-005](./V1_TASKS.md#v1-plant-植物与气候) |
| 监控与隐私 | P0 | IN_PROGRESS | 日志清洗与删除接口已实现；Sentry、PostHog 和 Privacy 页面未完成 | [V1-OBS-001 - V1-OBS-007](./V1_TASKS.md#v1-obs-监控与隐私) |
| 测试与发布 | P0 | IN_PROGRESS | 本地 lint/typecheck/unit/build 通过；集成、E2E、试运行和审计未完成 | [V1-QA-001 - V1-QA-010](./V1_TASKS.md#v1-qa-测试与发布) |

所有 P0 必须完成才能公开发布。P1 植物与气候任务也属于“可信设计闭环”的发布要求，不可无说明跳过。

## 4. v1.1：养护助手与加州趋势

当前后端状态：

- DONE：用户花园和植物档案数据模型、RLS 与 `/api/v1.1/gardens*` 接口。
- DONE：建植期、日常检查和显式天气风险养护任务规则引擎。
- DONE：任务完成、跳过、延期、关闭和事件记录后端。
- DONE：每周摘要后端生成与持久化。
- DONE：加州区域流行风格、植物推荐、`Garden Match`/`Local Trend` 双分数、来源更新时间和硬性安全过滤后端。
- DONE：通知偏好、quiet hours、退订后端。
- IN_PROGRESS：前端 UI、中英完整展示、单位本地化、季节报告、真实天气/趋势数据接入和通知投递。
- BLOCKED：人工策展后台、授权趋势来源和独立 Supabase/RLS 集成验收。

## 5. v1.2-v1.3：购买与社区

### v1.2 购买与价格

- 购物清单、苗木规格、数量和预算区间。
- 苗圃/线上商家 feed、库存时间和购买链接。
- 替代植物、Affiliate/Sponsored 标识和商业数据治理。

### v1.3 家庭花园社区

- 项目分享、前后对比、本地问答和养护日志。
- 基于公开方案创建自己的版本。
- 举报、屏蔽、审核、反垃圾和位置隐私。

## 6. v2：3D 与园丁服务

- v2.0：视频上传、Gaussian Splatting 重建、3D Viewer 和手动植物摆放。
- v2.1：代理几何、AI 3D 点位、可编辑植物资产和多视角输出。
- v2.2：园丁目录、验证资料、只读方案分享和请求报价。
- 后期：在合规与运营成熟后评估预约、支付、评价和纠纷处理。

## 7. 其他长期规划

- 美国全国植物库与 USDA zone 数据。
- 商业套餐和额外生成额度。
- 生长时间线、成熟度和多年季相模拟。
- 土壤检测、灌溉分区和雨水利用。
- PDF 导出、不可变版本、面积标定和无障碍画布。
- 施工任务和材料进度管理。

## 8. 发布顺序

1. 基础工程、数据模型、身份和 Storage。
2. OpenAI 能力探针、主备 provider、配额和可信合成。
3. 项目保存恢复、植物识别和隐私删除。
4. Sentry/PostHog、自动化测试和 Preview 环境。
5. 20-50 人两周试运行、质量审计和公开发布。
6. 发布稳定后启动养护档案与趋势系统，不并行开放社区和服务市场。
7. 3D 以独立 POC/Beta 运行，不阻塞养护和购买主线。

## 9. 文档维护

- v1 任务状态只在 `V1_TASKS.md` 更新，本文同步 Epic 状态。
- API 变化同步 `API_SPEC.md`。
- 产品范围同步 `PROJECT.md`。
- 信任边界和数据流同步 `ARCHITECTURE.md`。
- 园艺、可信度、配额或隐私规则同步 `GARDEN_RULES.md`。
- 未来版本范围、进入条件和成功指标同步 `PRODUCT_ROADMAP.md`。
