export const advisorModes = ['light', 'full']

export function normalizeMode(value, fallback = 'full') {
  return advisorModes.includes(value) ? value : fallback
}

/** Parse one `preset-id=light|full` binding per line. */
export function parsePresetModes(value) {
  const result = new Map()
  for (const line of String(value ?? '').split(/[\r\n,;]+/)) {
    const match = line.trim().match(/^([^=:\s]+)\s*[=:]\s*(light|full)$/i)
    if (match) result.set(match[1], match[2].toLowerCase())
  }
  return result
}

export function serializePresetModes(bindings) {
  return [...bindings.entries()]
    .filter(([id, mode]) => id && advisorModes.includes(mode))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, mode]) => `${id}=${mode}`)
    .join('\n')
}

/** Read the recorded or currently composed Agent preset without making it mandatory. */
export function presetOf(ctx, agent) {
  const session = agent?.session
  if (!session) return null
  try {
    const registry = ctx?.get?.('agentPresets')
    return (
      registry?.presetForSession?.(session) ??
      (agent.ctx && registry?.composedPreset?.(agent.ctx)) ??
      session.header?.agentPreset ??
      null
    )
  } catch {
    return null
  }
}

/**
 * Resolve a mode once per live Session. This keeps a running conversation stable
 * when the profile binding is edited and makes the binding a new-session policy.
 */
export function modeFor(ctx, agent, config, sessions) {
  const session = agent?.session
  const fallback = normalizeMode(config.defaultMode)
  if (!session) return fallback
  const existing = sessions.get(session)
  if (existing) return existing
  const binding = parsePresetModes(config.presetModes).get(presetOf(ctx, agent))
  const mode = normalizeMode(binding, fallback)
  sessions.set(session, mode)
  return mode
}

export function toolAllowed(mode, tool) {
  return mode === 'full' || tool === 'consult'
}
