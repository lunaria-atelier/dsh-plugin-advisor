# DSH Advisor · 模型顾问

主模型遇到陌生概念、拿不准的解释或需要复核的草稿时，可以带着具体问题请教另一个模型。顾问只返回建议，最终取舍和表达留给主模型。适用于日常对话、写作和编程。

版本变化请看 [CHANGELOG.md](./CHANGELOG.md)。

## 安装与升级

需要 Node.js 24.9 或更高版本，以及已配置模型的 DeepSeek Harness（DSH）。在运行 DSH 的账号下操作，沿用常驻服务的 `DSH_HOME` 和 profile。下文以 `web` 为例。先在 DSH 的模型设置中确认目标模型可用。插件沿用 DSH 的提供方和凭据，无需再填 API Key。

从 GitHub 安装当前版本可使用以下命令。

```bash
dsh plugin --profile web add github:lunaria-atelier/dsh-plugin-advisor
```

手头已有 0.3.0 的安装包时，也可以从本地安装。建议把文件保存在固定位置，因为 profile 会记录包路径。

```bash
mkdir -p "$HOME/dsh-plugins"
cp "$HOME/Downloads/dsh-plugin-advisor-0.3.0.tgz" "$HOME/dsh-plugins/"
dsh plugin --profile web add "$HOME/dsh-plugins/dsh-plugin-advisor-0.3.0.tgz"
```

**从 0.1.x 或 0.2.x 升级**时直接在原 profile 安装新版即可，保留原来的 `advisor` 配置。安装或升级后，用原来的方式重启 DSH 一次，刷新 Web 页面。可用 `dsh web --dump-config | grep -F 'dsh-plugin-advisor'` 确认插件已经载入。

## 在 Web 中设置

设置页面和导航标题跟随 DSH 切换中文或英文。聊天命令、工具提示和运行时报错保留中文。插件使用自己的设置页，关闭了 DSH 的自动表单生成，配置仍由 DSH 管理。

1. 打开侧栏底部的 **更多 → 设置 → 模型顾问**。也可从 **插件 → 模型顾问** 进入同一张表单。
2. 打开启用开关，选择提供方和顾问模型。推理强度可跟随提供方，或选择该模型支持的档位。切换模型会把推理强度恢复为默认值。若刚添加模型，点 **刷新列表**。
3. 选择默认咨询模式。轻量模式只开放按需咨询，全量模式同时开放咨询和草稿复核。可以在预设级模式绑定中为每个 Agent 预设选择轻量或全量。点 **保存更改** 后，新会话会按创建时的预设固定模式。首次安装尚未选择模型时，顾问工具保持隐藏。
4. 发送 `/advisor` 即可核对状态。设置页的「最近消息上限」只控制已授权会话能附加的条数。新会话默认不附带历史。

「恢复默认值」只重置调用与用量区域，保存后才生效。若另一个窗口或聊天命令已修改配置，页面会保留草稿并阻止覆盖。点击「重新载入」会丢弃草稿并读入最新配置。

