# 安装

## 顺序

本包可以单独使用（当作一个「只做被交代这段活」的模式），但它的两条实际入口都在 Lead 侧：

- Lead 的委派行指名 `qiushi-team-member` → 需要 [dsh-qiushi-team-lead](../dsh-qiushi-team-lead)
- Lead 的 `qiushi-team-role` 行给队友换纪律 → 同样需要那个包

**建议先装本包，再装 Lead 包**：反过来时，Lead 的委派行会指向一个还不存在的预设，委派时才报错。

装在 **`desktop`** profile，和 `dsh-qiushi-team` 一样。

## 从桌面版界面安装

打开「插件管理」→ 从本地目录安装，路径填：

```
D:/docker_and_big_models/开源仓库-分析区/dsh-qiushi-team-member
```

装完重启，模式选择里出现 **「求是 Team Member 模式」**（order 9）即成功。

## 装之前确认

- profile 的 `node_modules` 里没有同名残留，否则会报 `already registered`。
- 本包不挂载 Team 运行时（`agent-team` / `tool-agent-team`）。作为子代理预设使用时这不影响什么；
  但如果你直接把它当作顶层模式打开、又希望它有 `spawn_teammate`，需要 profile 选了挂载 Team 的 bundle。

## 开发时

```sh
cd dsh-qiushi-team-member
npm run preset && npm run check && npm run unit
```

`node_modules` 需要能解析 `@deepseek-ai/cordis` 等包。本机做法是指向
`dsh-zcode/node_modules` 的目录联接（junction）：

```
mklink /J dsh-qiushi-team-member\node_modules dsh-zcode\node_modules
```

Git Bash 下 `ln -s` 会因为权限失败，要用 `cmd /c mklink /J`——或者用 Python 的
`subprocess.run(['cmd','/c','mklink','/J',link,target])`，路径里的中文不会被 shell 改写。
