# Garden AI v1 工程任务表

> 本表是 v1 唯一工程执行清单。状态已按 2026-06-19 仓库实现与本地验证结果更新。
> 状态：`TODO | IN_PROGRESS | BLOCKED | DONE`。依赖为 `-` 表示可独立启动。

养护、趋势、购买、社区、3D 和园丁服务不属于本表，统一按 [PRODUCT_ROADMAP.md](./PRODUCT_ROADMAP.md) 在 v1 发布稳定后另行拆解；跨版本状态和推荐开发顺序见 [DEVELOPMENT_TRACKER.md](./DEVELOPMENT_TRACKER.md)。

## 执行规则

- 只有交付物完成、验收标准满足且验证通过后才能标记 `DONE`。
- 开始任务时改为 `IN_PROGRESS`；明确外部阻塞时改为 `BLOCKED` 并记录原因。
- API、schema、migration 或领域规则变更必须同步对应文档。
- P0 是公开发布阻塞项；P1 植物与气候任务也是 v1 可信承诺的一部分。

### 当前阻塞

- `BLOCKED-SUPABASE`：缺少可执行 migration、双用户 RLS、并发/DST 和删除残留测试的独立 Supabase 环境及 service role。
- `BLOCKED-PROVIDERS`：缺少 OpenAI 与 PlantNet 正式服务端密钥；DashScope 尚未完成与 OpenAI 同批样本 smoke test。
- `BLOCKED-RELEASE`：Preview、Sentry/PostHog、两周试运行和 50 次生成审计依赖部署环境与真实测试用户。

## V1-FND 基础工程

| ID | Epic | Priority | Status | Dependencies | Deliverable | Acceptance Criteria | Verification |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V1-FND-001 | 基础工程 | P0 | BLOCKED | - | `supabase/migrations` 基线及迁移说明 | 空库与当前 schema 均可按顺序升级，重复执行不破坏数据 | `BLOCKED-SUPABASE`：SQL 与说明已交付，等待临时环境全量/升级验证 |
| V1-FND-002 | 基础工程 | P0 | IN_PROGRESS | - | Zod、OpenAI SDK、Sharp、Sentry、PostHog、Vitest、Playwright 依赖及基础配置 | 依赖版本锁定，无未使用的生产配置，Next build 可运行 | Zod/OpenAI/Sharp/Vitest 与 build 已通过；Sentry/PostHog/Playwright 未完成 |
| V1-FND-003 | 基础工程 | P0 | IN_PROGRESS | V1-FND-002 | 服务端与公开环境变量 schema | 生产缺少必需密钥时启动失败，开发禁用能力时有明确提示 | schema 已实现；缺失变量启动测试未完成 |
| V1-FND-004 | 基础工程 | P0 | IN_PROGRESS | V1-FND-002 | CI workflow 和标准 scripts | PR 自动执行 lint、typecheck、unit、integration、E2E、build，任一失败阻断 | lint/typecheck/unit/build workflow 已有；integration/E2E 与失败注入未完成 |
| V1-FND-005 | 基础工程 | P0 | DONE | V1-FND-002 | request ID、结构化日志、`ApiError` 工具 | 所有 v1 Route Handler 使用统一错误结构且不泄露敏感数据 | v1 handlers、日志清洗测试、lint/typecheck/build 通过 |

## V1-AUTH 身份与游客草稿

