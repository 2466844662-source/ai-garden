# Garden AI v1 系统架构

> 状态：v1 生产后端架构已实现并通过本地门禁；v1.1 养护与趋势后端基线已实现；生产环境验证与前端迁移未完成。

## 1. 总体架构

Garden AI v1 保持 Next.js App Router 单体架构，部署于 Vercel。Supabase 提供 Auth、Postgres、Storage 和 RLS。当前生图效果调优阶段先使用原有千问/DashScope 图像编辑看效果；正式上线前再切换为 GPT Image/OpenAI 主图像编辑供应商，并保留 DashScope 作为高可信备用供应商。

```mermaid
flowchart LR
  G["Guest browser"] --> UI["Next.js UI"]
  UI <--> LS["Zustand guest draft"]
  A["Authenticated browser"] --> UI
  UI --> API["/api/v1 Route Handlers"]
  API --> DB["Supabase Postgres + RLS"]
  UI --> ST["Private Supabase Storage"]
  API --> DS["DashScope / Qwen validation provider"]
  API --> OA["GPT Image / OpenAI production primary"]
  API --> SH["Sharp trusted compositing"]
  API --> SE["Sentry"]
  UI --> PH["PostHog after consent"]
```

## 2. 信任边界

### 游客态

- 可在浏览器完成上传预处理、位置、偏好、推荐、蒙版和点位。
- 草稿存放于 Zustand/localStorage；大图受容量限制。
- 不允许创建正式生成任务、保存云项目或访问其他用户数据。

### 认证态

- Magic Link 回调建立 Supabase session，并恢复游客草稿。
- 项目、生成、PlantNet 识别、资产授权和删除均由服务端重新验证用户。
- 请求中的 `userId` 不可信，真实身份只来自服务端 session。

### 服务端

- 持有 DashScope、OpenAI、Supabase service role、Sentry 等私有凭据；当前调优阶段可只配置 DashScope，正式上线前必须补齐并验证 OpenAI/GPT Image。
- 负责 Zod 校验、额度、幂等、供应商编排、图像合成和错误脱敏。
- RLS 是最终数据安全边界，页面路由保护不是安全控制。

## 3. Guest Draft 登录恢复

1. 游客草稿写入版本化的 `garden-ai-draft-v1`。
2. 点击生成时保存目标路由、草稿版本和一次性恢复标记。
3. Magic Link 回调校验 `next` 只能是站内白名单路径。
4. 登录后恢复结构数据和本地图片；缺失大图时要求重新上传，不丢弃其他输入。
5. 创建云端草稿项目并上传原图、蒙版。
6. 迁移成功后清理一次性恢复标记，保留当前本地缓存用于刷新恢复。

## 4. 图像生成架构

```mermaid
flowchart TD
  R["Validated generation request"] --> Q["Atomic quota reservation"]
  Q --> D0["DashScope / Qwen validation provider"]
  Q --> O["GPT Image / OpenAI production provider"]
  D0 -->|validation success| C["Sharp composite"]
  D0 -->|validation failure| F["Fail without fallback"]
  O -->|success| C["Sharp composite"]
  O -->|timeout 429 5xx| D["DashScope ImageEditProvider once"]
  O -->|input auth content rejection| F["Fail without fallback"]
  D -->|success| C
  D -->|failure| F
  C --> V["Decode, dimensions, metadata validation"]
  V -->|pass| S["Upload result + confirm quota"]
  V -->|fail| F
  F --> X["Release reservation"]
```

`ImageEditProvider` 统一输入原图、蒙版、英文 prompt、`GardenRenderPlan` 和输出尺寸。当前生图效果调优阶段使用原有千问/DashScope 看实际效果，不把 GPT Image 作为调优阻塞项。正式上线前，OpenAI 模型名由必填 `OPENAI_IMAGE_MODEL` 指定，并必须按官方文档和真实 API 完成能力探针、同批样本对比和配置切换。

调优期可通过 `GARDEN_IMAGE_PROVIDER=dashscope` 显式强制走千问/DashScope；默认值 `openai-primary` 保持正式目标架构，即 OpenAI 主链、DashScope 备用链。

Sharp 合成规则：生成图只贡献蒙版内部像素，蒙版外强制使用原图，边缘进行受控羽化。只有合成、解码和尺寸校验通过的结果才标记 `succeeded`。

## 5. 生成执行与幂等

- 用户必须停留在生成页；v1 不提供后台任务中心。
- `POST /api/v1/generations` 创建 `reserved` 任务并返回 job ID。
- `POST /api/v1/generations/:id/run` 在 Vercel 请求内执行主备链。
- 前端可用 `GET /api/v1/generations/:id` 恢复刷新后的状态。
- 每次生成必须携带幂等键；同一用户相同键只返回原任务。
- 超时或失联任务变为 `expired` 并释放额度占位。

## 6. 数据模型

### `garden_plans`

保存用户、标题、位置、气候、偏好、场景、植物、概念、蒙版路径、透视、点位、分析、render plan、结果路径、可信度、规则版本和状态。JSONB 继续承载演进快的设计上下文，常用筛选字段保持标量。

### `generation_jobs`

