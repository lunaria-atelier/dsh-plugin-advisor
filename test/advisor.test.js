import { test } from 'node:test'
import assert from 'node:assert/strict'
import { apply, Config } from '../index.js'

const block = text => ({ type: 'text', text })
const msg = (role, text, kind = role === 'assistant' ? 'model' : role) =>
  ({ role, source: { kind }, content: [block(text)] })
const reply = text => [
  { type: 'reasoning-delta', index: 0, text: 'HIDDEN' },
  { type: 'block-start', index: 1, blockType: 'text' },
  { type: 'text-delta', index: 1, text },
  { type: 'block-end', index: 1, block: block(text) },
  { type: 'usage', usage: { inputTokens: 10, cacheReadTokens: 8, outputTokens: 5, raw: 'private' } },
  { type: 'finish', reason: { kind: 'stop' } },
]
const session = (messages = [], preset) => ({
  turn: 0,
  deriveMessages: () => messages,
  ...(preset ? { header: { agentPreset: preset } } : {}),
})
const route = { provider: 'gateway', model: 'model/one' }
const query = { question: '这个词有几个意思？' }
const review = { question: '有事实错误吗？', draft: '草稿内容' }
const check = code => error => error.code === 'ADVISOR_' + code
const body = request => JSON.parse(request.messages[0].content[0].text)

function install(overrides = {}, stream = () => reply('独立建议'), withSettings = true) {
  const requests = [], tools = new Map(), events = {}, writes = []
  const disposers = [], policies = new Map()
  let form = { ...route, ...overrides }, slash
  const config = Config(form)
  const update = patch => {
    form = { ...form, ...patch }
    Object.assign(config, Config(form))
    events['loader/volatile-update']()
  }
  const ctx = {
    fiber: { entry: { options: { id: 'advisor' } } },
    llm: {
      listProviders: () => [{ id: 'gateway', name: '本机网关' }],
      listModels: async () => ['model/one', 'two'].map(id => ({ id, name: id })),
      stream: request => { requests.push(request); return stream(request) },
    },
    tools: { register(tool) { assert(!tools.has(tool.name)); tools.set(tool.name, tool); return () => tools.delete(tool.name) } },
    commands: { register(cmd) { slash = cmd.handler } },
    agents: { turnBoundaryOf: s => ({ openTurnStartSeq: s.turn }) },
    settings: withSettings ? {
      configure(policy, owner) {
        assert.equal(owner, ctx.fiber)
        assert.ok(!policies.has(owner))
        policies.set(owner, policy)
        return () => policies.delete(owner)
      },
      async update(ns, patch) { writes.push({ ns, patch }); update(patch) },
    } : undefined,
    inject: (names, fn) => { if (names.every(name => ctx[name])) fn(ctx) },
    get: name => ctx[name],
    on: (name, fn) => { events[name] = fn },
    effect: fn => { disposers.push(fn()) },
  }
  apply(ctx, config)
  const use = s => {
    const signal = new AbortController().signal
    const exec = { agent: { session: s }, signal }
    return {
      run: (args = query, opt = exec) => tools.get('advisor_consult').execute(args, opt),
      review: (args = review) => tools.get('advisor_review').execute(args, exec),
      cmd: rawInput => slash({ ...exec, rawInput }),
    }
  }
  const teardown = () => { while (disposers.length) disposers.pop()() }
  return { ...use(session()), requests, tools, writes, use, update, teardown, policies }
}

test('only the custom editor is offered and its policy is released on unload', () => {
  const h = install()
  assert.deepEqual([...h.policies.values()], [{ auto: false }])
  h.update({ enabled: false })
  assert.equal(h.policies.size, 1)
  h.teardown()
  assert.equal(h.policies.size, 0)
})

test('the settings service is optional for preconfigured tools', async () => {
  const h = install({}, undefined, false)
  assert.equal(h.policies.size, 0)
  assert.equal((await h.cmd('off')).kind, 'error')
  assert.equal((await h.run()).advice, '独立建议')
  h.teardown()
})

