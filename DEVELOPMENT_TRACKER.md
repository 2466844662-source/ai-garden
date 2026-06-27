# Garden AI 版本开发跟踪表

> 状态快照：2026-06-26  
> 用途：版本排期、功能状态、依赖和下一步开发安排  
> 状态：`DONE | IN_PROGRESS | BLOCKED | TODO | NOT_STARTED`

相关文档：[PROJECT.md](./PROJECT.md) · [PRODUCT_ROADMAP.md](./PRODUCT_ROADMAP.md) · [BACKLOG.md](./BACKLOG.md) · [V1_TASKS.md](./V1_TASKS.md)

## 1. 版本总览

| 版本 | 主题 | 当前状态 | 完成情况 | 开发门槛 | 推荐批次 |
| --- | --- | --- | --- | --- | --- |
| v1 | 可信设计闭环 | IN_PROGRESS | 65 项：DONE 6 / IN_PROGRESS 16 / BLOCKED 21 / TODO 22 | Supabase、供应商、Preview 和发布验证 | Batch 0-3 |
| v1.1 | 养护助手与加州趋势 | IN_PROGRESS | 后端基线：DONE 5 / IN_PROGRESS 5 / BLOCKED 3 / NOT_STARTED 0 | v1 公开稳定、项目数据可靠；生产验收仍需 Supabase、真实天气/趋势来源和前端 | Batch 4-5 |
| v1.2 | 购买与价格参考 | NOT_STARTED | 0/9 功能任务 | 植物 ID/规格稳定、商家 feed 合作 | Batch 6 |
| v1.3 | 家庭花园社区 | NOT_STARTED | 0/9 功能任务 | 真实项目内容、审核和运营能力 | Batch 7 |
| v2.0 | 3D Scan Beta | NOT_STARTED | 0/10 功能任务 | GPU POC 质量与成本通过 | Parallel POC / Batch 8 |
| v2.1 | AI 3D Design | NOT_STARTED | 0/8 功能任务 | 3D Scan、代理几何、植物资产库稳定 | Batch 9 |
| v2.2 | 园丁连接 | NOT_STARTED | 0/8 功能任务 | 身份验证、地址隐私和运营政策完成 | Batch 10 |
| 后期 | 家庭花园服务市场 | NOT_STARTED | 未拆解 | v2.2 需求验证、支付与纠纷能力 | 未排期 |

“完成情况”只统计满足验收并标为 `DONE` 的任务。`IN_PROGRESS` 和已编码但未在真实环境验收的 `BLOCKED` 不计为完成。

## 2. v1 当前开发状态

具体任务、验收和阻塞说明以 [V1_TASKS.md](./V1_TASKS.md) 为唯一事实来源。

| Epic | Priority | DONE | IN_PROGRESS | BLOCKED | TODO | 当前结论 | 下一步 |
| --- | --- | ---: | ---: | ---: | ---: | --- | --- |
| V1-FND 基础工程 | P0 | 1 | 3 | 1 | 0 | 错误契约完成，CI/监控测试未收口 | 补环境启动、integration/E2E、Sentry/PostHog |
| V1-AUTH 身份与草稿 | P0 | 0 | 3 | 1 | 2 | Magic Link 与本地草稿已编码 | 真实 Supabase 往返、缺图恢复、异常 E2E |
| V1-DATA 数据与权限 | P0 | 0 | 1 | 5 | 1 | migration/RPC/RLS 已编码但未集成验收 | 提供测试 Supabase，执行并发与双用户测试 |
| V1-ASSET 图片资产 | P0 | 0 | 1 | 4 | 2 | 服务端接口和清理已编码 | 完成客户端压缩及 Storage 恶意样本测试 |
| V1-GEN 图像生成 | P0 | 4 | 3 | 5 | 0 | 主备链和可信合成核心已完成 | 接通 `/api/v1` 前端、真实 provider smoke test |
| V1-PROJ 项目闭环 | P0 | 0 | 3 | 1 | 2 | 后端 API 已有，前端仍需完整迁移 | 云草稿、自动保存、恢复和 5 项目 UI |
| V1-PLANT 植物与气候 | P1 | 0 | 0 | 1 | 4 | PlantNet 代理已编码 | 真实验证、候选交互、内容与领域测试 |
| V1-OBS 监控与隐私 | P0 | 1 | 0 | 1 | 5 | 日志清洗完成 | Sentry、PostHog、同意管理、Privacy 页面 |
| V1-QA 测试与发布 | P0 | 0 | 2 | 2 | 6 | 本地门禁通过，集成发布未完成 | E2E、Preview、试运行和质量审计 |

