# dsh-qiushi-team-member

求是 **Team Member** 模式：求是方法论之上，再加一段只讲「被派出去的人该做什么」的纪律。

它是 [dsh-qiushi-team-lead](../dsh-qiushi-team-lead) 的配套预设，也可以单独用作一个「我只做被交代的这段活」的模式。

不改动 Harness 源码。

## 谁会用这个预设

本包可以**单独**挂载使用（「只做被交代的这段活」的模式）。Lead 包目前不通过委派行指名它——那条路
已经关掉了，理由见下——所以 Lead 的队友拿到的成员纪律来自**文本遮蔽**，不是来自挂载本预设。

| 谁 | 怎么到这儿 | 预设真的换了吗 |
|---|---|---|
| 用户手动选择本预设 | 模式选择器 | **是**，整个组合就是本包 |
| Lead 派出的 **`spawn_teammate` 队友** | 名册不转发预设，队友继承 Lead；Lead 侧的 `qiushi-team-role` 行在队友 scope 上遮蔽同名段落 | **不是**，只是纪律文本被换掉 |

第二条是 Harness 的现状：`SpawnTeammateRequest` 没有预设字段，`spawnAdmitted` 调 `startActivation`
时只传 `prompt` 和 `parent`。所以队友的会话头里 `agentPreset` 仍写着 Lead 的那个。

## 为什么这个预设必须自带全套工具

被委派行指名时，子预设**替换**父组合而不是在它之上叠加——这是 `dsh-zcode/scripts/layers.mjs` 记下的
教训：早前有个版本因此悄悄丢掉了子代理的 `send_message` 返回通道，子代理干完活无法回报。

所以本包自己声明它需要的一切，`npm run check` 断言 Team 工具行（`send_message` 是返回通道）与
`ask_user` / `todo` / 文件与 shell 工具面都在。少了任何一项，两道门之一会先失败。

这条自足性现在还有第二个用处：本包被**手动选中**时是唯一生效的组合，没有外层可退。

## 与 Lead 包共享什么，不共享什么

| | Lead 包 | 本包 |
|---|---|---|
| 方法论 `qiushi:methodology`（-400） | 有 | 有（同一份旁本） |
| 角色段落名 | `qiushi:team-role` | `qiushi:team-role`（**故意同名**） |
| 角色段落 order | -395 | -395 |
| 角色正文 | [`lead-discipline.md`](../dsh-qiushi-team-lead/text/lead-discipline.md) | [`text/member-discipline.md`](text/member-discipline.md) |
| 预设 id / order | `qiushi-team-lead` / 8 | `qiushi-team-member` / 9 |

**同名 + 同 order 是遮蔽成立的前提。** `systemPrompt.section()` 的契约是「近处 scope 的同名段落遮蔽
外层同名段落」，名字或序一漂，两段纪律就会同时渲染，模型会同时被告知「去分派」和「别越界」。
两个包的 `npm run check` 都断言两侧一致。

## 成员纪律讲了什么

写在 [`text/member-discipline.md`](text/member-discipline.md)：简报即契约 · 写范围是边界不是起点 ·
简报与代码冲突时代码优先并立刻上报 · 先做完自己的范围 · 不替 Lead 分片也不悄悄缩范围 ·
报发现不报过程 · 三类陈述分开 · 发现即上报 · 与另一个成员直接对账 · 交活前重读产物。

## 自检

```sh
npm run preset   # 重新生成 cordis.patch.yml
npm run check    # 静态断言：身份、纪律行、自足性（Team 工具在）、两侧段落一致、正文规则、幂等
npm run unit     # 真机挂载：段落位置、遮蔽真实发生（先断言继承、再断言替换）、不泄漏
```

## 已知限制

1. 作为 `spawn_teammate` 队友使用时，本预设只是**文本**被换上，组合仍是 Lead 的。
2. order 9 排在 Lead（8）之后，模式选择器里会列在后面；这是刻意的，方便按「先 Lead 后 Member」找。
3. 它不挂载 Team 运行时（`agent-team` / `tool-agent-team`），那来自 profile 选的 bundle。
