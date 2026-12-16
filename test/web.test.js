// Optional browser regression on a real DSH Web host. All model calls stay on loopback.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fixture } from './fixture.js'

const bundle = process.env.ADVISOR_TEST_BUNDLE
const executablePath = process.env.ADVISOR_TEST_BROWSER

async function startWeb(cwd, env, patch) {
  const child = spawn('dsh', ['web', '--patch', patch, '--no-open', '--host', '127.0.0.1', '--port', '0'], {
    cwd, env, stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000,
  })
  const stop = async () => {
    if (child.exitCode !== null || child.signalCode !== null) return
    child.kill('SIGTERM')
    await once(child, 'exit')
  }
  try {
    const url = await new Promise((accept, reject) => {
      const timer = setTimeout(() => reject(new Error('DSH Web startup timed out')), 25000)
      function line(chunk) {
        const match = chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+\S+/)
        if (match) {
          clearTimeout(timer)
          accept(match[0])
        }
      }
      // The printed URL contains a local login token. Keep it out of test output.
      child.stdout.on('data', line)
      child.stderr.on('data', line)
      child.once('error', reject)
      child.once('exit', () => {
        clearTimeout(timer)
        reject(new Error('DSH Web exited before startup'))
      })
    })
    return { url, stop }
  } catch (error) {
    await stop()
    throw error
  }
}