### v1 阻塞项

| Blocker | 影响任务 | 解除条件 | 状态 |
| --- | --- | --- | --- |
| BLOCKED-SUPABASE | migration、RLS、配额、Storage、删除、Auth | 提供独立 Supabase 测试项目和 service role | BLOCKED |
| BLOCKED-PROVIDERS | OpenAI、DashScope、PlantNet | 配置正式服务端密钥和受控测试样本 | BLOCKED |
| BLOCKED-RELEASE | Preview、监控、试运行、审计 | 部署 Preview 并招募 20-50 名测试用户 | BLOCKED |

## 3. v1.1 养护助手与加州趋势任务

| ID | 功能任务 | Priority | Status | Dependencies | 完成标准 | 推荐批次 |
| --- | --- | --- | --- | --- | --- | --- |
| V11-DATA-001 | 建立 `user_gardens` 与 `garden_plants` | P0 | IN_PROGRESS | v1 项目数据稳定 | migration、RLS、转换接口和独立更新接口已实现；等待 Supabase 集成验收 | Batch 4 |
| V11-CARE-001 | 植物档案 UI 与生命周期状态 | P0 | IN_PROGRESS | V11-DATA-001 | 后端支持计划、已购买、已种植、建植、成熟、移除；UI 未实现 | Batch 4 |
| V11-CARE-002 | 养护任务规则引擎 | P0 | DONE | V11-DATA-001 | 根据植物、日期、阶段和健康状态生成可解释任务；单元测试通过 | Batch 4 |
| V11-CARE-003 | 任务完成、延期、跳过和关闭 | P0 | DONE | V11-CARE-002 | 后端操作和事件记录已实现，重复生成不重新打开既有任务 | Batch 4 |
| V11-WEATHER-001 | 天气风险与养护调整 | P1 | IN_PROGRESS | V11-CARE-002 | 显式天气输入可生成保守提示；真实天气源未接入 | Batch 4 |
| V11-NOTIFY-001 | 通知偏好、时区和退订 | P0 | IN_PROGRESS | V11-CARE-002 | 偏好、渠道、quiet hours、退订已持久化；通知投递未接入 | Batch 4 |
| V11-REPORT-001 | 每周花园报告 | P0 | DONE | V11-CARE-003, V11-NOTIFY-001 | 后端汇总任务、关注植物、天气提示和下周计划并持久化 | Batch 5 |
| V11-REPORT-002 | 季节养护报告 | P1 | IN_PROGRESS | V11-WEATHER-001 | 季节性保守提示已有；完整春夏秋冬报告未实现 | Batch 5 |
| V11-TREND-001 | 趋势信号与来源模型 | P0 | BLOCKED | v1 植物 ID 稳定 | 表模型、RLS 和 seed 来源占位已实现；等待授权数据源/人工审核流程 | Batch 5 |
| V11-TREND-002 | `Garden Match`/`Local Trend` 排名 | P0 | DONE | V11-TREND-001 | 双分数、排序和硬过滤已实现并测试 | Batch 5 |
| V11-TREND-003 | 加州风格与爆款推荐 UI | P1 | IN_PROGRESS | V11-TREND-002 | 后端返回风格、植物、原因、区域和更新时间；UI 未实现 | Batch 5 |
| V11-OPS-001 | 趋势人工策展后台 | P1 | BLOCKED | V11-TREND-001 | 数据模型支持策展信号；后台和运营权限未实现 | Batch 5 |
| V11-QA-001 | 养护、通知和趋势测试 | P0 | BLOCKED | V11-REPORT-002, V11-TREND-003 | 本地领域测试通过；时区、退订、RLS 和 E2E 依赖真实环境与前端 | Batch 5 |

## 4. v1.2 购买与价格参考任务