| ID | Epic | Priority | Status | Dependencies | Deliverable | Acceptance Criteria | Verification |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V1-AUTH-001 | 身份与游客草稿 | P0 | IN_PROGRESS | V1-FND-003 | 仅 Email Magic Link 的认证页面 | 密码、手机和演示 OAuth 入口移除，邮件状态和错误完整 | 单一邮箱入口、发送后状态与换邮箱交互已实现并完成桌面浏览器检查；真实 Supabase Magic Link 往返待验证 |
| V1-AUTH-002 | 身份与游客草稿 | P0 | IN_PROGRESS | V1-AUTH-001 | 公开/保护路由 middleware | 游客可走设计流程，项目、总结和受保护 API 要求登录 | middleware 边界已调整；Playwright 路由验证未完成 |
| V1-AUTH-003 | 身份与游客草稿 | P0 | IN_PROGRESS | V1-AUTH-001 | `garden-ai-draft-v1`、安全 next 路径和恢复标记 | 点击生成前完整保存草稿，只接受站内白名单回调路径 | Zustand persistence 已版本化为 `garden-ai-draft-v1`，Magic Link 写入返回标记且 callback 白名单已实现；完整迁移清理和往返 E2E 待完成 |
| V1-AUTH-004 | 身份与游客草稿 | P0 | TODO | V1-AUTH-003, V1-ASSET-002 | 登录后草稿恢复与缺图处理 | 结构数据、蒙版、透视、点位恢复；大图缺失只要求重传图片 | Magic Link 往返 E2E，含刷新和大图场景 |
| V1-AUTH-005 | 身份与游客草稿 | P0 | BLOCKED | V1-AUTH-002, V1-FND-005 | v1 API 统一服务端鉴权 | 伪造 userId 无效，未登录请求不触发数据库写入或供应商调用 | 鉴权已覆盖全部 v1 handlers；`BLOCKED-SUPABASE` 集成验证待完成 |
| V1-AUTH-006 | 身份与游客草稿 | P0 | TODO | V1-AUTH-004 | 认证异常测试集 | 过期链接、重复回调、会话失效和返回路径均可恢复或明确报错 | Playwright + Supabase mock/测试项目 |

## V1-DATA 数据与权限

| ID | Epic | Priority | Status | Dependencies | Deliverable | Acceptance Criteria | Verification |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V1-DATA-001 | 数据与权限 | P0 | BLOCKED | V1-FND-001 | `garden_plans` v1 migration 和生成类型 | 新字段覆盖蒙版、透视、render plan、规则版本、更新时间，旧数据可读 | migration 与类型已交付、typecheck 通过；`BLOCKED-SUPABASE` 升级测试待完成 |
| V1-DATA-002 | 数据与权限 | P0 | BLOCKED | V1-FND-001 | `generation_jobs` 表、约束和索引 | 状态、用户、项目、配额日、幂等键、供应商和错误字段完整 | schema 已交付；`BLOCKED-SUPABASE` 约束测试待完成 |
| V1-DATA-003 | 数据与权限 | P0 | BLOCKED | V1-DATA-001 | 原子创建项目 RPC | 并发创建不能突破 5 个项目，更新不计入新建 | RPC 已交付；`BLOCKED-SUPABASE` 并发测试待完成 |
| V1-DATA-004 | 数据与权限 | P0 | BLOCKED | V1-DATA-002 | 额度保留、成功确认、失败释放 RPC | 洛杉矶日内最多 3 个成功或活跃占位，失败/过期释放 | RPC 已交付；`BLOCKED-SUPABASE` 并发、跨日和 DST 测试待完成 |
| V1-DATA-005 | 数据与权限 | P0 | BLOCKED | V1-DATA-001, V1-DATA-002 | 表与 Storage RLS migration | 用户只可 CRUD 本人项目、任务和路径 | RLS 已交付；`BLOCKED-SUPABASE` 双用户越权测试待完成 |
| V1-DATA-006 | 数据与权限 | P0 | TODO | V1-DATA-005 | 自动化双用户权限测试套件 | 用户 A 对用户 B 的读取、修改、删除、signed URL 全部失败 | CI 集成测试通过 |
| V1-DATA-007 | 数据与权限 | P0 | IN_PROGRESS | V1-DATA-003 | 旧项目兼容和超限策略 | 旧 JSONB 可恢复；超过 5 个的用户可查看删除但不可新建 | migration 兼容字段与后端拒绝已实现；fixture/UI 集成测试未完成 |

## V1-ASSET 图片资产