test('Web settings validate, apply to live tools, survive restart and guard concurrent edits', {
  skip: !(bundle && executablePath) && 'set ADVISOR_TEST_BUNDLE and ADVISOR_TEST_BROWSER and put dsh on PATH',
  timeout: 180000,
}, async t => {
  const { chromium } = await import('playwright-core')
  const calls = []
  let asked = false
  const { cwd, env, dsh, config } = await fixture(t, (body, send) => {
    if (body.model === 'helper') {
      calls.push(body)
      return 'ADVICE_OK'
    }
    if (body.tools?.some(tool => tool.function.name === 'advisor_consult') &&
        JSON.stringify(body.messages).includes('CHECK_LIVE')) {
      if (asked) return 'LIVE_OK'
      asked = true
      send({ tool_calls: [{ index: 0, id: 'call_test', type: 'function',
        function: { name: 'advisor_consult', arguments: '{"question":"Help?"}' } }] })
      return
    }
    return 'LOCAL_CHAT'
  })
  const patch = join(cwd, 'mock.yml')
  const profile = () => readFile(join(env.DSH_HOME, 'profiles/web/cordis.patch.yml'), 'utf8')
  await writeFile(patch, JSON.stringify(config))
  await dsh('headless', '--patch', patch, 'hello')
  await dsh('web', '--dump-config')
  await dsh('plugin', '--profile', 'web', 'add', resolve(bundle))
  const browser = await chromium.launch({ executablePath, headless: true })
  let web
  const errors = []
  async function open(context) {
    const page = await context.newPage()
    page.setDefaultTimeout(10000)
    page.on('pageerror', error => errors.push(error.name))
    await page.goto(web.url)
    await page.getByText('插件', { exact: true }).first().waitFor()
    return page
  }
  const button = (page, name) => page.getByRole('button', { name, exact: true }).last()
  const toggle = (page, name) => page.locator('.dsha').getByRole('switch', { name }).last()
  const field = (page, key) => page.locator('.dsha [name="' + key + '"]').last()
  async function settings(page) {
    await page.getByText('更多', { exact: true }).last().click()
    await page.getByText('设置', { exact: true }).first().click()
    await button(page, '模型顾问').click()
    await field(page, 'provider').locator('option[value="mock-advisor"]').waitFor({ state: 'attached' })
  }
  const newContext = async () => {
    const context = await browser.newContext({ locale: 'zh-CN', viewport: { width: 1260, height: 900 } })
    await context.route('**/*', r => r.request().url().startsWith('http://127.0.0.1:') ? r.continue() : r.abort())
    return context
  }
  try {
    web = await startWeb(cwd, env, patch)
    const context = await newContext()
    const page = await open(context)
    await page.getByText('继续', { exact: true }).first().click()
    await settings(page)
    const save = button(page, '保存更改')
    assert.ok(await save.isDisabled())
    await field(page, 'provider').selectOption('mock-advisor')
    await field(page, 'model').selectOption('helper')
    await field(page, 'reasoningEffort').selectOption('low')
    await field(page, 'maxCallsPerTurn').fill('11')
    assert.ok(await save.isDisabled())
    assert.doesNotMatch(await profile(), /id: advisor/)
    const values = { maxCallsPerTurn: '3', timeoutMs: '35.25', maxTokens: '1234',
      maxInputChars: '2345', maxAdviceChars: '3456', recentMessages: '8' }
    for (const [key, value] of Object.entries(values)) await field(page, key).fill(value)
    await toggle(page, '允许聊天命令修改配置').click()
    await save.click()
    // Some versions remount the active page after committing settings.
    await page.getByText(/已保存，即时生效|顾问已启用/).first().waitFor()
    assert.match(await profile(), /timeoutMs: 35250/)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ colorScheme: 'dark' })
    assert.ok(await page.locator('.da-body').evaluate(el => el.scrollWidth <= el.clientWidth))
    await field(page, 'model').selectOption('lite')
    assert.equal(await field(page, 'reasoningEffort').inputValue(), '')
    assert.ok(await field(page, 'reasoningEffort').isDisabled())
    await button(page, '恢复默认值').click()
    assert.equal(await field(page, 'maxTokens').inputValue(), '2048')
    await button(page, '放弃修改').click()
    assert.equal(await field(page, 'reasoningEffort').inputValue(), 'low')
    assert.equal(await field(page, 'maxTokens').inputValue(), '1234')
    await page.setViewportSize({ width: 1260, height: 900 })
    await button(page, '关闭').click()
    await page.getByText('LOCAL_CHAT', { exact: true }).first().click()
    // The 0.3 welcome tip may sit over the composer. Use keyboard focus.
    await page.locator('textarea:visible, [contenteditable=true]:visible').last().focus()
    await page.keyboard.insertText('CHECK_LIVE')
    await page.keyboard.press('Enter')
    await page.getByText('LIVE_OK', { exact: true }).first().waitFor()
    assert.equal(calls.length, 1)
    assert.equal(calls[0].max_tokens ?? calls[0].max_completion_tokens, 1234)
    assert.equal(calls[0].reasoning_effort, 'low')
    await context.close()
    await web.stop()

    web = await startWeb(cwd, env, patch)
    const next = await newContext()
    const a = await open(next)
    await a.getByText('插件', { exact: true }).first().click()
    await a.getByText('模型顾问', { exact: true }).first().click()
    await field(a, 'model').locator('option[value="helper"]').waitFor({ state: 'attached' })
    for (const [key, value] of Object.entries({ ...values, model: 'helper', reasoningEffort: 'low' })) {
      assert.equal(await field(a, key).inputValue(), value)
    }
    assert.equal(await toggle(a, '允许聊天命令修改配置').getAttribute('aria-checked'), 'false')
    await field(a, 'maxTokens').fill('1024')
    const b = await open(next)
    await settings(b)
    await field(b, 'maxTokens').fill('555')
    await button(b, '保存更改').click()
    await button(a, '重新载入').waitFor()
    await b.close()
    await a.bringToFront()
    assert.equal(await field(a, 'maxTokens').inputValue(), '1024')
    assert.ok(await button(a, '保存更改').isDisabled())
    await button(a, '重新载入').click()
    assert.equal(await field(a, 'maxTokens').inputValue(), '555')
    await toggle(a, '启用模型顾问').click()
    await button(a, '保存更改').click()
    await a.getByText(/已保存，即时生效|顾问已关闭/).first().waitFor()
    assert.match(await profile(), /enabled: false/)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
    await web?.stop()
  }
})
