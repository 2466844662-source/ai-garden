# Garden AI v1 / v1.1 API 规范

> 状态：v1 后端契约已实现；v1.1 养护与趋势后端契约已实现本地基线；等待 Supabase、真实供应商和真实趋势/天气来源集成验收
> Base URL：同源 `/api/v1` 与 `/api/v1.1`
> 格式：`application/json`，资产正文通过 Supabase signed upload 直传

本规范覆盖 v1 可信设计闭环，以及 v1.1 养护助手与加州趋势的后端基线。商业、社区、3D 和园丁服务将在对应版本稳定后另行定义接口，范围见 [PRODUCT_ROADMAP.md](./PRODUCT_ROADMAP.md)。

## 1. 通用约定

### 1.1 身份

除特别说明外，所有 v1 接口要求有效 Supabase session。身份只从服务端 cookie/session 获取；请求中的用户 ID 不参与授权。

### 1.2 错误

```ts
interface ApiError {
  code: string;
  message: string;
  requestId: string;
  details?: Record<string, unknown>;
}

interface ErrorResponse {
  error: ApiError;
}
```

| HTTP | 使用场景 |
| --- | --- |
| `400` | JSON 无法解析或基础请求格式错误 |
| `401` | 未登录或 session 失效 |
| `403` | 无权访问项目、任务或资产 |
| `404` | 资源不存在，或为避免泄露所有权而隐藏资源 |
| `409` | 幂等冲突、状态冲突、项目数量达到 5 个 |
| `413` | 文件、请求体或数组超过限制 |
| `422` | Zod 语义校验失败、非法坐标或植物引用 |
| `429` | 每日额度或短期速率限制 |
| `502` | 主备供应商均失败或返回无效内容 |
| `504` | 生成任务超时 |

所有错误必须有 request ID。错误体不得包含密钥、图片、signed URL、完整 prompt、邮箱、备注或供应商原始敏感响应。

### 1.3 幂等

生成请求必须发送 `Idempotency-Key`。同一用户和相同 key 返回原任务；相同 key 对应不同 request hash 时返回 `409 IDEMPOTENCY_CONFLICT`。

### 1.4 输入限制

- Zod schema 默认拒绝未知关键字段。
- 百分比坐标必须在 0-100。
- 原始图片最大 10 MB、最长边 4096px；标准化后最长边 2048px。
- `plantId` 必须来自项目推荐或选中概念。
- 任何校验失败都必须发生在调用付费供应商之前。

## 2. 共享类型

```ts
type GenerationStatus = 'reserved' | 'processing' | 'succeeded' | 'failed' | 'expired';
type ImageProvider = 'openai' | 'dashscope';

interface GenerationResult {
  jobId: string;
  projectId: string;
  status: GenerationStatus;
  provider?: ImageProvider;
  usedFallback: boolean;
  imagePath?: string;
  imageUrl?: string; // 短期 signed URL，仅状态查询时返回
  quotaRemaining: number;
  credibility: 'high';
  error?: ApiError;
}

interface QuotaState {
  date: string; // America/Los_Angeles YYYY-MM-DD
  limit: 3;
  succeeded: number;
  reserved: number;
  remaining: number;
}
```

## 3. 项目接口

### `POST /api/v1/projects`

创建认证用户的草稿项目，并原子检查 5 个项目上限。

请求：

```ts
{ title?: string; draftVersion: 1 }
```

响应 `201`：

```ts
{ project: { id: string; status: 'draft'; title: string; createdAt: string; updatedAt: string } }
```

达到上限返回 `409 PROJECT_LIMIT_REACHED`。历史项目已超过 5 个时不删除数据，只拒绝新建。

### `PATCH /api/v1/projects/:projectId`

保存结构化设计上下文。请求可包含位置、气候、偏好、场景、识别植物、推荐、概念、透视、点位、分析和 render plan。图片字段只能提交已授权的 Storage path，不能提交 data URL 或任意 URL。

使用 `updatedAt` 做乐观并发；版本过期返回 `409 PROJECT_VERSION_CONFLICT`。

### `DELETE /api/v1/projects/:projectId`

删除项目、关联生成任务和 `{userId}/{projectId}/` 下全部资产。成功返回 `204`。部分清理失败时返回可重试错误并保留删除审计记录。

## 4. 资产接口

### `POST /api/v1/projects/:projectId/assets`

为私有 Storage 签发受控上传信息。

```ts
interface AssetUploadRequest {
  kind: 'original' | 'mask';
  contentType: 'image/jpeg' | 'image/png' | 'image/webp';
  sizeBytes: number;
  width: number;
  height: number;
  checksum: string;
}
```

