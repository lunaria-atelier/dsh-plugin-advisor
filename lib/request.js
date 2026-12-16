import { BlockAssembler, HarnessError } from '@deepseek-ai/dsh-llm'
import { hasThoughtTags, prompts } from './payload.js'

const failures = new Map([
  ['NO_ADAPTER', '顾问提供方未注册。'],
  ['MODEL_UNSUPPORTED', '顾问模型不可用。'],
  ['INVALID_MODEL_REASONING', '顾问不支持当前推理强度。'],
  ['MISSING_CREDENTIAL', '顾问提供方缺少凭据。'],
  ['AUTH', '顾问认证失败。'],
  ['RATE_LIMIT', '顾问被限流。'],
  ['QUOTA', '顾问额度不足。'],
  ['CONTEXT_WINDOW_EXCEEDED', '请求超出顾问上下文窗口。'],
  ['TIMEOUT', '顾问响应超时。'],
])

function failure(message, code = 'ADVISOR_FAILED') {
  return new HarnessError(message + ' 本次没有可采纳的建议，请自行判断，不要自动重试。', code)
}

function usageOf(usage) {
  if (!usage) return {}
  const names = ['inputTokens', 'cacheReadTokens', 'cacheWriteTokens', 'outputTokens', 'reasoningTokens', 'totalTokens']
  return Object.fromEntries(names.filter(k => Number.isSafeInteger(usage[k]) && usage[k] >= 0).map(k => [k, usage[k]]))
}

// Keep the call separate from the main loop. There is no session replay, tool
// history, tool declaration, subagent, memory write or fallback provider here.
export async function ask(llm, route, mode, payload, parent, lifetime) {
  const deadline = new AbortController()
  const timer = setTimeout(() => deadline.abort(), route.timeoutMs)
  const signal = AbortSignal.any([parent, lifetime, deadline.signal])
  const blocks = new BlockAssembler()
  let finish
  try {
    signal.throwIfAborted()
    const stream = llm.stream({
      provider: route.provider, model: route.model, purpose: 'advisor',
      ...(route.reasoningEffort && { reasoningEffort: route.reasoningEffort }),
      system: prompts[mode], maxTokens: route.maxTokens, signal,
      messages: [{ role: 'user', content: [{ type: 'text', text: payload.text }] }],
    })
    for await (const chunk of stream) {
      signal.throwIfAborted()
      if (finish) throw failure('顾问流结束后仍有数据。')
      if (chunk.type === 'finish') finish = chunk.reason
      blocks.push(chunk)
    }
    signal.throwIfAborted()
  } catch (error) {
    // Do not copy adapter diagnostics, credentials, or partial output into chat.
    parent.throwIfAborted()
    if (deadline.signal.aborted) throw failure('顾问响应超时。', 'ADVISOR_TIMEOUT')
    if (lifetime.aborted) throw failure('顾问配置已更换或插件已停用。', 'ADVISOR_CANCELLED')
    throw failure(failures.get(error?.code) ?? '顾问请求失败。')
  } finally {
    clearTimeout(timer)
  }
  if (finish?.kind === 'max-tokens') {
    throw failure('顾问输出达到 maxTokens 上限，答复未完成。可调高 maxTokens 或降低推理强度。', 'ADVISOR_INCOMPLETE')
  }
  if (finish?.kind !== 'stop') throw failure(failures.get(finish?.failure?.code) ?? '顾问未正常结束。')
  let content
  try { content = blocks.blocks() }
  catch { throw failure('顾问响应结构不完整。') }
  if (content.some(b => b.type !== 'text' && b.type !== 'reasoning')) throw failure('顾问返回了非文本操作。')
  const texts = content.filter(b => b.type === 'text')
  if (texts.some(b => typeof b.text !== 'string')) throw failure('顾问正文格式无效。')
  const advice = texts.map(b => b.text).join('').trim()
  if (!advice) throw failure('顾问未返回有效正文。', 'ADVISOR_EMPTY_RESPONSE')
  if (hasThoughtTags(advice)) {
    throw failure('顾问正文含内部推理标签，已丢弃。请检查模型或网关的推理输出设置。', 'ADVISOR_THOUGHT_TAGS')
  }
  if (advice.length > route.maxAdviceChars) {
    throw failure('顾问正文超过回传上限 maxAdviceChars（' + route.maxAdviceChars + ' 个字符）。', 'ADVISOR_ADVICE_TOO_LONG')
  }
  return {
    advice, scope: payload.scope, historyMessages: payload.count, historyTruncated: payload.truncated,
    usage: usageOf(blocks.usage),
  }
}