![DSH Web 中的模型顾问设置，示例使用本机模拟模型](https://raw.githubusercontent.com/lunaria-atelier/dsh-plugin-advisor/main/screenshots/settings.png)

[查看英文设置页](https://github.com/lunaria-atelier/dsh-plugin-advisor/blob/main/screenshots/settings-en.png)

## 咨询模式与预设绑定

插件保留两级顾问流程。主模型先决定是否需要请教，顾问模型再对具体问题给出独立建议。轻量模式只保留 `advisor_consult`，适合私聊陪伴中确认梗、歧义和陌生概念。全量模式同时提供 `advisor_consult` 与 `advisor_review`，适合技术开发和方案复核。

默认模式保持全量，以兼容 0.2.x 的行为。设置里的预设绑定使用稳定的预设 ID。Web 页面可以直接从当前预设目录选择，也支持手工输入，每行一个绑定。

```text
shiori=light
coding=full
```

预设绑定只在新会话建立时读取。已经开始的会话继续使用自己的模式快照，修改设置不会中途改变工具集合。服务重启后，内存中的会话模式快照会丢失，恢复旧会话时会按最新的预设绑定重新计算。

## 用聊天命令设置

在已发过消息的会话里发送 `/advisor models`，也可在后面加关键词。看到目标模型的序号后发送 `/advisor use 1`，把 1 换成对应序号。序号只对该会话最新一次列表有效。也可以直接发送 `/advisor use 提供方ID 模型ID`。这些命令与 Web 页面共用同一份配置。

## 第一次试用

可以直接发这句话，确认主模型会使用工具。

> 请调用一次 advisor_consult，问顾问「日语里『草』出现在聊天中，通常是什么意思？」只传这个问题。你判断一下，再用自己的口吻告诉我。

然后试一次复核。

> 请用 advisor_review 检查这句草稿有没有说过头。「日语聊天里单发一个『草』，就一定是在嘲讽对方。」你决定怎么改。

在 DSH 的轨迹里看工具结果。使用模型网关时也可以对照顾问模型的请求。顾问只收到插件自己的短指令和一条 JSON 材料，不带主会话的工具列表。每次成功调用都会产生额外的模型用量，主模型还需读取结果继续回答。

### 可选的角色提示

工具描述已经说明用途。若角色总是硬猜，可以把下面这段加进角色静态提示中，保留你自己的称呼和语气。

> 遇到不懂的梗、双关或陌生概念，可以像私下问朋友一样，拿一个具体问题去请教顾问。只说必要背景，别带上我们的私事。听完自己判断，有歧义就自然地追问。涉及近况、价格和确切出处时查证一下。已有草稿且担心有盲点时再请顾问复核。普通闲聊不用问。

## 历史范围与隐私

默认仅允许 `custom`。放开历史后，工具仍需显式选择相应的 `context_scope` 才会附带历史。主模型看不到斜杠命令本身，需要使用历史时可在随后那条自然语言请求中说明。

| 发送的命令 | 该会话允许的最大范围 |
| --- | --- |
| `/advisor scope custom` | 只发问题及主模型写下的背景或草稿。立即撤回后续历史读取权限 |
| `/advisor scope recent` | 可以附加最近的对话（默认最多 6 条符合条件的消息），含本轮已提交的用户消息 |
| `/advisor scope full` | 可以附加压缩后仍在当前会话里的可用对话文本，仍受长度限制 |

- 历史授权仅保存在当前 DSH 活跃会话实例中。更换顾问、停用顾问、切换命令权限、卸载会话或重启服务后恢复 `custom`。不同聊天入口若映射到同一个 DSH Session，就共享这个 Session 的授权与预算。
- 只从 `session.deriveMessages()` 选取来源为 `user` 的用户文本与来源为 `model` 的普通回答。跳过系统、开发者、单独注入的记忆、工具结果、含工具调用的消息、附件和独立推理块。第三方 IM 用其他来源标记的消息也会被跳过。不会读取外部记忆库、原始日志、其他会话或磁盘文件。
- 超长历史从最新一条向前按整条保留，并标出截短。放不下任何可用消息时返回错误。自填材料过长直接拒绝，不悄悄截断草稿。
- `custom` 限制插件自动附加的内容。主模型仍能主动写入已知的信息。插件会拦截部分常见凭据格式和显式思考标签，无法保证识别所有隐私或混进普通正文的无标签推理。正常工具参数与结果仍可能被 DSH、其他插件、网关或提供方记录。只选择可信路由。
- 若 IM 桥允许其他人执行 DSH 用户命令，他们也可能改动该 profile 的顾问设置。多人共用时建议用独立 profile，或配置好路由后将 `allowCommands` 设为 `false`，只留状态查询。工具调用本身仍由该 profile 的工具权限管理。

### IM 桥与代码复核

- 在 IM 中使用 `recent` 或 `full` 前，先用一条无敏感内容的测试消息，核对该会话 `session.deriveMessages()` 中的 `role` 和 `source.kind`。两者都为 `user` 的用户文本才会被选入。桥接消息被标成其他来源时，建议继续用 `custom` 概述必要背景。授权不能改变来源过滤规则。
- 复核代码时请移除凭据字段及其赋值。即使是 `password: placeholder` 这样的示例，也可能触发检查。可以改成一句“密码由运行环境提供”，只提交需要复核的逻辑。若报错指向内部推理标签，移除标签和里面的内容。两种提示都会指出是 `question`、`context` 还是 `draft` 出错，且不会回显被拦截的材料。

## 接口与预算

| 工具 | 必填 | 可选 |
| --- | --- | --- |
| `advisor_consult` | `question` | `context`、`context_scope` |
| `advisor_review` | `question`、`draft` | `context_scope` |

一次调用经 `ctx.llm.stream` 请求一个配置好的顾问，使用 `purpose = advisor`。顾问没有工具、主动发信或写入记忆的权限。没有后台定期审查、自动重试或模型回退。两工具合用每个活跃 Session 每轮的额度，独立子会话单独计数。发送前占用一次，失败或超时也计数，参数校验未通过不计。额度保存在内存中，跨进程账单上限需另行设置。

只接受正常结束的文本，丢弃独立推理、截断输出、工具请求和带常见思考标签的响应。上游异常不会原样返回主模型。超时与取消经 AbortSignal 传给适配器，实际中止取决于适配器支持。原生工具返回可读建议，结构化结果还含范围、历史条数、截断标记和提供方报告的用量字段。

### 如何判断该调哪个上限

| 错误码 | 原因与处理 |
| --- | --- |
| `ADVISOR_INCOMPLETE` | 模型达到 `maxTokens`，答复被截断。部分模型把推理 token 计入输出上限，默认 2048。可降低推理强度，或按需把上限调到 4096。 |
| `ADVISOR_ADVICE_TOO_LONG` | 模型已生成完整正文，但超过 `maxAdviceChars`（默认 2400 个字符）。可要求更简短的建议或调高回传上限。 |
| `ADVISOR_EMPTY_RESPONSE` | 没有可用的正文。检查模型是否只返回推理内容。 |
| `ADVISOR_THOUGHT_TAGS` | 正文含推理标签，检查模型或网关如何分离推理与正文。 |

这四种情况都会丢弃本次建议并占用一次调用额度。输入校验失败保留 `ADVISOR_INVALID_INPUT`，不调用顾问。

## 可选的手工配置

需要通过配置文件管理时，可修改当前 profile 的 `cordis.patch.yml` 中已有的 `id: advisor` 项。若文件只有 `[]`，将其替换为下面的列表。已有其他条目时保留其他条目，不要重复写两个同名项。请先替换示例中的两个 ID。

```yaml
- id: advisor
  config:
    enabled: true
    provider: "your-dsh-provider-id"
    model: "your-model-id"
    reasoningEffort: ""
    defaultMode: "full"
    presetModes: "shiori=light\ncoding=full"
    maxCallsPerTurn: 2
    timeoutMs: 30000
    maxTokens: 2048
    maxInputChars: 12000
    maxAdviceChars: 2400
    recentMessages: 6
    allowCommands: true
```

Web 中超时以秒显示，文件中的 `timeoutMs` 采用毫秒。`reasoningEffort` 为空时采用提供方默认设置。输入材料和回传正文均按 JavaScript 字符串长度计数。输入上限包含 JSON 包装，不含固定指令。

## 停用和卸载

发 `/advisor off` 可以从当前 profile 移除两个可用工具，保留命令和配置。再次 `/advisor use` 可重新启用。彻底卸载用以下命令，随后按原方式重启服务。

```bash
dsh plugin --profile web remove dsh-plugin-advisor
```

DSH 可能保留用户 patch 中的 `advisor` 设置，重装后会再次生效。如要清空，仅移除这一个覆盖项。

## 开发与验证

宿主入口为 `index.js`，浏览器入口为 `client.js`。Web 页面使用 DSH 提供的 React、模型目录和配置表单，按配置版本提交修改，不需要编译或另起后端。生产环境不加载浏览器测试依赖。

在仓库根目录使用以下命令。只跑单元测试时可省略最后三行。

```bash
npm ci --ignore-scripts
npm test

npm pack --ignore-scripts
export ADVISOR_TEST_BUNDLE="$PWD/dsh-plugin-advisor-0.3.0.tgz"
ADVISOR_TEST_BROWSER=/path/to/chromium npm test
```

- 集成测试需要 `dsh` 在 `PATH` 内。仅指定 `ADVISOR_TEST_BUNDLE` 可测试无界面安装、命令、两种工具和预算。加上 Chromium 可执行文件路径后，还会启动 Web 并在浏览器中检查中英文切换、设置保存、实际工具请求、重启恢复和并发修改。
- 测试会创建临时 `DSH_HOME`，通过本机回环地址模拟流式模型，结束后清理。安装依赖可能访问包仓库。测试无需云模型密钥。
- 0.2.1 在 Linux x64、Node.js 24.24.0、DSH 0.2.2-rc.5 和 0.3.0-rc.2 上验证。真实模型是否主动调用工具、推理参数映射、延迟和计费取决于提供方。

[DSH 组合包安装文档](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/develop/basic/publish.zh.md) · [模型调用接口](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/llm/llm/README.zh.md) · [工具接口](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/cookbook/adding-a-tool.md)