响应 `201`：

```ts
{ path: string; uploadToken: string; expiresAt: string }
```

服务端生成路径 `{userId}/{projectId}/{kind}/{uuid}`，客户端不能指定完整路径。上传完成后，项目 PATCH 保存 path；生成前服务端再次验证所有权、MIME、尺寸和解码。

## 5. 生成接口

### `POST /api/v1/generations`

校验项目、原图、蒙版、点位、render plan、额度和幂等键，并创建额度占位。

```ts
interface CreateGenerationRequest {
  projectId: string;
  feedback?: { rating: 'love' | 'okay' | 'revise'; reasons: string[]; notes: string };
}
```

响应 `201`：

```ts
{ generation: GenerationResult; quota: QuotaState }
```

同一幂等请求返回 `200` 和原任务。额度不足返回 `429 DAILY_GENERATION_LIMIT`。此时尚未扣除成功额度，但活跃任务占用临时名额。

### `POST /api/v1/generations/:jobId/run`

把 `reserved` 任务改为 `processing` 并执行图像编辑 -> Sharp 合成 -> 验证 -> Storage -> 成功确认额度。当前 v1 生图效果调优阶段使用原有千问/DashScope 看效果；正式上线前再替换为 GPT Image/OpenAI 主链，并保留 DashScope 作为可重试备用。

供应商切换规则：

- 当前调优阶段：以千问/DashScope 作为效果验证供应商，不因 GPT Image 未接入而阻塞 prompt 和蒙版改进验收。
- 正式上线前：切换为 GPT Image/OpenAI 主供应商，DashScope 只作为备用供应商。
- 自动切换：超时、429、供应商 5xx。
- 不切换：请求/图片错误、401/403、内容拒绝、所有权错误。
- 最多切换一次，不调用 Stability 或智谱。

成功返回 `200 GenerationResult`。失败任务变为 `failed` 并释放占位。超时变为 `expired`，返回 `504`。

### `GET /api/v1/generations/:jobId`

查询任务、短期 signed result URL 和当前额度。只能读取本人任务。刷新页面时用它恢复状态；v1 不提供后台任务列表或通知。

## 6. 植物识别

### `POST /api/v1/plant-identification`

认证服务端代理 PlantNet。使用 multipart 或已验证的本人原图 path，返回带置信度的候选结果。失败不阻断设计流程，用户可跳过。

```ts
{ plants: Array<{ id: string; commonName: string; scientificName: string; score: number }> }
```

不得在浏览器暴露 PlantNet key。结果必须标记为候选，不得自动认定为现场事实。

## 7. 账号删除

### `DELETE /api/v1/account`

要求有效且近期的 session，以及确认体：

```ts
{ confirmation: 'DELETE' }
```

按顺序删除 Storage、生成任务、项目、用户资料和 Supabase Auth 用户。成功返回 `204`；接口必须可安全重试并记录不含敏感内容的审计状态。

## 8. 旧接口迁移

### 当前状态

- `/api/v1/projects*`、`/api/v1/generations*`、`/api/v1/plant-identification` 和 `/api/v1/account` 已实现。
- `POST /api/garden-analysis` 仍为迁移期智谱/本地 fallback 分析。
- `POST /api/garden-preview` 仍为迁移期接口，已返回 deprecation 与 successor headers；正式 `/api/v1` 链不会调用 Stability、智谱或 placeholder。

### v1 要求

- 前端在公开发布前停止调用两个旧接口。
- 正式生成改用 `/api/v1/generations*`。
- 可保留本地确定性分析作为浏览器领域逻辑，但付费 AI 必须认证和受配额保护。
- 旧接口在迁移期返回 deprecation header，发布前删除或明确禁用。

## 9. 环境变量

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_SITE_URL=

SUPABASE_SERVICE_ROLE_KEY=
OPENAI_API_KEY=
OPENAI_IMAGE_MODEL=
GARDEN_GEN_IMPROVEMENTS_ENABLED=false
GARDEN_IMAGE_PROVIDER=openai-primary
DASHSCOPE_API_KEY=
DASHSCOPE_IMAGE_EDIT_MODEL=
PLANTNET_API_KEY=