| ID | Epic | Priority | Status | Dependencies | Deliverable | Acceptance Criteria | Verification |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V1-ASSET-001 | 图片资产 | P0 | TODO | V1-FND-002 | 客户端文件大小与尺寸检查 | 超过 10 MB 或 4096px 明确拒绝，支持 JPEG/PNG/WebP | 浏览器单元测试与样本图片测试 |
| V1-ASSET-002 | 图片资产 | P0 | TODO | V1-ASSET-001 | EXIF 清理和最长边 2048px 标准化 | 输出无 EXIF、方向正确、尺寸受限且视觉可用 | 图片元数据和像素尺寸测试 |
| V1-ASSET-003 | 图片资产 | P0 | BLOCKED | V1-DATA-005, V1-AUTH-005 | 私有 signed upload 接口 | 路径由服务端生成且限定本人项目、kind、MIME、尺寸和过期时间 | 接口与上传元数据已实现；`BLOCKED-SUPABASE` Storage 集成测试待完成 |
| V1-ASSET-004 | 图片资产 | P0 | BLOCKED | V1-ASSET-003, V1-DATA-001 | 原图、蒙版、预览 path 持久化 | 数据库不保存 data URL 或永久公开 URL，恢复使用短期 signed URL | path schema 与短期 URL 已实现；`BLOCKED-SUPABASE` 往返检查待完成 |
| V1-ASSET-005 | 图片资产 | P0 | BLOCKED | V1-ASSET-003 | 服务端对象所有权和真实内容验证 | 伪造 MIME、损坏文件、越界尺寸和他人 path 在生成前拒绝 | 所有权、MIME、尺寸、checksum、解码校验已实现；恶意 Storage 样本待验证 |
| V1-ASSET-006 | 图片资产 | P0 | BLOCKED | V1-ASSET-004 | 项目资产递归清理 | 删除项目后对应前缀无对象，其他项目不受影响 | 递归清理与审计已实现；`BLOCKED-SUPABASE` Storage 验证待完成 |
| V1-ASSET-007 | 图片资产 | P0 | IN_PROGRESS | V1-ASSET-005, V1-ASSET-006 | 资产安全回归测试集 | 覆盖损坏图片、伪造 MIME、路径穿越、越权和部分删除失败 | schema/解码/合成测试已有；API 安全回归未完成 |

## V1-GEN 图像生成