test('empty configuration is dormant, choosing a catalog item enables both tools, off unregisters them', async () => {
  const h = install({ provider: '', model: '' })
  assert.equal(h.tools.size, 0)
  assert.equal((await h.cmd('use gateway absent')).kind, 'error')
  assert.match((await h.cmd('models one')).text, /【1】gateway \/ model\/one/)
  assert.equal((await h.use(session()).cmd('use 1')).kind, 'error')
  assert.equal((await h.cmd('use 1')).kind, 'success')
  assert.deepEqual(h.writes, [{ ns: 'advisor', patch: { ...route, enabled: true } }])
  assert.deepEqual([...h.tools.keys()], ['advisor_consult', 'advisor_review'])
  await h.cmd('off')
  assert.equal(h.tools.size, 0)
  assert.equal(h.requests.length, 0)
})

test('command selection preserves the same model effort and resets it across routes', async () => {
  const h = install({ reasoningEffort: 'high' })
  await h.cmd('use gateway model/one')
  assert.ok(!Object.hasOwn(h.writes[0].patch, 'reasoningEffort'))
  await h.cmd('use gateway two')
  assert.equal(h.writes[1].patch.reasoningEffort, '')
})

test('custom requests never derive history or copy agent, session, tools or replay metadata', async () => {
  const h = install({ reasoningEffort: 'low' })
  const c = h.use({ turn: 2, deriveMessages: () => assert.fail('unexpected read') })
  const args = { ...query, context: '群聊里的梗' }
  const value = await c.run(args)
  const [req] = h.requests
  assert.deepEqual(body(req), args)
  assert.equal(req.purpose, 'advisor')
  assert.equal(req.reasoningEffort, 'low')
  assert.equal(req.messages.length, 1)
  for (const key of ['tools', 'toolHistory', 'sessionId', 'agent']) assert.ok(!(key in req))
  assert.equal(value.advice, '独立建议')
  assert.deepEqual(value.usage, { inputTokens: 10, cacheReadTokens: 8, outputTokens: 5 })
  const output = h.tools.get('advisor_consult').output
  assert.doesNotMatch(JSON.stringify([value, output.render(args, value)]), /HIDDEN|private/)
  assert.ok(!('advice' in output.presentationMeta(args, value)))
  await c.review()
  assert.deepEqual(body(h.requests[1]), review)
  assert.notEqual(req.system, h.requests[1].system)
})

test('light mode keeps on-demand consultation and hides the second review level', async () => {
  const h = install({ defaultMode: 'light' })
  const c = h.use(session())
  assert.match((await c.cmd('status')).text, /本会话模式　light/)
  assert.equal((await c.run()).advice, '独立建议')
  await assert.rejects(c.review(), check('MODE'))
  assert.equal(h.requests.length, 1)
})

test('preset bindings are resolved for new sessions and existing sessions keep their snapshot', async () => {
  const h = install({ defaultMode: 'light', presetModes: 'companion=light\ncoding=full' })
  const companion = h.use(session([], 'companion'))
  const coding = h.use(session([], 'coding'))
  await assert.rejects(companion.review(), check('MODE'))
  assert.equal((await coding.review()).advice, '独立建议')

  h.update({ presetModes: 'companion=full\ncoding=light' })
  await assert.rejects(companion.review(), check('MODE'))
  const newCompanion = h.use(session([], 'companion'))
  assert.equal((await newCompanion.review()).advice, '独立建议')
})

test('invalid input, credentials and route overrides do not leave the host or spend quota', async () => {
  const h = install({ maxCallsPerTurn: 1 })
  for (const args of [null, [], {}, {question:' '}, {question:42}, {...query,model:'evil'}, {...query,context_scope:null},
    {...query,context_scope:'everything'}, {question:'x'.repeat(12001)}, {question:'Bearer abcdefghijklmn'},
    {question:'api_key = abcdefghijklmn'}, {question:'<think>oops</think>'}]) {
    await assert.rejects(h.run(args), check('INVALID_INPUT'))
  }
  await assert.rejects(h.review(query), check('INVALID_INPUT'))
  assert.equal(h.requests.length, 0)
  await h.run()
})