至少包含：`id`、`user_id`、`garden_plan_id`、`quota_date`、`idempotency_key`、`status`、`provider`、`fallback_provider`、`request_hash`、`result_path`、`error_code`、时间戳。状态为 `reserved | processing | succeeded | failed | expired`。

### 原子限制

- 项目创建 RPC 在用户级事务锁内检查项目数小于 5。
- 额度 RPC 按洛杉矶日期检查成功任务与活跃占位总数小于 3。
- 成功确认将占位变为成功使用；失败和过期释放占位。
- 并发请求不能突破项目或额度限制。

## 7. Storage 生命周期

私有路径格式：`{userId}/{projectId}/{kind}/{uuid}`，`kind` 为 `original | mask | preview`。

客户端先验证 10 MB/4096px，移除 EXIF 并压缩至最长边 2048px。服务端签发受控上传路径前再次检查元数据；生成前验证对象归属和实际解码。删除项目和账号时必须先清理所有路径。

## 8. API 与领域边界

- 页面只编排交互，不直接调用图像供应商。
- Route Handler 负责身份、输入、额度和错误归一化。
- `src/lib` 中的 provider adapter 只处理供应商协议。
- `GardenRenderPlan` 是园艺方案与图像生成之间的稳定契约。
- 共享接口和类型见 [API_SPEC.md](./API_SPEC.md)。

## 9. 监控与隐私

- Sentry 记录 request ID、错误码、路由、供应商类别和耗时，不记录图片、URL、prompt、备注、邮箱或 ZIP。
- PostHog 仅在同意后启用，关闭 session replay，只发送预定义事件和非敏感枚举。
- 日志清洗在服务端集中实现，并通过自动测试验证。
- 账号删除 Route Handler 使用 service role 完成 Storage、业务表和 Auth 删除。

## 10. Migration 与 RLS

- 所有数据库变更进入 `supabase/migrations`，按时间顺序执行。
- `garden_plans`、`generation_jobs` 和 Storage policies 均限制 `auth.uid()`。
- service role 只允许服务端使用。
- migration 必须在空数据库和当前已有 schema 各验证一次。
- 页面中的“缺列后删字段重试”在 v1 migration 完成后移除。

## 11. 当前实现状态

已实现：`supabase/migrations`、`garden_plans` v1 字段、`generation_jobs`、私有资产元数据、RLS、项目/额度 RPC、`/api/v1` Route Handlers、OpenAI/DashScope provider、Sharp 可信合成、PlantNet 服务端代理、账号和资产递归删除、Zod、统一错误及日志清洗。

待完成或外部阻塞：

- migration、RLS、并发/DST 和删除流程尚未在独立 Supabase 环境验证。
- OpenAI/DashScope/PlantNet 尚未使用正式服务端凭据完成受控 smoke test。
- 前端仍在迁移旧保存和旧生成调用；认证页已收敛为 Email Magic Link，版本化游客草稿与安全返回标记已实现，真实登录恢复 E2E 未完成。
- Sentry/PostHog、完整 integration/E2E 和生产运维审计尚未接入。

准确任务状态与阻塞原因见 [V1_TASKS.md](./V1_TASKS.md)。

## 12. v1 之后的架构演进

未来功能不得继续全部堆入 `garden_plans`。v1.1 已开始按领域拆分：

- **养护领域**：`user_gardens`、`garden_plants`、`care_tasks`、`care_events`、`notification_preferences` 和 `weekly_reports` 已有 migration/RLS 与 `/api/v1.1` Route Handlers。规则引擎在服务端根据植物阶段、种植日期、健康状态和显式天气输入生成任务。
- **趋势与商业领域**：`trend_signals`、`regional_rankings` 和 `/api/v1.1/trends` 已实现加州区域、来源、更新时间、`Garden Match`/`Local Trend` 双分数和硬过滤；人工策展后台、商家、商品报价和购买点击仍后置。
- **社区领域**：公开项目、帖子、评论、举报和审核状态；项目默认私有。
- **3D 领域**：对象存储、异步队列、GPU worker、splat/mesh/GLB 资产和场景版本。
- **园丁服务领域**：专业资料、验证状态、服务请求和报价；支付后置。

天气提醒、周报和 3D 重建需要统一异步任务基础设施。GPU 任务不得在 Vercel Route Handler 内执行。趋势、价格和商业推荐必须保存来源、区域和更新时间。完整演进见 [PRODUCT_ROADMAP.md](./PRODUCT_ROADMAP.md)。

### v1.1 数据流

```mermaid
flowchart LR
  P["v1 garden_plan"] --> G["POST /api/v1.1/gardens"]
  G --> UG["user_gardens"]
  G --> GP["garden_plants"]
  GP --> CE["care rule engine"]
  CE --> CT["care_tasks"]
  CT --> WR["weekly_reports"]
  NP["notification_preferences"] --> WR
  RR["regional_rankings"] --> TR["GET /api/v1.1/trends"]
  TS["trend_signals"] --> RR
```

v1.1 后端不直接调用外部天气或通知服务；天气风险必须由显式输入或未来受控数据源提供，通知偏好只做持久化和退订控制。