| ID | Epic | Priority | Status | Dependencies | Deliverable | Acceptance Criteria | Verification |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V1-GEN-001 | 图像生成 | P0 | DONE | V1-FND-002 | 供应商无关 `ImageEditProvider` 接口 | OpenAI 与 DashScope 使用相同输入输出和规范化错误 | TypeScript 与 provider contract 测试通过 |
| V1-GEN-002 | 图像生成 | P0 | BLOCKED | V1-GEN-001 | OpenAI/GPT Image 官方能力探针报告与固定配置 | 正式上线前验证当前模型、蒙版、尺寸、格式、延迟、拒绝和错误码；确定 `OPENAI_IMAGE_MODEL` | 当前生图效果调优阶段先用原有千问/DashScope 看效果；`BLOCKED-PROVIDERS`：缺少 OpenAI key 与受控样本记录 |
| V1-GEN-002A | 图像生成 | P0 | DONE | V1-GEN-001 | 调优期供应商开关 | `GARDEN_IMAGE_PROVIDER=dashscope` 可强制千问/DashScope；默认 `openai-primary` 保持正式目标链路 | provider orchestration 测试覆盖强制 DashScope 分支 |
| V1-GEN-003 | 图像生成 | P0 | BLOCKED | V1-GEN-002, V1-FND-003 | OpenAI image edit provider | 发送原图、蒙版和约束 prompt，规范化返回及错误，不记录敏感内容 | provider 已实现；`BLOCKED-PROVIDERS` 真实 API 测试待完成 |
| V1-GEN-004 | 图像生成 | P0 | IN_PROGRESS | V1-GEN-001 | DashScope fallback provider | 现有实现适配统一接口，轮询有上限并返回规范化错误 | adapter 与轮询上限已实现；独立成功/失败/超时 mock 尚未补齐 |
| V1-GEN-005 | 图像生成 | P0 | DONE | V1-GEN-003, V1-GEN-004 | 主备错误分类和一次切换 | 仅超时、429、5xx 切换；输入、认证、内容拒绝不切换 | 7 个参数化 orchestration 测试通过 |
| V1-GEN-006 | 图像生成 | P0 | BLOCKED | V1-DATA-002, V1-DATA-004, V1-FND-005 | 创建、执行、查询任务及幂等 | 状态迁移合法，同键同请求复用，异请求冲突，超时释放占位 | handlers 与过期释放已实现；`BLOCKED-SUPABASE` 状态机并发测试待完成 |
| V1-GEN-007 | 图像生成 | P0 | DONE | V1-GEN-003, V1-ASSET-005 | Sharp 蒙版合成 | 蒙版外最终像素来自原图，边缘羽化受控，输出尺寸一致 | 像素级 fixture 测试通过 |
| V1-GEN-008 | 图像生成 | P0 | IN_PROGRESS | V1-GEN-007 | 输出与 render plan 验证及元数据 | 无法解码、空图、错误尺寸或缺元数据不得成功 | 解码/尺寸/render plan 检查已实现；完整异常矩阵未完成 |
| V1-GEN-009 | 图像生成 | P0 | DONE | V1-GEN-005 | 移除低可信正式回退 | 正式链不调用 Stability/智谱，不保存 placeholder 为效果图 | `/api/v1` 代码搜索与 provider 测试通过；旧接口已 deprecate |
| V1-GEN-010 | 图像生成 | P0 | IN_PROGRESS | V1-GEN-006 | 页面内生成、进度、刷新恢复、错误和重试 | 用户停留可完成；刷新恢复 job；离开不承诺后台完成；失败保留方案 | 已移除进入页面自动生成，改为显式额度确认、单一真实状态进度与失败不扣额度说明；`/api/v1` job 刷新恢复和 Playwright 矩阵待完成 |
| V1-GEN-011 | 图像生成 | P0 | BLOCKED | V1-GEN-006, V1-GEN-008, V1-ASSET-004 | 成功持久化和原子额度确认 | 只有图片上传与项目更新成功后计入成功额度，重复回调不重复扣除 | 持久化顺序与幂等代码已实现；`BLOCKED-SUPABASE` 故障注入待完成 |
| V1-GEN-012 | 图像生成 | P0 | BLOCKED | V1-GEN-011 | 主备生成完整测试矩阵 | 当前阶段覆盖千问/DashScope 生图效果验证；正式上线前覆盖 GPT Image/OpenAI 成功、可重试备用成功、双失败、内容拒绝、认证错误 | 本地 fallback 分类通过；`BLOCKED-PROVIDERS` smoke test 待完成 |

## V1-PROJ 项目闭环

| ID | Epic | Priority | Status | Dependencies | Deliverable | Acceptance Criteria | Verification |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V1-PROJ-001 | 项目闭环 | P0 | TODO | V1-AUTH-004, V1-DATA-003 | 登录后自动创建云草稿 | 首次正式生成前创建一次项目，重复回调不重复创建 | Magic Link + 幂等 E2E |
| V1-PROJ-002 | 项目闭环 | P0 | IN_PROGRESS | V1-PROJ-001, V1-ASSET-004 | 完整设计上下文自动保存 | 位置、气候、偏好、植物、蒙版、透视、点位、分析、render plan 均保存 | PATCH 契约与持久化字段已实现；前端自动保存和往返测试未完成 |
| V1-PROJ-003 | 项目闭环 | P0 | IN_PROGRESS | V1-PROJ-002 | 完整项目恢复 | 恢复后可继续查看、编辑和生成，不依赖失效的旧 signed URL | 生成结果短期 URL 已实现；完整项目读取与新会话 E2E 未完成 |
| V1-PROJ-004 | 项目闭环 | P0 | TODO | V1-DATA-003 | 5 项目限制 UI | 显示使用量和明确删除提示，前后端限制一致 | 4/5/6 项目边界 E2E |
| V1-PROJ-005 | 项目闭环 | P0 | BLOCKED | V1-ASSET-006, V1-PROJ-003 | 项目删除确认与结果状态 | 用户确认后清理数据和资产，失败可重试且不误删其他项目 | 后端递归删除与审计已实现；`BLOCKED-SUPABASE` 故障注入待完成 |
| V1-PROJ-006 | 项目闭环 | P0 | IN_PROGRESS | V1-PROJ-003 | 移除季节生成入口并兼容历史字段 | v1 无新季节请求；旧季节数据不导致恢复报错 | Preview 新季节生成入口已移除，历史季节数据仍可只读展示；其余旧入口搜索、fixture 恢复和 E2E 待完成 |