test('input diagnostics identify the field and cause without echoing private text', async () => {
  const h = install({ maxCallsPerTurn: 1 })
  await assert.rejects(h.review({ ...review, draft: 'password: placeholder' }), e =>
    check('INVALID_INPUT')(e) && /draft.*疑似凭据/.test(e.message) && !/placeholder|推理标签/.test(e.message))
  await assert.rejects(h.run({ ...query, context: '<think>private</think>' }), e =>
    check('INVALID_INPUT')(e) && /context.*推理标签/.test(e.message) && !/private|凭据/.test(e.message))
  assert.equal(h.requests.length, 0)
  await h.review()
})

test('explicit history authorization is isolated by live session, reset on model changes, and never changes the default', async () => {
  const h = install({ maxCallsPerTurn: 4 })
  const a = h.use(session([msg('user','Hello')]))
  const b = h.use(session([msg('user','Other')]))
  const req = { ...query, context_scope: 'recent' }
  await assert.rejects(a.run(req), check('SCOPE'))
  await a.cmd('scope recent')
  await assert.rejects(b.run(req), check('SCOPE'))
  await assert.rejects(a.run({ ...query, context_scope: 'full' }), check('SCOPE'))
  assert.equal((await a.run()).historyMessages, 0)
  assert.equal((await a.run(req)).historyMessages, 1)
  await a.cmd('use gateway two')
  await assert.rejects(a.run(req), check('SCOPE'))
  await a.cmd('scope full')
  await a.cmd('scope custom')
  await assert.rejects(a.run(req), check('SCOPE'))
})

test('recent and full filter tool results, tool-call turns, context injection, attachments, secrets and reasoning', async () => {
  const h = install({ recentMessages: 1 })
  const safe = msg('assistant','answer')
  safe.content.unshift({ type:'reasoning', text:'hidden' }, { type:'image', data:'pixels' })
  const c = h.use(session([msg('user','question'), msg('system','sys'), msg('developer','rules'), msg('tool','results'),
    msg('user','memory','recall'), msg('user','summary','compaction'), msg('user','no source',null),
    msg('user','password: 12345678'), msg('assistant','<thought>oops</thought>'),
    { ...msg('assistant','operation'), content:[block('operation'),{type:'tool-call'}] }, safe]))
  await c.cmd('scope full')
  await c.run({ ...query, context_scope:'recent' })
  await c.run({ ...query, context_scope:'full' })
  const expected = [{ role:'user', text:'question' }, { role:'assistant', text:'answer' }]
  assert.deepEqual(body(h.requests[0]).history, expected.slice(-1))
  assert.deepEqual(body(h.requests[1]).history, expected)
})

test('history is bounded after JSON encoding, preserves whole messages and reports omitted context', async () => {
  const h = install({ maxInputChars:256 })
  const c = h.use(session([msg('user','x'.repeat(450)), msg('assistant','"\n'.repeat(24))]))
  await c.cmd('scope full')
  const value = await c.run({ ...query, context_scope:'full' })
  assert.equal(value.historyTruncated, true)
  assert.equal(value.historyMessages, 1)
  assert.ok(h.requests[0].messages[0].content[0].text.length <= 256)
  assert.equal(body(h.requests[0]).historyTruncated,true)
  const d = h.use(session([msg('user','x'.repeat(450))]))
  await d.cmd('scope recent')
  await assert.rejects(d.run({ ...query, context_scope:'recent' }), check('NO_HISTORY'))
})

test('one synchronous turn budget covers both tools, parallel calls and repeated settings changes', async () => {
  const h = install()
  const s = session(), c = h.use(s)
  await Promise.all([c.run(), c.review(), assert.rejects(c.run(), check('BUDGET'))])
  h.update({ model:'two' })
  await assert.rejects(c.review(), check('BUDGET'))
  await h.run()
  s.turn = 30
  await c.review()
  s.turn = null
  await assert.rejects(c.run(), check('NO_TURN'))
  assert.equal(h.requests.length, 4)
})

