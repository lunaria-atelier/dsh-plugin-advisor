import { scopes } from './payload.js'

const ok = text => ({ kind: 'success', text })
const bad = text => ({ kind: 'error', text })
const help = [
  '/advisor models [关键词]　查找已配置的模型',
  '/advisor use <序号>　为当前 profile 选择并启用顾问',
  '/advisor scope custom|recent|full　只改变当前会话允许的历史范围',
  '/advisor off　关闭当前 profile 的顾问',
].join('　·　\n')

async function catalog(llm, filter, lists, session) {
  const routes = await Promise.allSettled(llm.listProviders().map(async ({ id, name }) => {
    const models = await llm.listModels(id)
    return models.filter(m => [name, id, m.id, m.name].some(v => v?.toLowerCase().includes(filter)))
      .map(m => ({ provider: id, model: m.id }))
  }))
  const lines = routes.flatMap(r => r.status === 'fulfilled' ? r.value : [])
  const choices = lines.slice(0, 30)
  lists.set(session, choices)
  const result = choices.map(({ provider, model }, i) => '【' + (i + 1) + '】' + provider + ' / ' + model)
  if (choices.length) result.unshift('用 /advisor use 序号 选择当前 profile 的顾问。仅本会话最新列表有效。')
  else result.push('没有匹配项，请检查 DSH 模型设置。')
  if (lines.length > 30) result.push('仅列出前 30 项，请加关键词筛选。')
  if (routes.some(r => r.status === 'rejected')) result.push('部分提供方目录暂时不可用。')
  return ok(result.join('\n'))
}

export function command(ctx, current, permissions) {
  const lists = new WeakMap()
  return {
    name: 'advisor',
    description: '查看顾问状态，选择模型或授权本会话历史范围',
    input: { hint: 'models [关键词] | use <序号> | scope <范围> | off' },
    recordInput: false,
    async handler({ rawInput, agent, signal }) {
      const [action, ...args] = rawInput.trim().split(/\s+/)
      const config = current()
      const session = agent.session
      const ready = config.enabled && config.provider && config.model
      if (!action || action === 'status') {
        const route = ready ? config.provider + ' / ' + config.model : '未启用'
        const scope = permissions.get(session) ?? 'custom'
        const mode = permissions.mode?.(agent) ?? 'full'
        const preset = permissions.preset?.(agent)
        const modeLine = '本会话模式　' + mode + (preset ? '（预设 ' + preset + '）' : '（未识别预设）')
        return ok(['当前 profile 顾问　' + route, modeLine,
          '本会话允许到 ' + scope + '，默认只发自填材料。',
          '每轮最多 ' + config.maxCallsPerTurn + ' 次，每次最多 ' + config.maxTokens + ' 输出 token。',
          config.allowCommands ? help : '命令只读，配置由运维端管理。'].join('\n'))
      }
      if (!config.allowCommands) return bad('当前配置仅允许查看状态。')
      try {
        if (action === 'models') return await catalog(ctx.llm, args.join(' ').toLowerCase(), lists, session)
        if (action === 'scope' && args.length === 1 && scopes.includes(args[0])) {
          if (!ready) return bad('请先选择顾问模型。')
          permissions.set(session, args[0])
          return ok('本会话允许到 ' + args[0] + '。调用默认仍为 custom，顾问更换或会话卸载后恢复 custom。')
        }
        let patch
        if (action === 'off' && !args.length) patch = { enabled: false }
        else if (action === 'use' && (args.length === 2 || args.length === 1)) {
          const selection = args.length === 2 ? { provider: args[0], model: args[1] }
            : /^[1-9]\d?$/.test(args[0]) && lists.get(session)?.[Number(args[0]) - 1]
          if (!selection) return bad('请先用 /advisor models 查看本会话的序号，或指定提供方 ID 和模型 ID。')
          const { provider, model } = selection
          if (!ctx.llm.listProviders().some(p => p.id === provider) ||
              !(await ctx.llm.listModels(provider)).some(m => m.id === model)) {
            return bad('未找到该模型。请用 /advisor models 刷新目录。')
          }
          patch = { provider, model, enabled: true }
          // A different adapter/model may support an entirely different set of effort IDs.
          if (config.reasoningEffort && (provider !== config.provider || model !== config.model)) {
            patch.reasoningEffort = ''
          }
        } else return bad(help)

        const settings = ctx.get('settings')
        const ns = ctx.fiber.entry?.options?.id
        if (!settings || !ns) return bad('当前环境没有可写的 profile，请在 Cordis 配置中指定顾问。')
        signal.throwIfAborted()
        await settings.update(ns, patch)
        return ok(patch.enabled
          ? '已启用当前 profile 的顾问 ' + patch.provider + ' / ' + patch.model + '。每次默认只发自填材料。'
          : '已为当前 profile 关闭顾问。')
      } catch {
        return bad('操作未完成。请用 /advisor 核实状态并检查模型目录、配置权限或覆盖层。')
      }
    },
  }
}