| ID | 功能任务 | Priority | Status | Dependencies | 完成标准 | 推荐批次 |
| --- | --- | --- | --- | --- | --- | --- |
| V12-MERCHANT-001 | 商家、商品和报价数据模型 | P0 | NOT_STARTED | v1.1 植物 ID/规格稳定 | 商品可映射植物、规格、区域、价格和库存时间 | Batch 6 |
| V12-MERCHANT-002 | 授权 API/feed 导入 | P0 | NOT_STARTED | V12-MERCHANT-001 | 可增量更新、审计来源并隔离错误 feed | Batch 6 |
| V12-MATCH-001 | 植物与商家 SKU 匹配 | P0 | NOT_STARTED | V12-MERCHANT-002 | 学名、品种和规格匹配可解释并支持人工修正 | Batch 6 |
| V12-PRICE-001 | 区域价格区间与新鲜度 | P0 | NOT_STARTED | V12-MATCH-001 | 价格显示规格、区域、来源和更新时间 | Batch 6 |
| V12-SHOP-001 | 项目购物清单 | P0 | NOT_STARTED | V12-PRICE-001 | 生成数量、规格、预算和缺货项 | Batch 6 |
| V12-SHOP-002 | 替代植物与替代商品 | P1 | NOT_STARTED | V12-SHOP-001 | 替代品保持园艺适配并说明差异 | Batch 6 |
| V12-LINK-001 | 购买链接与点击归因 | P1 | NOT_STARTED | V12-SHOP-001 | 链接可追踪且不泄露敏感项目数据 | Batch 6 |
| V12-COMPLY-001 | Affiliate/Sponsored 分离 | P0 | NOT_STARTED | V12-LINK-001 | 商业标识清晰，佣金不改变 Garden Match | Batch 6 |
| V12-QA-001 | 价格、库存和商业合规测试 | P0 | NOT_STARTED | V12-COMPLY-001 | 过期价格、缺货、错误 SKU 和赞助展示测试通过 | Batch 6 |

## 5. v1.3 家庭花园社区任务

| ID | 功能任务 | Priority | Status | Dependencies | 完成标准 | 推荐批次 |
| --- | --- | --- | --- | --- | --- | --- |
| V13-PRIVACY-001 | 项目公开/私有与发布检查 | P0 | NOT_STARTED | v1 项目隐私稳定 | 默认私有，发布前移除 EXIF 并模糊精确位置 | Batch 7 |
| V13-POST-001 | 项目分享、帖子和养护日志 | P0 | NOT_STARTED | V13-PRIVACY-001 | 内容关联项目、植物或区域并支持撤回 | Batch 7 |
| V13-COMMENT-001 | 评论、回答、收藏和关注 | P1 | NOT_STARTED | V13-POST-001 | 互动权限、删除和通知行为明确 | Batch 7 |
| V13-LOCAL-001 | 加州区域社区 | P1 | NOT_STARTED | V13-POST-001 | 只暴露区域级位置，不显示家庭精确地址 | Batch 7 |
| V13-REMIX-001 | 基于公开方案创建自己的版本 | P1 | NOT_STARTED | V13-POST-001 | 复制植物和风格，不复制私人图片与位置 | Batch 7 |
| V13-SAFETY-001 | 举报、屏蔽和反垃圾 | P0 | NOT_STARTED | V13-POST-001 | 用户可举报/屏蔽，垃圾内容受限 | Batch 7 |
| V13-MOD-001 | 内容审核后台 | P0 | NOT_STARTED | V13-SAFETY-001 | 审核队列、处罚、申诉和操作记录可用 | Batch 7 |
| V13-RANK-001 | 社区排序与质量信号 | P1 | NOT_STARTED | V13-MOD-001 | 不以争议或垃圾互动单独驱动热榜 | Batch 7 |
| V13-QA-001 | 社区权限与审核 E2E | P0 | NOT_STARTED | V13-RANK-001 | 隐私、删除、举报、屏蔽和越权测试通过 | Batch 7 |

## 6. v2.0 3D Scan Beta 任务