## V1-PLANT 植物与气候

| ID | Epic | Priority | Status | Dependencies | Deliverable | Acceptance Criteria | Verification |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V1-PLANT-001 | 植物与气候 | P1 | BLOCKED | V1-AUTH-005, V1-ASSET-005 | 认证 PlantNet 服务端代理 | 浏览器无 PlantNet key，只处理本人图片并有超时和限流 | 代理、鉴权、超时和原子限流已实现；`BLOCKED-PROVIDERS` API 验证待完成 |
| V1-PLANT-002 | 植物与气候 | P1 | TODO | V1-PLANT-001 | 候选置信度和跳过交互 | 用户可跳过、取消候选或保留，文案不声称确定识别 | 组件测试和 Playwright |
| V1-PLANT-003 | 植物与气候 | P1 | TODO | - | 加州植物数据边界与来源说明 | UI 和文档明确加州范围，推荐不声称全国适用 | 内容审查和推荐 fixture 测试 |
| V1-PLANT-004 | 植物与气候 | P1 | TODO | V1-PLANT-003 | 天气、长期气候和 zone 文案区分 | 当前天气不显示为长期适生结论，不确定性进入 warnings | UI 内容测试和园艺审查 |
| V1-PLANT-005 | 植物与气候 | P1 | TODO | V1-PLANT-002, V1-PLANT-004 | 推荐和识别领域测试 | 覆盖候选、避雷项、保留植物、未知光照和无气候数据 | 单元测试通过 |

## V1-OBS 监控与隐私

| ID | Epic | Priority | Status | Dependencies | Deliverable | Acceptance Criteria | Verification |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V1-OBS-001 | 监控与隐私 | P0 | TODO | V1-FND-003, V1-FND-005 | Sentry 浏览器与服务端接入 | 捕获错误、性能和 request ID，不影响正常请求 | 测试错误在 Preview 环境可追踪 |
| V1-OBS-002 | 监控与隐私 | P0 | DONE | V1-OBS-001 | 敏感字段清洗器和测试 | 图片、URL、prompt、备注、邮箱、ZIP、token 不进入事件或日志 | 嵌套敏感字段自动注入测试通过 |
| V1-OBS-003 | 监控与隐私 | P0 | TODO | V1-FND-003 | PostHog 接入并关闭 replay | 未同意前不初始化；同意后只发送允许事件 | 网络请求测试和 PostHog 配置审查 |
| V1-OBS-004 | 监控与隐私 | P0 | TODO | V1-OBS-003 | 分析同意、拒绝和撤回控制 | 用户选择持久化且可随时撤回，撤回后停止发送 | Playwright 与网络拦截测试 |
| V1-OBS-005 | 监控与隐私 | P0 | TODO | V1-OBS-002, V1-OBS-004 | 事件字典和主流程埋点 | 仅记录步骤、结果枚举、耗时、供应商类别和额度，不含敏感属性 | 事件 schema 单元测试和漏斗检查 |
| V1-OBS-006 | 监控与隐私 | P0 | TODO | V1-OBS-004 | 英文 Privacy Policy 页面 | 说明照片、供应商、保留、分析、删除和联系方式，所有采集入口可访问 | 内容审查、链接检查和移动端截图 |
| V1-OBS-007 | 监控与隐私 | P0 | BLOCKED | V1-DATA-005, V1-ASSET-006, V1-OBS-006 | 账号及关联数据删除 | `DELETE` 确认后清理 Storage、项目、任务、资料、Auth，接口可重试 | 后端确认、近期会话、清理与审计已实现；`BLOCKED-SUPABASE` 残留验证待完成 |

