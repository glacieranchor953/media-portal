# 项目文档索引

## 当前版本说明：KNIGHT-001（2026-12-05）

当前为2.5D主动近战与骑士技能试玩，项目位于`D:\yl`。操作、规则、配置、数据和测试以各文档首节KNIGHT-001为准，其余部分保留为历史。默认入口`outputs/ashen-vigil.html`由当前2D源文件构建。

本轮记录见[近战与骑士技能](change_records/2026-12-05_04.md)；验证为42项规则、核心冒烟、真实Edge键鼠/音频激活/技能/成长/重开与截图检查通过，主观手感待用户试玩。详情见[测试](TESTING.md)和[操作说明](../README.md)。

## 以下为历史索引说明

## 当前状态：已回退上一版（2026-12-05）

用户不接受本轮3D效果，已恢复3D改造前、包含稳定性修复的2.5D版。当前入口为 `outputs/ashen-vigil.html`，与 `outputs/ashen-vigil-2d.html` 字节一致。下方3D说明与验收记录均为已撤回试验的历史，不代表当前默认试玩；旧2D接口、配置与数据定义重新适用。3D源码仅保留备份，另由 `pnpm build:3d` 输出 `outputs/ashen-vigil-3d.html`，不会覆盖默认入口。具体见[回退记录](change_records/2026-12-05_03.md)。


文档基线日期：2026-12-05。实现依据为 `outputs/ashen-vigil.html`，验证依据为 `work/verify-game.cjs`。产品意图参考原始 Demo 需求，已实现状态通过源代码核对。目标设计与计划不表示已经落地。

| 文档 | 负责回答的问题 |
| --- | --- |
| [PRD](PRD.md) | 为什么做、做什么、哪些已实现、如何验收 |
| [ARCHITECTURE](ARCHITECTURE.md) | 当前如何实现、存在哪些耦合、未来如何分层 |
| [API](API.md) | 当前内部调用契约与约束 |
| [DATA_MODEL](DATA_MODEL.md) | 状态对象、生命周期与引用关系 |
| [CONFIGURATION](CONFIGURATION.md) | 当前数值、配置来源及环境边界 |
| [SETUP](SETUP.md) | 如何运行、检查、排查启动问题 |
| [TESTING](TESTING.md) | 已有覆盖、验证结果、待补检查 |
| [ROADMAP](ROADMAP.md) | 版本迭代规划、预留位置、进入与退出条件 |
| [CHANGE_RECORD_TEMPLATE](CHANGE_RECORD_TEMPLATE.md) | 每一次变更应记录哪些证据 |
| [CHANGELOG](../CHANGELOG.md) | 真实发生的变更摘要 |
| [FIX-001稳定性轮次](change_records/2026-12-05_01.md) | 修复根因、规则决策、前后验证与试玩阻断 |
| [CONTRIBUTING](../CONTRIBUTING.md) | 开发流程、提交与文档同步要求 |

维护约定：需求状态归 PRD；当前代码结构归架构；数值来源归配置；执行结果归测试；未完成事项归规划；实际交付归变更日志。引用原始定义，避免复制后产生矛盾。

已确认：火焰伤害按命中时数值保存，卸下不改变既有效果；后续朝真正3D推进。稳定性代码修复与21项回归已完成，真实浏览器试玩受安全检查阻断。

`TODO(product):` 负责人、正式版本命名、目标机器与帧率、具体3D方案、随机词条规格尚待确认。相关事项未确认前，不应作为已批准的实现承诺。