| ID | 功能任务 | Priority | Status | Dependencies | 完成标准 | 推荐批次 |
| --- | --- | --- | --- | --- | --- | --- |
| V20-POC-001 | 10 个真实花园视频 POC | P0 | NOT_STARTED | v1 发布不阻塞 | 重建质量、时长、GPU 成本和失败类型形成报告 | Parallel POC |
| V20-CAPTURE-001 | 视频拍摄引导 | P0 | NOT_STARTED | V20-POC-001 | 提示移动速度、重叠、风、人物和缺失区域 | Batch 8 |
| V20-UPLOAD-001 | 视频分片上传与恢复 | P0 | NOT_STARTED | V20-CAPTURE-001 | 大文件可暂停、恢复、取消和删除 | Batch 8 |
| V20-JOB-001 | GPU 队列和扫描任务状态 | P0 | NOT_STARTED | V20-POC-001 | 支持排队、运行、失败、重试、取消、过期 | Batch 8 |
| V20-POSE-001 | 抽帧、质量过滤和相机位姿 | P0 | NOT_STARTED | V20-JOB-001 | 模糊/重复帧过滤并产出可训练位姿 | Batch 8 |
| V20-GS-001 | Gaussian Splatting 训练与导出 | P0 | NOT_STARTED | V20-POSE-001 | 输出可压缩、可删除并保留生成元数据 | Batch 8 |
| V20-GEO-001 | 地面与代理几何 | P1 | NOT_STARTED | V20-GS-001 | 支持尺度、遮挡和后续植物放置 | Batch 8 |
| V20-VIEW-001 | Web 3D Viewer | P0 | NOT_STARTED | V20-GS-001 | 桌面和目标手机可旋转、缩放、保存视角 | Batch 8 |
| V20-PRIVACY-001 | 视频和派生资产生命周期 | P0 | NOT_STARTED | V20-UPLOAD-001, V20-GS-001 | 删除扫描时原视频、帧、splat、mesh 全部清理 | Batch 8 |
| V20-QA-001 | Beta 质量和设备矩阵 | P0 | NOT_STARTED | V20-VIEW-001, V20-PRIVACY-001 | 覆盖风、反光、遮挡、弱网和低端设备 | Batch 8 |

## 7. v2.1 AI 3D Design 任务

| ID | 功能任务 | Priority | Status | Dependencies | 完成标准 | 推荐批次 |
| --- | --- | --- | --- | --- | --- | --- |
| V21-ASSET-001 | 审核植物 GLB 资产库 | P0 | NOT_STARTED | v2.0 Viewer | 每个资产关联植物 ID、尺度、LOD 和授权 | Batch 9 |
| V21-SEG-001 | 场地语义分割与禁区 | P0 | NOT_STARTED | V20-GEO-001 | 地面、道路、建筑、围栏和现有植物可区分 | Batch 9 |
| V21-LAYOUT-001 | AI 3D 点位与布局 | P0 | NOT_STARTED | V21-ASSET-001, V21-SEG-001 | 输出植物 ID、坐标、数量、朝向和成熟尺寸 | Batch 9 |
| V21-EDIT-001 | 拖动、替换、删除和撤销 | P0 | NOT_STARTED | V21-LAYOUT-001 | 所有编辑可版本化且不破坏原始扫描 | Batch 9 |
| V21-RENDER-001 | 遮挡、光照和多视角渲染 | P1 | NOT_STARTED | V21-EDIT-001 | 植物在关键视角中位置一致且遮挡合理 | Batch 9 |
| V21-VERSION-001 | 3D 场景版本和对比 | P1 | NOT_STARTED | V21-EDIT-001 | 可保存、复制、回退和比较方案 | Batch 9 |
| V21-EXPORT-001 | 任意机位效果图输出 | P1 | NOT_STARTED | V21-RENDER-001 | 导出图包含可信度和尺度说明 | Batch 9 |
| V21-QA-001 | 3D 一致性与性能测试 | P0 | NOT_STARTED | V21-EXPORT-001 | 多视角、LOD、内存和移动端帧率通过门禁 | Batch 9 |

## 8. v2.2 园丁连接任务