## V1-QA 测试与发布

| ID | Epic | Priority | Status | Dependencies | Deliverable | Acceptance Criteria | Verification |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V1-QA-001 | 测试与发布 | P0 | IN_PROGRESS | V1-FND-004, V1-PLANT-005 | 领域算法单元测试套件 | 推荐、布局、透视、render plan、prompt、fallback 关键分支覆盖 | provider/schema/log/composite 共 12 个测试通过；完整领域覆盖与报告未完成 |
| V1-QA-002 | 测试与发布 | P0 | IN_PROGRESS | V1-GEN-012, V1-FND-004 | API 与供应商 mock 集成测试 | 所有 `/api/v1` 成功和错误契约稳定，测试不访问真实付费 API | provider mock 已有；完整 Route Handler 契约测试未完成 |
| V1-QA-003 | 测试与发布 | P0 | BLOCKED | V1-AUTH-006, V1-DATA-006, V1-OBS-007 | Auth、RLS、删除集成测试 | 未登录、会话失效、双用户越权和账号删除全部覆盖 | `BLOCKED-SUPABASE`：独立双用户环境未提供 |
| V1-QA-004 | 测试与发布 | P0 | TODO | V1-PROJ-006, V1-GEN-010 | 桌面端完整 E2E | 游客到登录、生成、保存、恢复、删除流程无阻塞 | Playwright Chromium 桌面视口通过 |
| V1-QA-005 | 测试与发布 | P0 | TODO | V1-QA-004 | 移动端完整 E2E | 核心流程无重叠、溢出和不可触控控件 | Playwright 手机视口与截图审查 |
| V1-QA-006 | 测试与发布 | P0 | BLOCKED | V1-DATA-004, V1-GEN-011 | 配额、项目上限和时区边界测试 | 并发、午夜、DST、失败释放和幂等均不突破限制 | `BLOCKED-SUPABASE`：RPC 已实现，数据库并发和时间冻结测试待完成 |
| V1-QA-007 | 测试与发布 | P0 | TODO | V1-QA-002, V1-QA-003, V1-QA-005 | Vercel Preview 发布检查表 | 环境变量、migration、RLS、供应商、监控、隐私链接全部可用 | Preview smoke test 签字记录 |
| V1-QA-008 | 测试与发布 | P0 | TODO | V1-QA-007 | 20-50 人两周试运行记录 | 覆盖真实照片、设备和网络，问题分级并进入任务系统 | 测试名单、事件数据和问题清单 |
| V1-QA-009 | 测试与发布 | P0 | TODO | V1-QA-008 | 质量、成功率和隐私审计报告 | 50 次受控生成主备成功率 >=90%，无高严重度问题或敏感数据泄露 | Sentry/PostHog/Storage/DB 联合审计 |
| V1-QA-010 | 测试与发布 | P0 | TODO | V1-QA-009 | v1 公开发布门禁记录 | 所有 P0 和 v1 P1 完成，文档、回滚、监控和删除流程确认 | 发布评审清单全部通过 |

## 里程碑依赖

1. **M1 基础可开发**：`V1-FND-*`。
2. **M2 数据与身份安全**：`V1-AUTH-*`、`V1-DATA-*`、`V1-ASSET-*`。
3. **M3 可信生成闭环**：`V1-GEN-*`、`V1-PROJ-*`。
4. **M4 内容与隐私完备**：`V1-PLANT-*`、`V1-OBS-*`。
5. **M5 发布验证**：`V1-QA-*`。

## 发布完成定义

- 所有 P0 与 v1 P1 任务为 `DONE`。
- CI、Preview smoke test、双用户 RLS、删除和配额并发测试通过。
- 两周试运行结束，50 次受控生成成功率达到 90%。
- 无未关闭的高严重度错误、隐私泄露或跨用户访问问题。
- `PROJECT.md`、`ARCHITECTURE.md`、`API_SPEC.md`、`GARDEN_RULES.md`、`BACKLOG.md` 与本表一致。
