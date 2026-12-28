# FatePal 身体图通道分析器

[English usage guide](README.en.md)

给定人格和设计两列闸门号，找出哪些通道接通、哪些只亮了一端，以及动力中心经过哪些通道抵达喉咙。适合核对两份排盘结果、为身体图着色，也可作为离线工具的计算模块。

本项目沿用 [FatePal 人类图页面](https://fatepal.ai/tools/human-design)公开说明的结构判定方法，以独立编写的图遍历实现。只处理闸门号，不接收出生资料，不计算天体、黄经、人格或设计时刻。类型是这套传统解释体系中的结构标签，不能用来验证人的性格或预测事件。

## 用一个例子看懂动力路径

需要 Node.js 18 或更高版本。下载项目后在根目录执行，无需安装依赖。

```sh
node cli.js examples/bridge.json
```

[示例输入](examples/bridge.json)中，人格有 1、2、8、36，设计有 14、1。先看闸门 1，两侧都出现，统计时只占一个位置。闸门 2 和 14 分属两列，也能接通。两条完整通道在自我中心相遇，连接关系如下。

```text
骶骨 ── 2-14 ── 自我 ── 1-8 ── 喉咙
情绪的 36 号闸门只接通一端，缺少喉咙的 35
```

把 14 从输入中移除，完整通道就只剩 1-8。骶骨失去定义，动力不再能经自我中心走到喉咙，类型由显示生产者变为投射者。可以直接在终端复算。

```sh
echo '{"personality":[1,2,8,36],"design":[1]}' | node cli.js -
```

## 在项目里导入

核心模块 [index.js](index.js) 没有运行时依赖，也不读取文件或发起网络请求。以下代码可放在仓库根目录的 `.mjs` 文件里运行。

```js
import { analyzeGates } from './index.js'

const chart = analyzeGates({ personality: [1, 2, 8, 36], design: [14, 1] })
console.log(chart.completeChannels) // ['1-8', '2-14']
console.log(chart.motorPaths[0].centers) // ['sacral', 'g', 'throat']
console.log(chart.channels.filter(c => c.state === 'hanging').map(c => c.missing))
// [[35]]
```

输入的 `personality` 和 `design` 均为必填数组。每项必须是 1 至 64 的整数。若只检查一列，请把另一列设为 `[]`。单列结果不能代替双列结论。重复激活自动去重，不计权重。对于写作 38.1 的闸门与爻线，调用者应传入整数 38。小数、字符串和缺列会抛出 `TypeError`，越界抛出 `RangeError`。

### 如何取回全部证据

```sh
node cli.js --json examples/shanghai.json > report.json
node cli.js --json - < examples/bridge.json
```

每次处理一个 UTF-8 JSON 对象。无 `--json` 时输出中文摘要。成功返回 0，输入或文件错误返回 1，命令用法错误返回 2。错误信息写入标准错误。

| 字段 | 解释 |
| --- | --- |
| `gates` | 带有整数 `gate`、所属中心 `center` 和激活来源 `source` 的 64 项数组，按编号升序。来源为 `personality`、`design`、`both` 或 `none` |
| `channels` | 36 条通道，每条给出 `id`、两端 `gates`、同序的 `centers`、`state` 和未激活的 `missing` 闸门。状态为 `complete`、`hanging` 或 `inactive` |
| `centers` | 9 个中心，含标识 `id`、中文名 `label`、动力标志 `motor`、`activeGates`、`defined`、`fullyOpen` 和组号 `group` |
| `completeChannels` | 全部完整通道的编号。较小的闸门号在前，与路径方向无关 |
| `groups`、`definition` | 连通分组和中文定义。中心的组号从 1 起，对应 `groups[group - 1]`。未定义中心组号为 `null` |
| `motorPaths` | 每个可达喉咙的动力中心各给一条最短路径。含起点 `motor`、中心序列 `centers`、沿途通道 `channels` |
| `type`、`typeCode`、`reason` | 中文类型、程序标识和判定理由 |
| `summary` | 去重激活数、完整与悬挂及未激活通道数、已定义中心数 |

## 判定方法

同一闸门可参与多条通道，激活一个闸门不会自动接通所有相邻的闸门。比如仅激活 34 时，10-34、20-34 和 34-57 都悬挂。此处“悬挂”指该条通道只有一端激活。

仅完整通道加入无向图。至少接有一条完整通道的中心才标记为已定义。未定义中心也可能有闸门亮起，只有完全无激活的中心才标记为完全开放。遍历每个连通分量得到分组，零组对应无定义。每组至少含两个中心，因此最多四组。

从喉咙反向做一次广度优先遍历，检查骶骨、意志、情绪、根部能否走到喉咙。路径长度按经过的完整通道数量计算，遇到等长路径时保留按数字顺序遍历时先找到的那条。仅仅出现已定义的喉咙和动力中心还不够，还要检查它们是否相连。

| 条件 | 类型 | `typeCode` |
| --- | --- | --- |
| 无完整通道 | 反映者 | `reflector` |
| 骶骨已定义，有任一动力路径 | 显示生产者 | `manifesting-generator` |
| 骶骨已定义，无动力路径 | 生产者 | `generator` |
| 骶骨未定义，有动力路径 | 显示者 | `manifestor` |
| 骶骨未定义，有完整通道，无动力路径 | 投射者 | `projector` |

## 与公开试算案例对照

[上海样本](examples/shanghai.json)取自 [FatePal 人类图试算示例](https://fatepal.ai/tools/human-design)，对应上海 2000 年 1 月 1 日 20:00 的分钟中点，只保留两组闸门编号。可打开试算示例，对照下表中的两组结构。

| 分组 | 参与中心 | 完整通道 |
| --- | --- | --- |
| 1 | 喉咙、自我、骶骨、脾脏 | 13-33、10-34、27-50 |
| 2 | 情绪、根部 | 30-41 |

两列共 26 个激活值，去重后有 24 个闸门。完整通道 4 条、悬挂 20 条、未激活 12 条。骶骨经 10-34 和 13-33 到达喉咙，输出为显示生产者、二分人。这个对照验证从闸门到结构的步骤，不验证星历精度。

```sh
node --test
```

测试覆盖 64 个单闸门、36 个可独立接通的闸门对、双侧重复激活、多重路径、不同分组、五类判定、命令行输入和异常值。

代码采用 MIT 许可。

## 获取源码与维护

[下载 v1.0.0 源码](https://github.com/PRCrecluse/fatepal-bodygraph/archive/refs/tags/v1.0.0.zip) 并解压后，在根目录运行 `node --test`。源码使用 [MIT 许可](LICENSE)。欢迎按[贡献说明](CONTRIBUTING.md)提交可复现的合成样例。

## 把通道结果交给本地助手

使用 [FatePal MCP](https://github.com/PRCrecluse/fatepal-mcp) 的 `trace_channels`，传入示例中的两列闸门，再核对 1-8 与 2-14 两条通道。更多输入检查见[开发工具目录](https://github.com/PRCrecluse/fatepal-devkit)。