test('disabled command writes prevent other callers from changing a shared profile', async () => {
  const h = install({ allowCommands:false })
  for (const line of ['models','scope full','off','use gateway two']) assert.equal((await h.cmd(line)).kind, 'error')
  assert.equal((await h.cmd('status')).kind, 'success')
  assert.equal(h.writes.length, 0)
})

test('empty, tagged, overlong and token-limited responses give distinct, private diagnostics', async () => {
  const incomplete = [...reply('private').slice(0, -1), { type: 'finish', reason: { kind: 'max-tokens' } }]
  for (const [stream, code, hint] of [
    [reply('  '), 'EMPTY_RESPONSE', /正文/],
    [[reply('')[0], reply('').at(-1)], 'EMPTY_RESPONSE', /正文/],
    [reply('<think>private</think>'), 'THOUGHT_TAGS', /推理标签/],
    [reply('private'.repeat(20)), 'ADVICE_TOO_LONG', /maxAdviceChars.*128/],
    [incomplete, 'INCOMPLETE', /调高 maxTokens.*降低推理强度/],
  ]) {
    const h = install({ maxCallsPerTurn: 1, maxAdviceChars: 128 }, () => stream)
    await assert.rejects(h.run(), e => check(code)(e) && hint.test(e.message) && !/private|HIDDEN/.test(e.message))
    await assert.rejects(h.review(), check('BUDGET'))
    assert.equal(h.requests.length, 1)
  }
  const exact = install({ maxAdviceChars: 128 }, () => reply('x'.repeat(128)))
  assert.equal((await exact.run()).advice.length, 128)
})

test('malformed, truncated, tool-requesting or reasoning-only streams never yield advice', async () => {
  const end = kind => ({ type:'finish', reason:{ kind } })
  for (const stream of [reply('draft').slice(0,-1), [end('stop')], [reply('')[0],end('stop')],
    reply('<analysis>leak</analysis>'), reply('x'.repeat(2401)), [...reply('text'), end('stop')],
    [{type:'block-start',index:1,blockType:'image'},end('stop')],
    [...reply('draft').slice(0,-1),end('max-tokens')], [end('tool-calls')],
    [{type:'block-end',index:0,block:{ type:'tool-call',name:'x' }},end('stop')]]) {
    const h = install({}, () => stream)
    await assert.rejects(h.run(), e => e.code.startsWith('ADVISOR_'))
  }
})

test('adapter errors stay private, consume budget and never trigger a fallback', async () => {
  for (const source of [() => { throw new Error('private key details') },
    () => [{type:'finish',reason:{kind:'error',failure:{code:'AUTH',message:'private credentials'}}}]]) {
    const h = install({ maxCallsPerTurn:1 }, source)
    await assert.rejects(h.run(), e => e.code === 'ADVISOR_FAILED' && !e.message.includes('private'))
    await assert.rejects(h.review(), check('BUDGET'))
    assert.equal(h.requests.length, 1)
  }
})

async function* waiting({signal}) {
  await new Promise((_,reject) => signal.addEventListener('abort', () => reject(signal.reason), { once:true }))
}

test('parent cancellation propagates, changing route and unload abort in-flight calls', async () => {
  const h = install({}, waiting)
  const parent = new AbortController()
  const pending = h.run(query, { signal: parent.signal, agent: { session:session() } })
  parent.abort()
  await assert.rejects(pending, e => e === parent.signal.reason)
  const next = h.run()
  h.update({model:'two'})
  await assert.rejects(next, check('CANCELLED'))
  const last = h.review()
  h.teardown()
  await assert.rejects(last, check('CANCELLED'))
})

test('configured deadline reaches the registered provider', async () => {
  const h = install({ timeoutMs:1000 }, waiting)
  await assert.rejects(h.run(), check('TIMEOUT'))
  assert.equal(h.requests[0].signal.aborted,true)
})