| ID | 功能任务 | Priority | Status | Dependencies | 完成标准 | 推荐批次 |
| --- | --- | --- | --- | --- | --- | --- |
| V22-PRO-001 | 园丁资料和服务区域 | P0 | NOT_STARTED | v1.3 身份与审核能力 | 展示技能、区域、项目类型和状态 | Batch 10 |
| V22-VERIFY-001 | 身份、执照和保险验证 | P0 | NOT_STARTED | V22-PRO-001 | 验证状态、有效期和免责声明清楚 | Batch 10 |
| V22-SHARE-001 | 家庭项目只读分享 | P0 | NOT_STARTED | V22-VERIFY-001 | 只分享必要照片、清单和范围，可随时撤销 | Batch 10 |
| V22-REQUEST-001 | 请求报价 | P0 | NOT_STARTED | V22-SHARE-001 | 用户选择园丁、范围和时间，不提前暴露完整地址 | Batch 10 |
| V22-QUOTE-001 | 园丁提交报价区间 | P0 | NOT_STARTED | V22-REQUEST-001 | 报价含范围、假设、时间和有效期 | Batch 10 |
| V22-REVIEW-001 | 完工后评价与举报 | P1 | NOT_STARTED | V22-QUOTE-001 | 只有有效服务关系可评价，支持申诉 | Batch 10 |
| V22-SAFETY-001 | 防骚扰、位置和联系保护 | P0 | NOT_STARTED | V22-REQUEST-001 | 地址和联系方式按最小必要原则披露 | Batch 10 |
| V22-QA-001 | 园丁连接权限与运营验收 | P0 | NOT_STARTED | V22-REVIEW-001, V22-SAFETY-001 | 越权、撤回、虚假报价和举报流程测试通过 | Batch 10 |

## 9. 推荐开发安排

| 批次 | 可开始条件 | 主要工作 | 可并行工作 | 完成门槛 |
| --- | --- | --- | --- | --- |
| Batch 0 | 立即 | 获取 Supabase 测试环境、provider keys、Preview 资源 | 客户端图片压缩、Privacy 文案 | 三个 blocker 有明确负责人/环境 |
| Batch 1 | Batch 0 部分完成 | 前端切换 `/api/v1`、云草稿、项目保存恢复 | Sentry/PostHog、植物候选 UI | 核心流程不再调用旧接口 |
| Batch 2 | Supabase 可用 | RLS、并发配额、Storage、删除、Auth E2E | 桌面/移动 Playwright | P0 集成测试通过 |
| Batch 3 | Preview 稳定 | 20-50 人试运行、50 次生成和隐私审计 | 修复试运行问题 | v1 发布门禁通过 |
| Batch 4 | v1 发布稳定 | 花园植物档案、任务引擎、通知偏好 | 3D POC | 任务生成与退订可靠 |
| Batch 5 | Batch 4 | 周报、季节报告、趋势排名和策展 | 苗圃数据合作验证 | v1.1 指标和安全过滤通过 |
| Batch 6 | 植物规格和 feed 可用 | 商家、价格、购物清单和购买链接 | - | 商业标识与价格新鲜度通过 |
| Batch 7 | 有内容和审核资源 | 项目社区、互动、举报和审核 | - | 隐私与审核 E2E 通过 |
| Batch 8 | 3D POC 通过 | 视频上传、GPU pipeline、Viewer | v1.2/v1.3 可继续独立运行 | 3D Beta 设备和成本门禁通过 |
| Batch 9 | 3D Scan 稳定 | 资产库、AI 布局和 3D 编辑 | - | 多视角一致性和性能通过 |
| Batch 10 | 社区审核成熟 | 园丁资料、验证、项目分享和报价 | - | 地址隐私、验证和运营政策通过 |

## 10. 立即可执行队列

按顺序处理：

1. 提供独立 Supabase 测试项目、service role、OpenAI 和 PlantNet 密钥。
2. 完成客户端 10 MB/4096px 检查、EXIF 清理和 2048px 压缩。
3. 将 Preview 和 Summary 完全迁移到 `/api/v1` 项目/生成接口。
4. 完成 Magic Link 草稿恢复和项目自动创建。
5. 接入 Sentry、PostHog、Privacy Policy 和分析同意。
6. 执行双用户 RLS、配额并发、DST、删除残留和 provider smoke test。
7. 完成桌面/移动 E2E，再进入 Preview 试运行。

## 11. 更新规则

- v1 工程状态只在 `V1_TASKS.md` 修改；本表同步 Epic 数量和发布状态。
- v1.1 以后开始开发时，把对应任务从 `NOT_STARTED` 改为 `TODO`，进入实施后改为 `IN_PROGRESS`。
- 任务必须满足“完成标准”和对应测试才能标记 `DONE`。
- 版本范围变化先更新 `PRODUCT_ROADMAP.md`，再同步本表和 `BACKLOG.md`。
- 每次状态更新必须修改顶部快照日期。
