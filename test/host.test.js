// Optional real Harness check. The only model responses here are fixed local SSE fixtures.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fixture } from './fixture.js'

const bundle = process.env.ADVISOR_TEST_BUNDLE
const textOf = m => typeof m.content === 'string' ? m.content : m.content.map(b => b.text).join('')

test('DSH installs the bundle, persists the command choice, executes both tools and caps cost', {
  skip: !bundle && 'set ADVISOR_TEST_BUNDLE to the tgz and put dsh on PATH',
  timeout: 120000,
}, async t => {
  const main = [], side = []
  let first = true
  const { cwd, dsh, config } = await fixture(t, (body, send) => {
    if (body.model === 'helper') {
      side.push(body)
      send({ reasoning_content: 'HIDDEN_TRACE' })
      return textOf(body.messages.at(-1)).includes('draft') ? 'REVIEW_OK' : 'CONSULT_OK'
    }
    if (body.model !== 'primary' || !body.tools?.length) return 'LOCAL_TITLE'
    const step = main.push(body)
    if (step > 3) return 'MAIN_FINAL'
    const name = step === 2 ? 'advisor_review' : 'advisor_consult'
    const args = step === 2
      ? { question: 'Check this', draft: 'Example', context_scope: first ? 'recent' : 'custom' }
      : { question: 'What does this mean?', context: 'Short example' }
    send({ tool_calls: [{ index: 0, id: 'call_' + step, type: 'function', function: { name, arguments: JSON.stringify(args) } }] })
  })
  const probe = join(cwd,'probe.mjs')
  await writeFile(probe, `
    export const inject = ['agents','commands','settings']
    export function apply(ctx) {
      ctx.on('agent/created', async ({agent}) => {
        const advisor = ctx.settings.describe().find(item => item.ns === 'advisor')
        if (advisor?.autoGenerate !== false || advisor.applies !== 'live') {
          throw new Error('Expected a live advisor namespace with the automatic form disabled')
        }
        for (const line of ['/advisor models helper', '/advisor use 1', '/advisor scope recent']) {
          const out = await ctx.commands.execute(agent, line, [], new AbortController().signal)
          if (out?.result.kind !== 'success') throw new Error('Command failed: '+line)
        }
      })
    }
  `)
  await dsh('headless','--dump-config')
  await dsh('plugin','--profile','headless','add',resolve(bundle))
  for (first of [true, false]) {
    main.length = side.length = 0
    const overlay = first ? [...config,{ insert:[{ id:'advisor-check',name:probe }] }] : config
    const path = join(cwd,'mock.yml')
    await writeFile(path,JSON.stringify(overlay))
    const { stdout } = await dsh('headless','--patch',path,'PRIVATE_ORIGINAL')
    assert.match(stdout,/MAIN_FINAL/)
    assert.equal(main.length,4)
    assert.equal(side.length,2)
    assert.equal(main[0].tools.filter(t => t.function.name.startsWith('advisor_')).length,2)
    assert.ok(!JSON.stringify(side[0]).includes('PRIVATE_ORIGINAL'))
    assert.equal(JSON.stringify(side[1]).includes('PRIVATE_ORIGINAL'),first)
    for (const request of side) {
      assert.equal(request.messages.length,2)
      assert.ok(!request.tools?.length)
      assert.equal(request.max_tokens ?? request.max_completion_tokens,2048)
    }
    assert.doesNotMatch(JSON.stringify(main), /HIDDEN_TRACE/)
    assert.match(textOf(main[1].messages.at(-1)), /CONSULT_OK/)
    assert.match(textOf(main[2].messages.at(-1)), /REVIEW_OK/)
    assert.match(textOf(main[3].messages.at(-1)), /预算已用完/)
  }
})
