import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

function countMergeStyleCalls(output: string): number {
  return (output.match(/_mergeStyle\s*\(/g) ?? []).length
}

function countRuntimeImports(output: string): number {
  return (output.match(/@liyang8246\/solid-attr-forward\/runtime/g) ?? []).length
}

// Mega real-world stress tests: large (30-60 line) dashboard widget
// components. Each is a realistic SolidJS widget exercising createSignal,
// createMemo, createStore, <For> iteration callbacks, ternary state branches,
// complex dynamic classes (template literals + ternaries) and computed
// style objects.
//
// The plugin visits EVERY function node (FunctionDeclaration,
// FunctionExpression, ArrowFunctionExpression). A <For> render callback such
// as `(point) => <span />` is an ArrowFunctionExpression whose body is a
// JSXElement, so its root IS forwarded using its own param name
// (e.g. `point.class` / `point.style`). Helper arrows that return non-JSX
// (a CallExpression, member access, ternary of strings, template literal,
// number) collect zero roots and are skipped. Functions with a block body
// are only inspected via their trailing `return` statements — early returns
// inside `if` blocks are not examined.
//
// For each forwarded DOM root the plugin emits exactly one `_mergeClass(`
// call and one `_mergeStyle(` call, so:
//   countMergeClassCalls === countMergeStyleCalls === number of forwarded
//                                                       roots.
// The runtime import (`@liyang8246/solid-attr-forward/runtime`) is injected
// exactly once at Program.exit, as long as at least one root was forwarded.
// Nested child elements (anything that is NOT a root) keep their class/style
// as plain string literals or untouched expressions — they are never wrapped.

const STAT_CARD = `function StatCard(props) {
  const [value, setValue] = createSignal(props.initialValue ?? 0)
  const [animating, setAnimating] = createSignal(false)
  const trend = () => props.trend ?? 0
  const trendUp = () => trend() >= 0
  const trendClass = () => trendUp() ? 'stat-card--up' : 'stat-card--down'
  const deltaText = () => \`\${trendUp() ? '+' : ''}\${trend()}%\`
  const displayValue = createMemo(() => {
    const decimals = props.decimals ?? 0
    return value().toFixed(decimals)
  })
  const sparkData = createMemo(() => props.sparkline ?? [])
  const animate = () => {
    setAnimating(true)
    setTimeout(() => setAnimating(false), 300)
  }
  return (
    <div class={\`stat-card \${trendClass()} \${animating() ? 'stat-card--animating' : ''}\`} style={{ padding: '16px', borderRadius: '8px' }} onClick={animate}>
      <div class="stat-card__header">
        <span class="stat-card__label">{props.label}</span>
        <span class={\`stat-card__icon stat-card__icon--\${props.variant ?? 'default'}\`} />
      </div>
      <div class="stat-card__value">{displayValue()}</div>
      <div class="stat-card__trend">
        <span class={trendUp() ? 'stat-card__arrow stat-card__arrow--up' : 'stat-card__arrow stat-card__arrow--down'}>
          {trendUp() ? '\u2191' : '\u2193'}
        </span>
        <span class="stat-card__delta">{deltaText()}</span>
      </div>
      <div class="stat-card__sparkline">
        <For each={sparkData()}>
          {(point) => <span class="stat-card__spark" style={{ height: \`\${point * 4}px\` }} />}
        </For>
      </div>
    </div>
  )
}`

const CHART_CONTAINER = `function ChartContainer(props) {
  const [data, setData] = createSignal(props.data ?? [])
  const [status, setStatus] = createSignal(props.status ?? 'loading')
  const [hoverIndex, setHoverIndex] = createSignal(null)
  const maxValue = createMemo(() => Math.max(...data().map(d => d.value), 1))
  const barHeight = (val) => \`\${(val / maxValue()) * 100}%\`
  const isHovered = (i) => hoverIndex() === i
  const statusClass = () => \`chart-container chart-container--\${status()}\`
  return (
    <div class={statusClass()} style={{ height: props.height ?? '200px', position: 'relative' }}>
      {status() === 'loading'
        ? <div class="chart-container__loader">Loading chart...</div>
        : status() === 'error'
          ? <div class="chart-container__error">{props.error ?? 'Failed to load'}</div>
          : (
            <div class="chart-container__body">
              <For each={data()}>
                {(point, i) => (
                  <div
                    class={isHovered(i()) ? 'chart-container__bar chart-container__bar--hover' : 'chart-container__bar'}
                    style={{ height: barHeight(point.value) }}
                    onMouseEnter={() => setHoverIndex(i())}
                    onMouseLeave={() => setHoverIndex(null)}
                  >
                    <span class="chart-container__bar-label">{point.label}</span>
                    <span class="chart-container__bar-value">{point.value}</span>
                  </div>
                )}
              </For>
            </div>
          )}
    </div>
  )
}`

const ACTIVITY_FEED = `function ActivityFeed(props) {
  const [filter, setFilter] = createSignal('all')
  const activities = createMemo(() => {
    const all = props.activities ?? []
    const f = filter()
    if (f === 'all') return all
    return all.filter(a => a.type === f)
  })
  const formatTime = (ts) => {
    const date = new Date(ts)
    const now = Date.now()
    const diff = now - ts
    if (diff < 60000) return 'just now'
    if (diff < 3600000) return \`\${Math.floor(diff / 60000)}m ago\`
    return date.toLocaleString()
  }
  const typeIcon = (type) => {
    if (type === 'comment') return '\u{1F4AC}'
    if (type === 'like') return '\u2764'
    if (type === 'share') return '\u2197'
    return '\u2022'
  }
  return (
    <ul class="activity-feed" style={{ listStyle: 'none', padding: '0' }}>
      <For each={activities()}>
        {(activity) => (
          <li class={activity.unread ? 'activity-feed__item activity-feed__item--unread' : 'activity-feed__item'}>
            <span class="activity-feed__icon">{typeIcon(activity.type)}</span>
            <span class="activity-feed__avatar">{activity.user}</span>
            <div class="activity-feed__content">
              <span class="activity-feed__text">{activity.text}</span>
              <span class="activity-feed__meta">{formatTime(activity.timestamp)}</span>
            </div>
          </li>
        )}
      </For>
    </ul>
  )
}`

const NOTIFICATION_LIST = `function NotificationList(props) {
  const [notifications, setNotifications] = createStore({ items: props.items ?? [] })
  const unreadCount = createMemo(() => notifications.items.filter(n => !n.read).length)
  const markRead = (id) => setNotifications('items', (items) => items.map(n => n.id === id ? { ...n, read: true } : n))
  const markAllRead = () => setNotifications('items', (items) => items.map(n => ({ ...n, read: true })))
  const removeItem = (id) => setNotifications('items', (items) => items.filter(n => n.id !== id))
  return (
    <div class={\`notification-list \${unreadCount() > 0 ? 'notification-list--has-unread' : ''}\`}>
      <div class="notification-list__header">
        <span class="notification-list__title">{props.title ?? 'Notifications'}</span>
        {unreadCount() > 0 && (
          <button class="notification-list__mark-all" onClick={markAllRead}>Mark all read</button>
        )}
      </div>
      <For each={notifications.items}>
        {(notification) => (
          <div class={notification.read ? 'notification-list__item' : 'notification-list__item notification-list__item--unread'}>
            <img class="notification-list__avatar" src={notification.avatar} alt={notification.user} />
            <div class="notification-list__body">
              <span class="notification-list__user">{notification.user}</span>
              <p class="notification-list__message">{notification.message}</p>
              <span class="notification-list__time">{notification.time}</span>
            </div>
            {!notification.read && (
              <button class="notification-list__mark" onClick={() => markRead(notification.id)}>Mark as read</button>
            )}
            <button class="notification-list__dismiss" onClick={() => removeItem(notification.id)}>\u00D7</button>
          </div>
        )}
      </For>
    </div>
  )
}`

const PROGRESS_BAR = `function ProgressBar(props) {
  const [current, setCurrent] = createSignal(props.value ?? 0)
  const max = () => props.max ?? 100
  const min = () => props.min ?? 0
  const percent = () => Math.min(100, Math.max(0, ((current() - min()) / (max() - min())) * 100))
  const status = () => percent() >= 100 ? 'complete' : percent() >= 50 ? 'high' : 'low'
  const statusClass = () => \`progress-bar--\${status()}\`
  const fillStyle = createMemo(() => ({ width: \`\${percent()}%\`, transition: 'width 0.3s ease' }))
  const trackStyle = createMemo(() => ({ position: 'relative', overflow: 'hidden' }))
  const increment = () => setCurrent(c => Math.min(max(), c + 10))
  const reset = () => setCurrent(min())
  return (
    <div class={\`progress-bar \${statusClass()}\`} style={trackStyle()}>
      <div class="progress-bar__track">
        <div class="progress-bar__fill" style={fillStyle()}>
          <span class="progress-bar__label">{Math.round(percent())}%</span>
        </div>
      </div>
      <div class="progress-bar__controls">
        <button class="progress-bar__btn" onClick={increment}>+10</button>
        <button class="progress-bar__btn" onClick={reset}>Reset</button>
      </div>
    </div>
  )
}`

const TASK_BOARD = `function TaskBoard(props) {
  const [columns, setColumns] = createStore({ items: props.columns ?? [] })
  const [draggedId, setDraggedId] = createSignal(null)
  const isDragging = (id) => draggedId() === id
  const onDragStart = (id) => setDraggedId(id)
  const onDragEnd = () => setDraggedId(null)
  const onDrop = (columnId) => {
    const id = draggedId()
    if (id == null) return
    setColumns('items', (cols) => cols.map(col => {
      const without = (col.cards ?? []).filter(c => c.id !== id)
      return { ...col, cards: col.id === columnId ? [...without, findCard(cols, id)] : without }
    }))
    setDraggedId(null)
  }
  const findCard = (cols, id) => {
    for (const col of cols) {
      const card = (col.cards ?? []).find(c => c.id === id)
      if (card) return card
    }
    return null
  }
  return (
    <div class="task-board" style={{ display: 'flex', gap: '16px' }}>
      <For each={columns.items}>
        {(column) => (
          <section class={isDragging(column.id) ? 'task-board__column task-board__column--drag-over' : 'task-board__column'}>
            <header class="task-board__column-header">
              <h3 class="task-board__column-title">{column.title}</h3>
              <span class="task-board__column-count">{column.cards?.length ?? 0}</span>
            </header>
            <For each={column.cards ?? []}>
              {(card) => (
                <article
                  class={isDragging(card.id) ? 'task-board__card task-board__card--dragging' : 'task-board__card'}
                  draggable={true}
                  onDragStart={() => onDragStart(card.id)}
                  onDragEnd={onDragEnd}
                >
                  <h4 class="task-board__card-title">{card.title}</h4>
                  <p class="task-board__card-desc">{card.description}</p>
                  <span class={\`task-board__card-priority task-board__card-priority--\${card.priority}\`}>{card.priority}</span>
                </article>
              )}
            </For>
          </section>
        )}
      </For>
    </div>
  )
}`

const METRIC_GAUGE = `function MetricGauge(props) {
  const [value, setValue] = createSignal(props.value ?? 0)
  const min = () => props.min ?? 0
  const max = () => props.max ?? 100
  const ratio = () => {
    const range = max() - min()
    return range === 0 ? 0 : Math.min(1, Math.max(0, (value() - min()) / range))
  }
  const angle = () => ratio() * 180 - 90
  const threshold = () => ratio() >= 0.8 ? 'critical' : ratio() >= 0.5 ? 'warning' : 'normal'
  const gaugeClass = () => \`metric-gauge metric-gauge--\${threshold()}\`
  const needleStyle = createMemo(() => ({ transform: \`rotate(\${angle()}deg)\`, transformOrigin: 'bottom center' }))
  const arcStyle = createMemo(() => ({ width: \`\${ratio() * 100}%\` }))
  const increment = (delta) => setValue(v => Math.min(max(), Math.max(min(), v + delta)))
  return (
    <div class={gaugeClass()} style={{ position: 'relative', width: '120px', height: '120px' }}>
      <div class="metric-gauge__dial">
        <div class="metric-gauge__arc metric-gauge__arc--bg" />
        <div class={\`metric-gauge__arc metric-gauge__arc--fill metric-gauge__arc--\${threshold()}\`} style={arcStyle()} />
      </div>
      <div class="metric-gauge__needle" style={needleStyle()} />
      <div class="metric-gauge__readout">
        <span class="metric-gauge__label">{props.label}</span>
        <span class="metric-gauge__value">{value()}</span>
        <span class={\`metric-gauge__unit metric-gauge__unit--\${props.unit ? 'visible' : 'hidden'}\`}>{props.unit}</span>
      </div>
      <div class="metric-gauge__controls">
        <button class="metric-gauge__btn" onClick={() => increment(-10)}>\u2212</button>
        <button class="metric-gauge__btn" onClick={() => increment(10)}>+</button>
      </div>
    </div>
  )
}`

describe('mega real-world dashboard widgets', () => {
  // StatCard root: <div class={template-literal} style={...}>. Plus one <For>
  // sparkline callback root <span>. All helper arrows (trend, trendUp,
  // trendClass, deltaText, displayValue, sparkData, animate) return non-JSX
  // values so they are skipped. The nested <span>/<div> children inside the
  // root keep plain classes. Total = 2 forwarded roots.
  it('forwards the StatCard root div and the sparkline For callback span (2 merges)', () => {
    const output = transform(STAT_CARD)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    // top-level root references props.class / props.style
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // For callback root references its own param name
    expect(output).toContain('point.class')
    expect(output).toContain('point.style')
    // nested child elements keep plain string classes (not wrapped)
    expect(output).toContain('class="stat-card__label"')
    expect(output).toContain('class="stat-card__value"')
    expect(output).toContain('class="stat-card__delta"')
    // the dynamic template-literal root class is preserved as the merge base
    expect(output).toContain('stat-card--animating')
    expect(output).toContain('stat-card--up')
  })

  // ChartContainer root: <div class={statusClass()} style={...}>. The inline
  // ternary (loading / error / data) lives INSIDE the root div as a child
  // expression, so its branches are NOT roots and keep plain classes. Only
  // the data branch's <For> callback <div> is a forwarded root. Helper
  // arrows (maxValue, barHeight, isHovered, statusClass) return non-JSX.
  // Total = 2 forwarded roots.
  it('forwards only the ChartContainer outer div + bar For callback, leaving inline-ternary branches plain (2 merges)', () => {
    const output = transform(CHART_CONTAINER)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // For callback root uses its own param name
    expect(output).toContain('point.class')
    expect(output).toContain('point.style')
    // inline-ternary branches are children, not roots -> stay plain
    expect(output).toContain('class="chart-container__loader"')
    expect(output).toContain('class="chart-container__error"')
    expect(output).toContain('class="chart-container__body"')
    // nested bar labels are children -> plain
    expect(output).toContain('class="chart-container__bar-label"')
    // dynamic statusClass() root class is preserved as the merge base
    expect(output).toContain('chart-container--')
  })

  // ActivityFeed root: <ul class style>. One <For> item callback root <li>
  // with a dynamic ternary class. Helper arrows (formatTime, typeIcon) have
  // block bodies returning strings — not JSX — so they are skipped. createMemo
  // returns an array. Total = 2 forwarded roots.
  it('forwards the ActivityFeed root ul + item For callback li with dynamic ternary class (2 merges)', () => {
    const output = transform(ACTIVITY_FEED)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // For callback root uses its own param name
    expect(output).toContain('activity.class')
    expect(output).toContain('activity.style')
    // nested children keep plain classes
    expect(output).toContain('class="activity-feed__icon"')
    expect(output).toContain('class="activity-feed__avatar"')
    expect(output).toContain('class="activity-feed__content"')
    expect(output).toContain('class="activity-feed__text"')
    // the dynamic ternary class on the li root survives inside the merge call
    expect(output).toContain('activity-feed__item--unread')
  })

  // NotificationList root: <div class={template-literal}> (no style attr, so a
  // mergeStyle(null, props.style) is added). One <For> item callback root
  // <div> with a dynamic ternary class. The {cond && <button>} logical
  // children are NOT roots (they are inline JSX children) and keep plain
  // classes. createStore callbacks return arrays/objects — non-JSX. Total = 2
  // forwarded roots.
  it('forwards the NotificationList root div + item For callback, leaving logical-&& buttons plain (2 merges)', () => {
    const output = transform(NOTIFICATION_LIST)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // For callback root uses its own param name
    expect(output).toContain('notification.class')
    expect(output).toContain('notification.style')
    // logical-&& buttons are children, not roots -> plain classes
    expect(output).toContain('class="notification-list__mark-all"')
    expect(output).toContain('class="notification-list__mark"')
    expect(output).toContain('class="notification-list__dismiss"')
    // nested avatar / body children stay plain
    expect(output).toContain('class="notification-list__avatar"')
    expect(output).toContain('class="notification-list__body"')
    // dynamic template-literal root class preserved as merge base
    expect(output).toContain('notification-list--has-unread')
  })

  // ProgressBar root: <div class={template-literal} style={trackStyle()}>.
  // No <For> loops — every nested element (track, fill, label, controls,
  // buttons) is a child and keeps plain classes. All helper arrows
  // (max, min, percent, status, statusClass, increment, reset) return
  // non-JSX. createMemo returns objects. Total = 1 forwarded root.
  it('forwards only the ProgressBar root div, leaving all nested children plain (1 merge)', () => {
    const output = transform(PROGRESS_BAR)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // nested children keep plain classes (not wrapped)
    expect(output).toContain('class="progress-bar__track"')
    expect(output).toContain('class="progress-bar__fill"')
    expect(output).toContain('class="progress-bar__label"')
    expect(output).toContain('class="progress-bar__btn"')
    // dynamic template-literal root class preserved as merge base
    expect(output).toContain('progress-bar--')
    // the fill style memo stays as the mergeStyle base (not flattened away)
    expect(output).toContain('fillStyle()')
  })

  // TaskBoard root: <div class style>. Two nested <For> loops: the outer
  // column callback <section> and the inner card callback <article>, both
  // with dynamic ternary classes. The onDrop / findCard helpers have block
  // bodies returning non-JSX (a CallExpression / null). The onDragStart
  // arrow returns a CallExpression. Total = 1 root + 1 section + 1 article
  // = 3 forwarded roots.
  it('forwards the TaskBoard root div + column For section + card For article (3 merges)', () => {
    const output = transform(TASK_BOARD)
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countMergeStyleCalls(output)).toBe(3)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // outer For callback uses column param
    expect(output).toContain('column.class')
    expect(output).toContain('column.style')
    // inner For callback uses card param
    expect(output).toContain('card.class')
    expect(output).toContain('card.style')
    // nested header / title children stay plain
    expect(output).toContain('class="task-board__column-header"')
    expect(output).toContain('class="task-board__column-title"')
    expect(output).toContain('class="task-board__card-title"')
    expect(output).toContain('class="task-board__card-desc"')
    // dynamic ternary classes survive inside the merge call bases
    expect(output).toContain('task-board__column--drag-over')
    expect(output).toContain('task-board__card--dragging')
  })

  // MetricGauge root: <div class={gaugeClass()} style={...}>. No <For> loops;
  // every nested element (dial, arcs, needle, readout, controls, buttons) is
  // a child and keeps plain classes. All helper arrows (min, max, ratio,
  // angle, threshold, gaugeClass, increment) return non-JSX. createMemo
  // returns objects. Total = 1 forwarded root.
  it('forwards only the MetricGauge root div with computed class+style, leaving dial children plain (1 merge)', () => {
    const output = transform(METRIC_GAUGE)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // nested children keep plain classes (not wrapped)
    expect(output).toContain('class="metric-gauge__dial"')
    expect(output).toContain('class="metric-gauge__needle"')
    expect(output).toContain('class="metric-gauge__readout"')
    expect(output).toContain('class="metric-gauge__btn"')
    // the gaugeClass() call is preserved as the mergeClass base
    expect(output).toContain('gaugeClass()')
    // dynamic template-literal classes on nested arcs survive (children, plain)
    expect(output).toContain('metric-gauge__arc--fill')
    // needle/arc style memos preserved as mergeStyle bases
    expect(output).toContain('needleStyle()')
    expect(output).toContain('arcStyle()')
  })
})
