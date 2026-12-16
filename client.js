// DSH loads this file directly as a lazy browser module. React comes from the host.
;window.__ModuleLoader__.load({
  id: 'dsh-plugin-advisor',
  factory(require) {
    const { createElement: h, useEffect, useState, useSyncExternalStore } = require('react')
    const id = 'dsh-plugin-advisor'
    const limits = [
      ['maxCallsPerTurn', '每轮调用上限', '次', 1, 10, 2],
      ['timeoutMs', '单次超时', '秒', 1000, 180000, 30000, 1000],
      ['maxTokens', '顾问输出上限', 'tokens', 64, 16384, 2048],
      ['maxAdviceChars', '返回主模型的上限', '字符', 128, 16000, 2400],
      ['maxInputChars', '发送材料上限', '字符', 256, 100000, 12000],
      ['recentMessages', '最近消息上限', '条', 1, 40, 6],
    ]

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
        border-radius: 14px; padding: 13px 16px; margin: 0 0 10px; min-width: 0;
      }
      .dsha .da-row, .dsha .da-actions { display: flex; align-items: center; gap: 10px; }
      .dsha .da-row { justify-content: space-between; }
      .dsha .da-actions { flex-shrink: 0; }
      .dsha .da-label { font-size: 15px; font-weight: 600; }
      .dsha .da-help, .dsha .da-note { font-size: 13px; color: var(--muted); overflow-wrap: anywhere; }
      .dsha .da-help { margin-top: 3px; }
      .dsha .da-note { margin-top: 9px; }
      .dsha .da-error { color: var(--error); }
      .dsha .da-grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 10px 14px; margin-top: 10px; }
      .dsha .da-catalog { grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); align-items: end; }
      .dsha .da-catalog .da-row { align-items: center; min-height: 38px; }
      .dsha label { display: block; min-width: 0; color: var(--ink); font-size: 13px; font-weight: 500; }
      .dsha button, .dsha select, .dsha input { font: inherit; color: var(--ink); margin: 0; }
      .dsha select, .dsha .da-number {
        display: flex; align-items: center; border-radius: 9px; width: 100%; min-width: 0;
        background: var(--surface); border: 1px solid var(--edge); height: 38px;
        margin-top: 5px; padding: 0 10px; font-weight: 400; font-size: 14px;
      }
      .dsha select { text-overflow: ellipsis; cursor: pointer; }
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

    // Keep raw strings while typing. Convert seconds back to whole milliseconds on save.
    function parseNumber(raw, scale) {
      if (typeof raw === 'number') return raw
      const pattern = scale === 1 ? /^\d+$/ : /^\d+(?:\.\d{1,3})?$/
      return pattern.test(raw) ? Math.round(Number(raw) * scale) : NaN
    }

    function apply(ctx) {
      const form = ctx.configForms.get('advisor')
      const subscribe = listener => form.subscribe(listener)
      const snapshot = () => form.getSnapshot()

      function Page({ panel = false }) {
        const live = useSyncExternalStore(subscribe, snapshot)
        const [catalog, refresh] = useCatalog(ctx)
        const [draft, setDraft] = useState(null)
        const [status, setStatus] = useState('')
        if (live.status !== 'ready' || !live.value) {
          return h('div', { role: 'status' }, live.status === 'loading' ? '正在读取设置…' : '当前连接无法读取顾问设置。')
        }

        const base = draft?.base ?? live
        const saving = status === 'saving'
        const conflict = !saving && base.revision !== live.revision
        const locked = saving || !live.writable || conflict
        const data = { ...base.value, ...draft?.edits }
        const provider = catalog.groups.find(group => group.id === data.provider)
        const model = provider?.models.find(item => item.id === data.model)
        const efforts = model?.reasoning?.efforts ?? []
        const unknownEffort = data.reasoningEffort && !efforts.some(e => e.id === data.reasoningEffort)
        const changedRoute = ['enabled', 'provider', 'model', 'reasoningEffort'].some(key => data[key] !== base.value[key])
        const invalidRoute = data.enabled && (!data.provider || !data.model ||
          (changedRoute && (!model || unknownEffort || catalog.loading)))
        const normalized = { ...data }
        const invalid = new Set()
        for (const [key, , , min, max, , scale = 1] of limits) {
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
            missing && h('option', { value, disabled: true }, value + (catalog.loading ? '' : '（目录中未找到）')),
            options.map(option)))
        }
        function numberField([key, title, unit, min, max, , scale = 1]) {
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
            bad && warning(range + (scale === 1 ? '，仅限整数' : '，最多三位小数')))
        }
        function catalogNotice() {
          if (catalog.loading) return null
          if (catalog.failed) return warning('暂时无法读取模型目录。请检查连接后刷新。')
          if (!catalog.groups.length) return warning('未找到提供方，请先在 DSH 模型设置中添加模型。')
          if ((data.provider && !provider) || (data.model && !model) || unknownEffort) {
            return warning('目录中没有当前选项。请检查模型设置，或重新选择。')
          }
          if (provider && !provider.models.length) return warning('此提供方暂无可用模型。')
          if (catalog.partial) return note('部分提供方的目录未能加载。')
          return null
        }
        const feedback = !live.writable ? '当前配置只读' :
          saving ? '正在保存…' :
          conflict ? '配置已在别处更新，请重新载入。' :
          status === 'error' ? '保存失败，请检查连接和配置权限。' :
          invalid.size ? '请检查数值范围' :
          data.enabled && !data.model ? '请选择顾问模型' :
          status === 'saved' ? '已保存，即时生效' :
          changes.length ? '有未保存的更改' : data.enabled ? '顾问已启用' : '顾问已关闭'

        const body = h('div', { className: 'da-body' },
          h('section', { className: 'da-card' },
            toggle('enabled', '启用模型顾问', '允许主模型按需提问或复核草稿。'),
            h('div', { className: 'da-grid da-catalog' },
              select('provider', '提供方', '选择提供方', catalog.groups, { model: '', reasoningEffort: '' }),
              select('model', '顾问模型', provider ? '选择模型' : '请先选择提供方', provider?.models ?? [], { reasoningEffort: '' }),
              select('reasoningEffort', '推理强度', model && !efforts.length ? '由模型决定' : '跟随提供方', efforts, {}),
              h('div', { className: 'da-row' },
                h('div', { className: 'da-help' }, '当前配置下的所有会话共用顾问。'),
                action(catalog.loading ? '读取中…' : '刷新列表', refresh, !!catalog.loading))),
            catalogNotice()),
          h('section', { className: 'da-card' },
            row('调用与用量', action('恢复默认值', () => edit(Object.fromEntries(limits.map(item => [item[0], item[5]]))), locked)),
            h('div', { className: 'da-grid' }, limits.map(numberField)),
            note('咨询和复核共用次数，失败或超时也计数。')),
          h('section', { className: 'da-card' },
            toggle('allowCommands', '允许聊天命令修改配置', '关闭后只允许 /advisor 查询状态。'),
            note('默认不附带聊天历史。要授权最近消息，请在会话内发送 ',
              h('code', null, '/advisor scope recent'), '。更换顾问或关闭命令权限会清除授权。')))

        return h('div', { className: panel ? 'dsha da-panel' : 'dsha' },
          h('style', null, styles), body,
          h('div', { className: 'da-row da-footer' },
            h('span', { role: 'status', className: conflict || status === 'error' || invalid.size ? 'da-error' :
              status === 'saved' ? 'da-ok' : '' }, feedback),
            h('div', { className: 'da-actions' },
              action(conflict ? '重新载入' : '放弃修改', discard, saving || !draft, 'da-secondary'),
              action('保存更改', save, !canSave, 'da-primary'))))
      }

      const nav = { id, order: 18, label: () => '模型顾问' }
      function mount(slot, descriptor, component) {
        ctx.effect(() => ctx.configForms.whileServed(['advisor'], () => ctx.slots.inject(slot, () =>
          ctx.slots.register({ name: slot, ...descriptor }, component))), 'advisor: ' + slot)
      }
      mount('plugins.bundle.config', { key: id }, Page)
      mount('settings.section', nav, () => h(Page, { panel: true }))
      mount('settings.section.icon', nav, Icon)
    }

    return { inject: ['slots', 'remote', 'configForms'], apply }
  },
});
