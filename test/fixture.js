// Use a temporary profile and local OpenAI-compatible SSE responses for both hosts.
import { createServer } from 'node:http'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export async function fixture(t, answer) {
  const cwd = await mkdtemp(join(tmpdir(), 'dsh-advisor-check-'))
  const env = {
    ...process.env, DSH_HOME: join(cwd, 'home'), DSH_MOCK_KEY: 'local-fixture',
    NO_PROXY: '127.0.0.1,localhost', no_proxy: '127.0.0.1,localhost',
  }
  const dsh = (...args) => promisify(execFile)('dsh', args, { cwd, env, timeout: 50000, maxBuffer: 2 ** 22 })
  const server = createServer(async (req, res) => {
    const buffers = []
    for await (const b of req) buffers.push(b)
    if (!buffers.length) return res.end('{}')
    const body = JSON.parse(Buffer.concat(buffers))
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' })
    const send = (delta, finish_reason = null) => res.write('data: ' + JSON.stringify({
      id: 'chatcmpl-local', model: body.model, created: Math.floor(Date.now() / 1000), object: 'chat.completion.chunk',
      choices: [{ index: 0, delta, finish_reason }],
    }) + '\n\n')
    send({ role: 'assistant' })
    const response = answer(body, send)
    if (typeof response === 'string') send({ content: response })
    send({}, response === undefined ? 'tool_calls' : 'stop')
    res.end('data: [DONE]\n\n')
  })
  t.after(async () => {
    server.close()
    await rm(cwd, { recursive: true, force: true })
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const provider = name => ({
    api: 'openai-completions', apiKeyEnv: 'DSH_MOCK_KEY', baseURL: 'http://127.0.0.1:' + server.address().port + '/v1',
    models: [
      { id: name, name, contextWindow: 128000, maxTokens: 8192, reasoningEfforts: { low: 'low', high: 'high' } },
      { id: 'lite', name: 'lite', contextWindow: 128000, maxTokens: 8192, reasoningEfforts: false },
    ],
    retryPolicy: { mode: 'normal', maxRetries: 0 },
  })
  const config = [
    { id: 'agent-default-model', config: { provider: 'mock-main', model: 'primary' } },
    { id: 'llm-pi-ai', config: { providers: { 'mock-main': provider('primary'), 'mock-advisor': provider('helper') } } },
  ]
  return { cwd, env, config, dsh }
}
