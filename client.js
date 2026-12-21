// DSH loads this file directly as a lazy browser module. React comes from the host.
;window.__ModuleLoader__.load({
  id: 'dsh-plugin-advisor',
  factory(require) {
    const { createElement: h, useEffect, useState, useSyncExternalStore } = require('react')
    const id = 'dsh-plugin-advisor'
    const ns = 'settings.' + id
    const zh = {
      title: '模型顾问',
      loading: '正在读取设置…', unavailable: '当前连接无法读取顾问设置。',
      enable: '启用模型顾问', enableHint: '允许主模型按需提问或复核草稿。',
      mode: '默认咨询模式', light: '轻量', full: '全量',
      modeHint: '轻量只开放按需咨询。全量同时开放咨询和草稿复核，适合技术开发。',
      presetBinding: '预设级模式绑定', presetBindingHint: '新会话会按预设套用模式。每行一个 preset_id=light 或 preset_id=full。',
      presetList: '当前可用预设', presetLoading: '正在读取预设…', presetFailed: '暂时无法读取预设目录，可直接编辑绑定文本。',
      inherit: '跟随默认模式', bindingHint: '选择“跟随默认模式”会移除该预设的专属绑定。',
      bindingInvalid: '存在无法识别的绑定行。请使用 preset_id=light 或 preset_id=full。',
      provider: '提供方', chooseProvider: '选择提供方', providerFirst: '请先选择提供方',
      model: '顾问模型', chooseModel: '选择模型', modelMissing: '请选择顾问模型',
      effort: '推理强度', modelDefault: '由模型决定', providerDefault: '跟随提供方',
      shared: '当前配置下的所有会话共用顾问。', refresh: '刷新列表', refreshing: '读取中…',
      missingOption: '{value}（目录中未找到）',
      catalogFailed: '暂时无法读取模型目录。请检查连接后刷新。',
      noProviders: '未找到提供方，请先在 DSH 模型设置中添加模型。',
      unavailableOption: '目录中没有当前选项。请检查模型设置，或重新选择。',
      noModels: '此提供方暂无可用模型。', partial: '部分提供方的目录未能加载。',
      limits: '调用与用量', reset: '恢复默认值',
      maxCallsPerTurn: '每轮调用上限', timeoutMs: '单次超时',
      maxTokens: '顾问输出上限', maxAdviceChars: '返回主模型的上限',
      maxInputChars: '发送材料上限', recentMessages: '最近消息上限',
      calls: '次', seconds: '秒', tokens: 'tokens', chars: '字符', messages: '条',
      integerRange: '{range}，仅限整数', decimalRange: '{range}，最多三位小数',
      usage: '咨询和复核共用次数，失败或超时也计数。',
      reasoningHint: '部分模型会把推理计入输出上限。若答复被截断，可调高顾问输出上限或降低推理强度。',
      commands: '允许聊天命令修改配置', commandsHint: '关闭后只允许 /advisor 查询状态。',
      history: '默认不附带聊天历史。要授权最近消息，请在会话内发送 ',
      historyReset: '。更换顾问或关闭命令权限会清除授权。',
      readOnly: '当前配置只读', saving: '正在保存…',
      conflict: '配置已在别处更新，请重新载入。', failed: '保存失败，请检查连接和配置权限。',
      invalid: '请检查数值范围', saved: '已保存，即时生效', dirty: '有未保存的更改',
      enabled: '顾问已启用', disabled: '顾问已关闭',
      reload: '重新载入', discard: '放弃修改', save: '保存更改',
    }
    const en = {
      title: 'Model advisor',
      loading: 'Loading settings…', unavailable: 'Advisor settings are unavailable on this connection.',
      enable: 'Enable advisor', enableHint: 'Let the main model ask questions or request a draft review.',
      mode: 'Default consultation mode', light: 'Light', full: 'Full',
      modeHint: 'Light exposes on-demand consultation only. Full also exposes draft review for technical work.',
      presetBinding: 'Preset mode bindings', presetBindingHint: 'New sessions use the mode bound to their preset. One preset_id=light or preset_id=full per line.',
      presetList: 'Available presets', presetLoading: 'Loading presets…', presetFailed: 'Preset catalog unavailable. You can edit the bindings directly.',
      inherit: 'Use default mode', bindingHint: 'Selecting “Use default mode” removes the preset-specific binding.',
      bindingInvalid: 'Some binding lines are invalid. Use preset_id=light or preset_id=full.',
      provider: 'Provider', chooseProvider: 'Choose a provider', providerFirst: 'Choose a provider first',
      model: 'Advisor model', chooseModel: 'Choose a model', modelMissing: 'Choose an advisor model',
      effort: 'Reasoning effort', modelDefault: 'Model default', providerDefault: 'Provider default',
      shared: 'Shared by all sessions in this profile.', refresh: 'Refresh list', refreshing: 'Loading…',
      missingOption: '{value} (not in catalog)',
      catalogFailed: 'Could not load models. Check the connection and refresh the list.',
      noProviders: 'No providers found. Add a model in DSH settings first.',
      unavailableOption: 'This selection is missing from the catalog. Check your model settings or choose another option.',
      noModels: 'This provider has no available models.', partial: 'Some providers could not load their models.',
      limits: 'Usage limits', reset: 'Reset limits',
      maxCallsPerTurn: 'Calls per turn', timeoutMs: 'Request timeout',
      maxTokens: 'Advisor output limit', maxAdviceChars: 'Advice sent back',
      maxInputChars: 'Input limit', recentMessages: 'Recent history',
      calls: 'calls', seconds: 'sec', tokens: 'tokens', chars: 'chars', messages: 'msgs',
      integerRange: '{range}, whole numbers only', decimalRange: '{range}, up to 3 decimal places',
      usage: 'Questions and reviews share the same limit. Failed requests and timeouts count too.',
      reasoningHint: 'If reasoning tokens cut a reply short, raise the output limit or lower reasoning effort.',
      commands: 'Allow settings changes in chat', commandsHint: 'When off, /advisor can only show status.',
      history: 'History is off by default. To allow recent messages here, send ',
      historyReset: '. Changing advisors or disabling commands clears access.',
      readOnly: 'Settings are read-only', saving: 'Saving…',
      conflict: 'Settings changed elsewhere. Reload to continue.', failed: 'Save failed. Check your connection and write access.',
      invalid: 'Check the value ranges', saved: 'Saved and applied', dirty: 'Unsaved changes',
      enabled: 'Advisor enabled', disabled: 'Advisor disabled',
      reload: 'Reload', discard: 'Discard', save: 'Save changes',
    }

    // Field, unit, minimum, maximum, default, and optional storage units per displayed unit.
    const limits = [
      ['maxCallsPerTurn', 'calls', 1, 10, 2],
      ['timeoutMs', 'seconds', 1000, 180000, 30000, 1000],
      ['maxTokens', 'tokens', 64, 16384, 2048],
      ['maxAdviceChars', 'chars', 128, 16000, 2400],
      ['maxInputChars', 'chars', 256, 100000, 12000],
      ['recentMessages', 'messages', 1, 40, 6],
    ]
    const defaults = Object.fromEntries(limits.map(([key, , , , initial]) => [key, initial]))

    const styles = `
      .dsha {
        --ink: var(--dsw-alias-label-primary, CanvasText);
        --muted: var(--dsw-alias-label-secondary, GrayText);
        --edge: var(--dsw-alias-border-l2, #8884);
        --brand: var(--dsw-alias-brand-primary, #465dd7);
        --error: var(--dsw-alias-state-error-primary, #ca3939);
        --surface: var(--dsw-alias-bg-base, Canvas);
        --inverse: var(--dsw-alias-label-primary-inverted, white);
        color: var(--ink); width: 100%; min-width: 0; container-type: inline-size;
        text-align: left; font: inherit; font-size: 14px; line-height: 1.5;
      }
      .dsha * { box-sizing: border-box; }
      .dsha.da-panel { height: 100%; display: flex; flex-direction: column; }
      .dsha.da-panel .da-body { flex: 1 1 auto; overflow-y: auto; overscroll-behavior: contain; }
      .dsha.da-panel .da-footer { flex-shrink: 0; position: static; background: transparent; padding-bottom: 0; }
      .dsha .da-card {
        background: var(--dsw-alias-settings-card-fill, transparent);
        border: 1px solid var(--dsw-alias-settings-card-stroke, var(--edge));
        border-radius: 14px; padding: 11px 16px; margin: 0 0 9px; min-width: 0;
      }
      .dsha .da-row, .dsha .da-actions { display: flex; align-items: center; gap: 10px; }
      .dsha .da-row { justify-content: space-between; }
      .dsha .da-actions { flex-shrink: 0; }
      .dsha .da-label { font-size: 15px; font-weight: 600; }
      .dsha .da-help, .dsha .da-note { font-size: 13px; color: var(--muted); overflow-wrap: anywhere; }
      .dsha .da-help { margin-top: 3px; }
      .dsha .da-note { margin-top: 9px; }
      .dsha .da-error { color: var(--error); }
      .dsha .da-grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 9px 14px; margin-top: 9px; }
      .dsha .da-catalog { grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); align-items: end; }
      .dsha .da-catalog .da-row { align-items: center; min-height: 38px; }
      .dsha .da-preset-list { display: grid; gap: 7px; margin-top: 9px; }
      .dsha .da-preset-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(120px, 180px); gap: 10px; align-items: center; }
      .dsha label { display: block; min-width: 0; color: var(--ink); font-size: 13px; font-weight: 500; }
      .dsha button, .dsha select, .dsha input { font: inherit; color: var(--ink); margin: 0; }
      .dsha select, .dsha .da-number {
        display: flex; align-items: center; border-radius: 9px; width: 100%; min-width: 0;
        background: var(--surface); border: 1px solid var(--edge); height: 38px;
        margin-top: 5px; padding: 0 10px; font-weight: 400; font-size: 14px;
      }
      .dsha select { text-overflow: ellipsis; cursor: pointer; }
      .dsha textarea {
        display: block; width: 100%; min-width: 0; resize: vertical; border-radius: 9px;
        background: var(--surface); border: 1px solid var(--edge); margin-top: 5px;
        padding: 8px 10px; font: inherit; color: var(--ink); line-height: 1.45;
      }
      .dsha .da-number { gap: 4px; }
      .dsha .da-number span { color: var(--muted); font-size: 12px; white-space: nowrap; }
      .dsha input { width: 100%; min-width: 0; padding: 0; background: transparent; border: 0; outline: none; font-variant-numeric: tabular-nums; }
      .dsha button { cursor: pointer; display: inline-flex; justify-content: center; align-items: center; gap: 5px; padding: 0 12px; min-height: 34px; border-radius: 9px; border: 1px solid var(--edge); background: transparent; font-size: 13px; white-space: nowrap; }
      .dsha .da-link { padding: 0; border: 0; color: var(--brand); }
      .dsha .da-primary { background: var(--brand); color: var(--inverse); border-color: transparent; }
      .dsha .da-switch { position: relative; width: 38px; min-height: 22px; padding: 0; flex-shrink: 0; border-radius: 15px; border: 0; background: #898f9b; }
      .dsha .da-switch::after { content: ""; width: 16px; height: 16px; border-radius: 50%; background: var(--inverse); position: absolute; left: 3px; box-shadow: 0 1px 3px #0002; }
      .dsha .da-switch[aria-checked=true] { background: var(--brand); }
      .dsha .da-switch[aria-checked=true]::after { left: 19px; }
      .dsha button:hover:enabled { filter: brightness(.9); }
      .dsha :disabled { cursor: default; opacity: .55; }
      .dsha :is(select,button):focus-visible, .dsha .da-number:focus-within { outline: 2px solid var(--brand); outline-offset: 2px; }
      .dsha .da-number.da-invalid { border-color: var(--error); }
      .dsha .da-footer { position: sticky; bottom: 0; z-index: 1; border-top: 1px solid var(--edge); background: var(--surface); padding: 10px 0; font-size: 13px; color: var(--muted); flex-wrap: wrap; }
      .dsha .da-footer .da-actions { margin-left: auto; }
      .dsha .da-ok { color: var(--ink); }
      .dsha .da-ok::before { content: "✓"; color: #15915e; margin-right: 5px; font-weight: bold; }
      .dsha code { font-size: 12px; user-select: text; white-space: nowrap; }
      @container (max-width: 435px) {
        .dsha .da-card { padding: 13px; }
        .dsha .da-grid { gap: 12px; }
        .dsha .da-catalog { grid-template-columns: 1fr; }
        .dsha select, .dsha .da-number { height: 42px; font-size: 16px; }
        .dsha .da-preset-row { grid-template-columns: 1fr; gap: 3px; }
        .dsha .da-footer button { min-height: 38px; }
      }
      @container (max-width: 290px) { .dsha .da-grid { grid-template-columns: 1fr; } }
    `

    function Icon({ size = 16 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.7, strokeLinejoin: 'round', strokeLinecap: 'round', 'aria-hidden': true },
      h('path', { d: 'M18 10V6a3 3 0 0 0-3-3H5a3 3 0 0 0-3 3v6a3 3 0 0 0 2 2.8V18l4-3h7a3 3 0 0 0 3-3zM21 9a3 3 0 0 1 1 2v5a3 3 0 0 1-2 2.8V22l-4-3h-5M7 9h6M10 6v6' }))
    }

    const action = (text, onClick, disabled, className = 'da-link') =>
      h('button', { type: 'button', onClick, disabled, className }, text)
    const row = (label, extra) => h('div', { className: 'da-row' }, h('div', { className: 'da-label' }, label), extra)
    const note = (...text) => h('div', { className: 'da-note' }, ...text)
    const warning = text => h('div', { className: 'da-help da-error', role: 'alert' }, text)
    const option = ({ id, name }) => h('option', { key: id, value: id },
      name && name.toLowerCase() !== id.toLowerCase() ? name + ' · ' + id : (name || id))

    // 0.3 moved the catalog from the session service to the models service.
    async function getCatalog(ctx) {
      const models = ctx.get('remote.models')
      const result = models?.catalog ? await models.catalog() : await ctx.get('remote.session').modelCatalog()
      if (!result.ok) throw new Error('Catalog unavailable')
      return { groups: result.value.groups, partial: !!result.value.failures?.length }
    }

    function useCatalog(ctx) {
      const [version, setVersion] = useState(0)
      const [catalog, setCatalog] = useState({ loading: true, groups: [] })
      function refresh() { setVersion(v => v + 1) }
      useEffect(() => {
        let active = true
        setCatalog(last => ({ ...last, loading: true }))
        getCatalog(ctx).then(value => {
          if (active) setCatalog(value)
        }, () => {
          if (active) setCatalog({ failed: true, groups: [] })
        })
        return () => { active = false }
      }, [ctx, version])
      useEffect(() => {
        const disposers = [
          ctx.remote.$on('llm/adapters-updated', refresh),
          ctx.remote.$on('llm/models-updated', refresh),
          ctx.on('connection/reset', refresh),
        ]
        return () => disposers.forEach(dispose => dispose())
      }, [ctx])
      return [catalog, refresh]
    }

    function usePresetCatalog(ctx) {
      const [version, setVersion] = useState(0)
      const [state, setState] = useState({ loading: true, rows: [] })
      function refresh() { setVersion(v => v + 1) }
      useEffect(() => {
        let active = true
        const service = ctx.get?.('remote.agentPresets') ?? ctx.remote.agentPresets
        if (!service?.list) {
          setState({ loading: false, failed: true, rows: [] })
          return () => { active = false }
        }
        setState(last => ({ ...last, loading: true }))
        service.list().then(result => {
          if (!active) return
          if (!result?.ok) throw new Error('Preset catalog unavailable')
          setState({ loading: false, rows: (result.value.presets ?? []).filter(row => !row.broken) })
        }).catch(() => {
          if (active) setState({ loading: false, failed: true, rows: [] })
        })
        return () => { active = false }
      }, [ctx, version])
      useEffect(() => {
        const dispose = ctx.on('connection/reset', refresh)
        return () => dispose?.()
      }, [ctx])
      return [state, refresh]
    }

    function parsePresetModes(value) {
      const result = new Map()
      for (const line of String(value ?? '').split(/[\r\n,;]+/)) {
        const match = line.trim().match(/^([^=:\s]+)\s*[=:]\s*(light|full)$/i)
        if (match) result.set(match[1], match[2].toLowerCase())
      }
      return result
    }

    function serializePresetModes(bindings) {
      return [...bindings.entries()]
        .filter(([id, mode]) => id && (mode === 'light' || mode === 'full'))
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([id, mode]) => id + '=' + mode)
        .join('\n')
    }

    function invalidPresetModes(value) {
      return String(value ?? '').split(/[\r\n,;]+/).filter(line => {
        const text = line.trim()
        return text && !/^([^=:\s]+)\s*[=:]\s*(light|full)$/i.test(text)
      })
    }

    // Keep raw strings while typing. Convert seconds back to whole milliseconds on save.
    function parseNumber(raw, scale) {
      if (typeof raw === 'number') return raw
      const pattern = scale === 1 ? /^\d+$/ : /^\d+(?:\.\d{1,3})?$/
      return pattern.test(raw) ? Math.round(Number(raw) * scale) : NaN
    }

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(ns, { zh, en }), 'advisor: dictionaries')
      const t = ctx.locale.bind(ns)
      const form = ctx.configForms.get('advisor')
      const subscribe = listener => form.subscribe(listener)
      const snapshot = () => form.getSnapshot()

      function Page({ panel = false }) {
        const live = useSyncExternalStore(subscribe, snapshot)
        const [catalog, refresh] = useCatalog(ctx)
        const [presetCatalog] = usePresetCatalog(ctx)
        const [draft, setDraft] = useState(null)
        const [status, setStatus] = useState('')
        if (live.status !== 'ready' || !live.value) {
          return h('div', { role: 'status' }, live.status === 'loading' ? t('loading') : t('unavailable'))
        }

        const base = draft?.base ?? live
        const saving = status === 'saving'
        const conflict = !saving && base.revision !== live.revision
        const locked = saving || !live.writable || conflict
        const data = { ...base.value, ...draft?.edits }
        const presetBindings = parsePresetModes(data.presetModes)
        const invalidPresetLines = invalidPresetModes(data.presetModes)
        const provider = catalog.groups.find(group => group.id === data.provider)
        const model = provider?.models.find(item => item.id === data.model)
        const efforts = model?.reasoning?.efforts ?? []
        const unknownEffort = data.reasoningEffort && !efforts.some(e => e.id === data.reasoningEffort)
        const changedRoute = ['enabled', 'provider', 'model', 'reasoningEffort'].some(key => data[key] !== base.value[key])
        const invalidRoute = data.enabled && (!data.provider || !data.model ||
          (changedRoute && (!model || unknownEffort || catalog.loading)))
        const normalized = { ...data }
        const invalid = new Set()
        if (data.defaultMode !== 'light' && data.defaultMode !== 'full') invalid.add('defaultMode')
        if (invalidPresetLines.length) invalid.add('presetModes')
        for (const [key, , min, max, , scale = 1] of limits) {
          const n = parseNumber(data[key], scale)
          normalized[key] = n
          if (!Number.isInteger(n) || n < min || n > max) invalid.add(key)
        }
        const changes = Object.keys(draft?.edits ?? {})
          .filter(key => normalized[key] !== base.value[key])
          .map(key => ({ op: 'set', path: [key], value: normalized[key] }))
        const canSave = !locked && changes.length > 0 && !invalidRoute && !invalid.size
        function edit(patch) {
          setStatus('')
          setDraft(prev => ({ base: prev?.base ?? live, edits: { ...prev?.edits, ...patch } }))
        }
        function discard() {
          setDraft(null)
          setStatus('')
        }
        async function save() {
          if (!canSave) return
          setStatus('saving')
          try {
            if (await form.mutate(changes, base.revision)) {
              setDraft(null)
              setStatus('saved')
              return
            }
          } catch {
            // Never echo transport diagnostics or upstream details into the page.
          }
          setStatus('error')
        }

        function toggle(key, title, hint) {
          return h('div', { className: 'da-row' },
            h('div', null, h('div', { className: 'da-label' }, title), h('div', { className: 'da-help' }, hint)),
            h('button', { type: 'button', className: 'da-switch', role: 'switch', 'aria-label': title,
              'aria-checked': data[key], disabled: locked, onClick: () => edit({ [key]: !data[key] }) }))
        }
        function select(key, title, placeholder, options, clear) {
          const value = data[key]
          const missing = value && !options.some(item => item.id === value)
          return h('label', { className: 'da-select' }, title,
            h('select', { name: key, value, title: value || placeholder, disabled: locked || catalog.loading || (!options.length && !value),
              onChange: event => edit({ [key]: event.target.value, ...clear }) },
            h('option', { value: '', disabled: key !== 'reasoningEffort' }, placeholder),
            missing && h('option', { value, disabled: true }, catalog.loading ? value : t('missingOption', { value })),
            options.map(option)))
        }
        function numberField([key, unitKey, min, max, , scale = 1]) {
          const title = t(key)
          const unit = t(unitKey)
          const value = data[key]
          const bad = invalid.has(key)
          const range = min / scale + ' – ' + max / scale + ' ' + unit
          return h('label', { key }, title,
            h('div', { className: 'da-number' + (bad ? ' da-invalid' : '') },
              h('input', {
                name: key, 'aria-label': title, 'aria-invalid': bad, disabled: locked,
                type: 'number', min: min / scale, max: max / scale, step: 1 / scale,
                inputMode: scale === 1 ? 'numeric' : 'decimal', title: range,
                value: typeof value === 'number' ? value / scale : value,
                onChange: event => edit({ [key]: event.target.value }),
              }),
              h('span', null, unit)),
            bad && warning(t(scale === 1 ? 'integerRange' : 'decimalRange', { range })))
        }
        function modeSelect(name, value, onChange, title) {
          return h('label', { className: 'da-select', key: name }, title,
            h('select', { name, value, disabled: locked, onChange },
              h('option', { value: 'light' }, t('light')),
              h('option', { value: 'full' }, t('full'))))
        }
        function presetBindingRows() {
          if (presetCatalog.loading) return note(t('presetLoading'))
          if (presetCatalog.failed || !presetCatalog.rows.length) return note(t('presetFailed'))
          return h('div', { className: 'da-preset-list' },
            presetCatalog.rows.map(row => {
              const value = presetBindings.get(row.id) ?? ''
              const name = row.name && row.name !== row.id ? row.name + ' · ' + row.id : row.id
              return h('label', { className: 'da-preset-row', key: row.id },
                h('span', null, name),
                h('select', { name: 'preset:' + row.id, value, disabled: locked,
                  onChange: event => {
                    const next = new Map(presetBindings)
                    if (event.target.value) next.set(row.id, event.target.value)
                    else next.delete(row.id)
                    edit({ presetModes: serializePresetModes(next) })
                  } },
                h('option', { value: '' }, t('inherit')),
                h('option', { value: 'light' }, t('light')),
                h('option', { value: 'full' }, t('full'))))
            }))
        }
        function catalogNotice() {
          if (catalog.loading) return null
          if (catalog.failed) return warning(t('catalogFailed'))
          if (!catalog.groups.length) return warning(t('noProviders'))
          if ((data.provider && !provider) || (data.model && !model) || unknownEffort) {
            return warning(t('unavailableOption'))
          }
          if (provider && !provider.models.length) return warning(t('noModels'))
          if (catalog.partial) return note(t('partial'))
          return null
        }
        const feedback = !live.writable ? t('readOnly') :
          saving ? t('saving') :
          conflict ? t('conflict') :
          status === 'error' ? t('failed') :
          invalid.size ? t('invalid') :
          data.enabled && !data.model ? t('modelMissing') :
          status === 'saved' ? t('saved') :
          changes.length ? t('dirty') : data.enabled ? t('enabled') : t('disabled')

        const body = h('div', { className: 'da-body' },
          h('section', { className: 'da-card' },
            toggle('enabled', t('enable'), t('enableHint')),
            h('div', { className: 'da-grid da-catalog' },
              select('provider', t('provider'), t('chooseProvider'), catalog.groups, { model: '', reasoningEffort: '' }),
              select('model', t('model'), provider ? t('chooseModel') : t('providerFirst'), provider?.models ?? [], { reasoningEffort: '' }),
              select('reasoningEffort', t('effort'), model && !efforts.length ? t('modelDefault') : t('providerDefault'), efforts, {}),
              h('div', { className: 'da-row' },
                h('div', { className: 'da-help' }, t('shared')),
                action(catalog.loading ? t('refreshing') : t('refresh'), refresh, !!catalog.loading))),
            catalogNotice()),
          h('section', { className: 'da-card' },
            h('div', { className: 'da-grid' },
              modeSelect('defaultMode', data.defaultMode || 'full', event => edit({ defaultMode: event.target.value }), t('mode'))),
            note(t('modeHint')),
            h('div', { className: 'da-label' }, t('presetBinding')),
            h('div', { className: 'da-help' }, t('presetBindingHint')),
            presetBindingRows(),
            h('label', { className: 'da-select' }, t('presetBinding'),
              h('textarea', { name: 'presetModes', value: data.presetModes || '', disabled: locked,
                rows: 3, onChange: event => edit({ presetModes: event.target.value }) })),
            h('div', { className: 'da-help' }, t('bindingHint')),
            invalidPresetLines.length && warning(t('bindingInvalid'))),
          h('section', { className: 'da-card' },
            row(t('limits'), action(t('reset'), () => edit(defaults), locked)),
            h('div', { className: 'da-grid' }, limits.map(numberField)),
            note(t('usage'), h('br'), t('reasoningHint'))),
          h('section', { className: 'da-card' },
            toggle('allowCommands', t('commands'), t('commandsHint')),
            note(t('history'),
              h('code', null, '/advisor scope recent'), t('historyReset'))))

        return h('div', { className: panel ? 'dsha da-panel' : 'dsha' },
          h('style', null, styles), body,
          h('div', { className: 'da-row da-footer' },
            h('span', { role: 'status', className: conflict || status === 'error' || invalid.size ? 'da-error' :
              status === 'saved' ? 'da-ok' : '' }, feedback),
            h('div', { className: 'da-actions' },
              action(conflict ? t('reload') : t('discard'), discard, saving || !draft, 'da-secondary'),
              action(t('save'), save, !canSave, 'da-primary'))))
      }

      const nav = { id, order: 18, locale: ns, label: () => t('title') }
      function mount(slot, descriptor, component) {
        ctx.effect(() => ctx.configForms.whileServed(['advisor'], () => ctx.slots.inject(slot, () =>
          ctx.slots.register({ name: slot, ...descriptor }, component))), 'advisor: ' + slot)
      }
      mount('plugins.bundle.config', { key: id, locale: ns }, Page)
      mount('settings.section', nav, () => h(Page, { panel: true }))
      mount('settings.section.icon', nav, Icon)
    }

    return { inject: ['slots', 'locale', 'remote', 'configForms'], apply }
  },
});