SENTRY_DSN=
NEXT_PUBLIC_SENTRY_DSN=
POSTHOG_KEY=
NEXT_PUBLIC_POSTHOG_KEY=
NEXT_PUBLIC_POSTHOG_HOST=
```

## 10. v1.1 养护与趋势接口

v1.1 接口全部要求 Supabase session。请求中的用户 ID 不参与授权。

### `GET /api/v1.1/gardens`

返回当前用户花园列表。

### `POST /api/v1.1/gardens`

创建或从 v1 项目转换用户花园。传入 `sourceProjectId` 时，后端会把项目中的已确认点位转换为 `garden_plants` 档案。

```ts
{
  sourceProjectId?: string;
  name?: string;
  region: 'los_angeles' | 'san_diego' | 'bay_area' | 'sacramento' | 'inland_empire' | 'coastal' | 'desert' | 'northern_california';
  timezone?: string;
  location?: Record<string, unknown>;
  climate?: Record<string, unknown>;
}
```

### `GET /api/v1.1/gardens/:gardenId/plants`

读取花园植物档案。

### `POST /api/v1.1/gardens/:gardenId/plants`

新增真实植物档案。支持植物 ID、名称、品种、照片 path、区域、点位、种植日期、苗木规格、数量、生命周期、光照、浇水分组、健康状态和备注。

生命周期：`planned | purchased | planted | establishment | mature | removed`。

### `PATCH /api/v1.1/gardens/:gardenId/plants/:plantRowId`

更新单个植物档案。删除采用软删除语义：把阶段改为 `removed` 并记录 `removedAt`，不篡改原 v1 设计版本。

### `DELETE /api/v1.1/gardens/:gardenId/plants/:plantRowId`

标记植物为 `removed`。

### `GET /api/v1.1/gardens/:gardenId/tasks`

读取养护任务，可用 `?status=open` 过滤。

### `POST /api/v1.1/gardens/:gardenId/tasks`

默认 `mode=generate`，根据植物阶段、种植日期、健康状态和显式天气输入生成可解释任务。重复生成只插入新任务，不会重新打开已完成、跳过或关闭的任务。

```ts
{
  from?: 'YYYY-MM-DD';
  horizonDays?: number;
  includeWeatherRisks?: boolean;
  weather?: {
    heatF?: number;
    frostF?: number;
    rainInches?: number;
    windMph?: number;
    source?: string;
  };
}
```

`mode=custom` 时创建用户自定义任务。

### `PATCH /api/v1.1/care-tasks/:taskId`

任务操作：

```ts
{ action: 'complete' | 'skip' | 'snooze' | 'dismiss'; snoozedUntil?: 'YYYY-MM-DD' }
```

每次操作写入 `care_events`，用于任务历史和周报。

### `POST /api/v1.1/gardens/:gardenId/weekly-report`

生成并持久化周报。周报包含已完成/延期数量、下周优先任务、需关注植物、天气风险提示和季节性保守建议。

### `GET /api/v1.1/trends`

返回加州趋势推荐。查询参数：`region` 必填，`climate`、`sun`、`water`、`maintenance`、`avoid`、`limit` 可选。响应同时包含：

- `gardenMatch`：气候、场地、偏好和维护适配分。
- `localTrend`：区域趋势分。
- `sources` 和 `updatedAt`。
- `guardrails`：趋势不能覆盖气候、安全、侵入性、火险、毒性和用户避雷项。

当前允许使用 seed/curated 数据做开发验证；公开趋势宣称前必须接入授权来源或人工审核。

### `GET/PATCH /api/v1.1/notification-preferences`

读取或更新周报、关键天气、建植提醒、渠道、quiet hours、时区和退订状态。v1.1 当前只保存偏好，不负责实际投递通知。

启动时通过环境 schema 校验。服务端密钥缺失时，生产环境应启动失败；开发模式可明确禁用对应能力，但不能静默返回正式效果图。

## 10. 测试映射

- 项目/资产：`V1-DATA-*`、`V1-ASSET-*`、`V1-PROJ-*`。
- 生成与额度：`V1-GEN-*`、`V1-QA-002`、`V1-QA-006`。
- PlantNet：`V1-PLANT-001`、`V1-PLANT-005`。
- 身份和删除：`V1-AUTH-*`、`V1-OBS-007`、`V1-QA-003`。

完整任务见 [V1_TASKS.md](./V1_TASKS.md)。

## 11. 后续版本接口边界

未来能力不得无版本治理地追加到现有生成请求。预计按领域增加：

- 养护：花园植物、任务、任务事件、通知偏好和周报。
- 趋势与购买：区域榜单、报价、商家、库存和渠道点击。
- 社区：公开项目、帖子、评论、举报和审核。
- 3D：扫描任务、场景资产、场景版本和 GPU 任务状态。
- 园丁服务：专业资料、服务请求和报价。

新增契约必须先明确身份、隐私、数据来源、幂等、删除和速率限制，再进入实现。
