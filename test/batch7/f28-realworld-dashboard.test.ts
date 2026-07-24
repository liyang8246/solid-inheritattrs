import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from '../_helpers'

// Real-world dashboard components: 16 widgets exercising createSignal,
// createMemo, createStore, <For> render callbacks, <Show>-style logical
// children, ternary class expressions, computed style objects, and
// deeply nested DOM trees.
//
// Confirmed plugin behavior: every function with a first identifier param
// (top-level OR nested, including <For> render callbacks) is visited. Each
// forwarded DOM root gets BOTH a _mergeClass( and _mergeStyle( call — even
// when no style attribute exists (mergeStyle(null, <param>.style) injected).
// The reference uses the function's OWN param name: a <For> callback
// (item) => <li/> forwards with item.class / item.style. Helper arrows
// returning non-JSX (strings, numbers, CallExpressions, template literals,
// booleans) collect zero roots and are skipped. Inline ternary / logical
// expressions nested INSIDE a root are children, NOT roots, so they keep
// plain class strings. Lowercase DOM tags nested inside the root (svg,
// circle, input, button) are children and never wrapped.

const STAT_CARD = `function StatCard(props) {
  const [value, setValue] = createSignal(props.value ?? 0)
  const [hovered, setHovered] = createSignal(false)
  const trend = () => props.trend ?? 0
  const trendUp = () => trend() >= 0
  const trendClass = () => trendUp() ? 'stat-card--up' : 'stat-card--down'
  const displayValue = createMemo(() => value().toLocaleString())
  const deltaText = () => \`\${trendUp() ? '+' : ''}\${trend()}%\`
  return (
    <div class={\`stat-card \${trendClass()}\`} style={{ padding: '20px', borderRadius: '12px' }}>
      <div class="stat-card__header">
        <span class="stat-card__label">{props.label}</span>
        <span class="stat-card__value">{displayValue()}</span>
      </div>
      <div class="stat-card__footer">
        <span class={trendUp() ? 'stat-card__arrow stat-card__arrow--up' : 'stat-card__arrow stat-card__arrow--down'}>
          {trendUp() ? '\u2191' : '\u2193'}
        </span>
        <span class="stat-card__delta">{deltaText()}</span>
      </div>
    </div>
  )
}`

const CHART_CONTAINER = `function ChartContainer(props) {
  const [data, setData] = createSignal(props.data ?? [])
  const [hoverIndex, setHoverIndex] = createSignal(null)
  const maxValue = createMemo(() => Math.max(...data().map(d => d.value), 1))
  const barHeight = (val) => \`\${(val / maxValue()) * 100}%\`
  const isHovered = (i) => hoverIndex() === i
  const statusClass = () => \`chart chart--\${props.status ?? 'ready'}\`
  return (
    <div class={statusClass()} style={{ height: props.height ?? '240px', position: 'relative' }}>
      <For each={data()}>
        {(point, i) => (
          <div
            class={isHovered(i()) ? 'chart__bar chart__bar--hover' : 'chart__bar'}
            style={{ height: barHeight(point.value) }}
            onMouseEnter={() => setHoverIndex(i())}
            onMouseLeave={() => setHoverIndex(null)}
          >
            <span class="chart__bar-label">{point.label}</span>
            <span class="chart__bar-value">{point.value}</span>
          </div>
        )}
      </For>
    </div>
  )
}`

const METRIC_WIDGET = `function MetricWidget(props) {
  const [value, setValue] = createSignal(props.value ?? 0)
  const [expanded, setExpanded] = createSignal(false)
  const unit = () => props.unit ?? ''
  const formatted = createMemo(() => \`\${value().toFixed(1)}\${unit()}\`)
  const status = () => value() >= (props.threshold ?? 0) ? 'critical' : 'normal'
  const statusClass = () => \`metric-widget metric-widget--\${status()}\`
  return (
    <article class={statusClass()} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <header class="metric-widget__header">
        <span class="metric-widget__title">{props.title}</span>
        <button class="metric-widget__expand" onClick={() => setExpanded(!expanded())}>
          {expanded() ? '\u2212' : '+'}
        </button>
      </header>
      <div class="metric-widget__body">
        <span class="metric-widget__value">{formatted()}</span>
        <span class="metric-widget__unit">{unit()}</span>
      </div>
    </article>
  )
}`

const PROGRESS_RING = `function ProgressRing(props) {
  const [value, setValue] = createSignal(props.value ?? 0)
  const max = () => props.max ?? 100
  const percent = () => Math.min(100, Math.max(0, (value() / max()) * 100))
  const circumference = () => 2 * Math.PI * 45
  const dashOffset = () => circumference() - (percent() / 100) * circumference()
  const ringClass = () => \`progress-ring progress-ring--\${percent() >= 100 ? 'complete' : 'active'}\`
  const circleStyle = createMemo(() => ({ strokeDashoffset: \`\${dashOffset()}\`, strokeDasharray: \`\${circumference()}\` }))
  return (
    <div class={ringClass()} style={{ position: 'relative', width: '120px', height: '120px' }}>
      <svg class="progress-ring__svg" viewBox="0 0 100 100" style={circleStyle()}>
        <circle class="progress-ring__track" cx="50" cy="50" r="45" fill="none" stroke="#e0e0e0" stroke-width="8" />
        <circle class="progress-ring__fill" cx="50" cy="50" r="45" fill="none" stroke="#3b82f6" stroke-width="8" />
      </svg>
      <div class="progress-ring__label">
        <span class="progress-ring__percent">{Math.round(percent())}%</span>
        <span class="progress-ring__caption">{props.caption ?? 'Progress'}</span>
      </div>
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
    const diff = Date.now() - ts
    if (diff < 60000) return 'just now'
    return \`\${Math.floor(diff / 60000)}m ago\`
  }
  const typeIcon = (type) => type === 'comment' ? '\u{1F4AC}' : type === 'like' ? '\u2764' : '\u2022'
  return (
    <ul class="activity-feed" style={{ listStyle: 'none', padding: '0', margin: '0' }}>
      <For each={activities()}>
        {(activity) => (
          <li class={activity.unread ? 'activity-feed__item activity-feed__item--unread' : 'activity-feed__item'}>
            <span class="activity-feed__icon">{typeIcon(activity.type)}</span>
            <span class="activity-feed__user">{activity.user}</span>
            <span class="activity-feed__text">{activity.text}</span>
            <span class="activity-feed__time">{formatTime(activity.timestamp)}</span>
          </li>
        )}
      </For>
    </ul>
  )
}`

const NOTIFICATION_PANEL = `function NotificationPanel(props) {
  const [items, setItems] = createStore({ list: props.items ?? [] })
  const [isOpen, setIsOpen] = createSignal(props.open ?? false)
  const unreadCount = createMemo(() => items.list.filter(n => !n.read).length)
  const markRead = (id) => setItems('list', (list) => list.map(n => n.id === id ? { ...n, read: true } : n))
  const dismiss = (id) => setItems('list', (list) => list.filter(n => n.id !== id))
  const panelClass = () => \`notification-panel \${isOpen() ? 'notification-panel--open' : 'notification-panel--closed'}\`
  return (
    <div class={panelClass()} style={{ position: 'fixed', top: '16px', right: '16px' }}>
      <header class="notification-panel__header">
        <span class="notification-panel__title">{props.title ?? 'Notifications'}</span>
        <span class="notification-panel__count">{unreadCount()}</span>
        <button class="notification-panel__close" onClick={() => setIsOpen(false)}>\u00D7</button>
      </header>
      <For each={items.list}>
        {(notification) => (
          <div class={notification.read ? 'notification-panel__item' : 'notification-panel__item notification-panel__item--unread'}>
            <span class="notification-panel__user">{notification.user}</span>
            <p class="notification-panel__message">{notification.text}</p>
            <div class="notification-panel__actions">
              {!notification.read && (
                <button class="notification-panel__mark" onClick={() => markRead(notification.id)}>Mark read</button>
              )}
              <button class="notification-panel__dismiss" onClick={() => dismiss(notification.id)}>Dismiss</button>
            </div>
          </div>
        )}
      </For>
    </div>
  )
}`

const USER_PROFILE_CARD = `function UserProfileCard(props) {
  const [isFollowing, setIsFollowing] = createSignal(props.following ?? false)
  const [loading, setLoading] = createSignal(false)
  const initials = createMemo(() => {
    const name = props.name ?? ''
    return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
  })
  const toggleFollow = () => {
    setLoading(true)
    setTimeout(() => { setIsFollowing(!isFollowing()); setLoading(false) }, 500)
  }
  const cardClass = () => \`profile-card \${isFollowing() ? 'profile-card--following' : ''}\`
  return (
    <section class={cardClass()} style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: '320px' }}>
      <div class="profile-card__avatar">
        <span class="profile-card__initials">{initials()}</span>
      </div>
      <div class="profile-card__info">
        <h2 class="profile-card__name">{props.name}</h2>
        <p class="profile-card__bio">{props.bio ?? 'No bio available'}</p>
        <div class="profile-card__stats">
          <span class="profile-card__stat">{props.followers ?? 0} followers</span>
          <span class="profile-card__stat">{props.following ?? 0} following</span>
        </div>
      </div>
      <button class={isFollowing() ? 'profile-card__btn profile-card__btn--active' : 'profile-card__btn'} onClick={toggleFollow} disabled={loading()}>
        {loading() ? '...' : isFollowing() ? 'Following' : 'Follow'}
      </button>
    </section>
  )
}`

const SETTINGS_PANEL = `function SettingsPanel(props) {
  const [settings, setSettings] = createStore({ items: props.settings ?? [] })
  const [activeId, setActiveId] = createSignal(null)
  const toggleSetting = (id) => setSettings('items', (items) => items.map(s => s.id === id ? { ...s, enabled: !s.enabled } : s))
  const isActive = (id) => activeId() === id
  const panelClass = () => \`settings-panel \${props.variant ? \`settings-panel--\${props.variant}\` : ''}\`
  return (
    <div class={panelClass()} style={{ padding: '24px', backgroundColor: '#fff', borderRadius: '8px' }}>
      <header class="settings-panel__header">
        <h3 class="settings-panel__title">{props.title ?? 'Settings'}</h3>
        <span class="settings-panel__subtitle">{props.subtitle ?? 'Configure your preferences'}</span>
      </header>
      <For each={settings.items}>
        {(setting) => (
          <div class={isActive(setting.id) ? 'settings-panel__row settings-panel__row--active' : 'settings-panel__row'}>
            <div class="settings-panel__row-info">
              <span class="settings-panel__row-label">{setting.label}</span>
              <span class="settings-panel__row-desc">{setting.description}</span>
            </div>
            <button
              class={setting.enabled ? 'settings-panel__toggle settings-panel__toggle--on' : 'settings-panel__toggle'}
              onClick={() => toggleSetting(setting.id)}
            >
              <span class="settings-panel__toggle-knob" />
            </button>
          </div>
        )}
      </For>
    </div>
  )
}`

const TIMELINE = `function Timeline(props) {
  const [events, setEvents] = createSignal(props.events ?? [])
  const [selected, setSelected] = createSignal(null)
  const isSelected = (id) => selected() === id
  const formatDate = (ts) => new Date(ts).toLocaleDateString()
  const formatTime = (ts) => new Date(ts).toLocaleTimeString()
  const eventType = (type) => \`timeline__item--\${type}\`
  return (
    <ol class="timeline" style={{ listStyle: 'none', padding: '0', margin: '0', position: 'relative' }}>
      <For each={events()}>
        {(event) => (
          <li class={isSelected(event.id) ? \`timeline__item timeline__item--selected \${eventType(event.type)}\` : \`timeline__item \${eventType(event.type)}\`}>
            <span class="timeline__dot" />
            <div class="timeline__content">
              <span class="timeline__date">{formatDate(event.timestamp)}</span>
              <span class="timeline__time">{formatTime(event.timestamp)}</span>
              <h4 class="timeline__title">{event.title}</h4>
              <p class="timeline__description">{event.description}</p>
            </div>
          </li>
        )}
      </For>
    </ol>
  )
}`

const CALENDAR_WIDGET = `function CalendarWidget(props) {
  const [viewDate, setViewDate] = createSignal(props.initialDate ?? new Date())
  const [selectedDate, setSelectedDate] = createSignal(null)
  const monthName = () => viewDate().toLocaleString('default', { month: 'long', year: 'numeric' })
  const daysInMonth = () => new Date(viewDate().getFullYear(), viewDate().getMonth() + 1, 0).getDate()
  const firstDay = () => new Date(viewDate().getFullYear(), viewDate().getMonth(), 1).getDay()
  const days = createMemo(() => {
    const total = daysInMonth()
    const offset = firstDay()
    const cells = []
    for (let i = 0; i < offset; i++) cells.push(null)
    for (let d = 1; d <= total; d++) cells.push(d)
    return cells
  })
  const isSelected = (day) => selectedDate() === day
  const cellClass = (day) => day == null ? 'calendar__cell calendar__cell--empty' : isSelected(day) ? 'calendar__cell calendar__cell--selected' : 'calendar__cell'
  const prevMonth = () => setViewDate(new Date(viewDate().getFullYear(), viewDate().getMonth() - 1, 1))
  const nextMonth = () => setViewDate(new Date(viewDate().getFullYear(), viewDate().getMonth() + 1, 1))
  return (
    <div class="calendar" style={{ display: 'inline-block', padding: '16px', border: '1px solid #ddd', borderRadius: '8px' }}>
      <header class="calendar__header">
        <button class="calendar__nav" onClick={prevMonth}>\u2039</button>
        <span class="calendar__month">{monthName()}</span>
        <button class="calendar__nav" onClick={nextMonth}>\u203A</button>
      </header>
      <div class="calendar__grid">
        <For each={days()}>
          {(day) => (
            <div class={cellClass(day)}>
              {day != null && <span class="calendar__day">{day}</span>}
            </div>
          )}
        </For>
      </div>
    </div>
  )
}`

const WEATHER_WIDGET = `function WeatherWidget(props) {
  const [unit, setUnit] = createSignal(props.unit ?? 'C')
  const temp = () => props.temperature ?? 0
  const displayTemp = () => unit() === 'C' ? temp() : Math.round(temp() * 9 / 5 + 32)
  const unitLabel = () => unit() === 'C' ? '\u00B0C' : '\u00B0F'
  const condition = () => props.condition ?? 'clear'
  const conditionIcon = () => {
    const c = condition()
    if (c === 'sunny') return '\u2600'
    if (c === 'rainy') return '\u{1F327}'
    if (c === 'cloudy') return '\u2601'
    return '\u{1F324}'
  }
  const toggleUnit = () => setUnit(u => u === 'C' ? 'F' : 'C')
  const widgetClass = () => \`weather weather--\${condition()}\`
  return (
    <div class={widgetClass()} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', borderRadius: '12px' }}>
      <span class="weather__icon">{conditionIcon()}</span>
      <div class="weather__info">
        <span class="weather__temp">{displayTemp()}{unitLabel()}</span>
        <span class="weather__condition">{condition()}</span>
        <span class="weather__location">{props.location ?? 'Unknown'}</span>
      </div>
      <button class="weather__unit-toggle" onClick={toggleUnit}>
        Switch to \u00B0{unit() === 'C' ? 'F' : 'C'}
      </button>
    </div>
  )
}`

const TODO_LIST = `function TodoList(props) {
  const [todos, setTodos] = createStore({ items: props.todos ?? [] })
  const [input, setInput] = createSignal('')
  const [filter, setFilter] = createSignal('all')
  const filtered = createMemo(() => {
    const f = filter()
    if (f === 'active') return todos.items.filter(t => !t.done)
    if (f === 'done') return todos.items.filter(t => t.done)
    return todos.items
  })
  const addTodo = () => {
    const text = input().trim()
    if (!text) return
    setTodos('items', (items) => [...items, { id: Date.now(), text, done: false }])
    setInput('')
  }
  const toggle = (id) => setTodos('items', (items) => items.map(t => t.id === id ? { ...t, done: !t.done } : t))
  const remove = (id) => setTodos('items', (items) => items.filter(t => t.id !== id))
  const remaining = createMemo(() => todos.items.filter(t => !t.done).length)
  return (
    <div class="todo-list" style={{ maxWidth: '480px', margin: '0 auto' }}>
      <header class="todo-list__header">
        <input class="todo-list__input" value={input()} onInput={(e) => setInput(e.currentTarget.value)} />
        <button class="todo-list__add" onClick={addTodo}>Add</button>
      </header>
      <div class="todo-list__filters">
        <button class={filter() === 'all' ? 'todo-list__filter todo-list__filter--active' : 'todo-list__filter'} onClick={() => setFilter('all')}>All</button>
        <button class={filter() === 'active' ? 'todo-list__filter todo-list__filter--active' : 'todo-list__filter'} onClick={() => setFilter('active')}>Active</button>
        <button class={filter() === 'done' ? 'todo-list__filter todo-list__filter--active' : 'todo-list__filter'} onClick={() => setFilter('done')}>Done</button>
      </div>
      <ul class="todo-list__items">
        <For each={filtered()}>
          {(todo) => (
            <li class={todo.done ? 'todo-list__item todo-list__item--done' : 'todo-list__item'}>
              <input class="todo-list__checkbox" type="checkbox" checked={todo.done} onChange={() => toggle(todo.id)} />
              <span class="todo-list__text">{todo.text}</span>
              <button class="todo-list__remove" onClick={() => remove(todo.id)}>\u00D7</button>
            </li>
          )}
        </For>
      </ul>
      <footer class="todo-list__footer">
        <span class="todo-list__count">{remaining()} remaining</span>
      </footer>
    </div>
  )
}`

const KANBAN_BOARD = `function KanbanBoard(props) {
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
      return { ...col, cards: col.id === columnId ? [...without, draggedCard(cols, id)] : without }
    }))
    setDraggedId(null)
  }
  const draggedCard = (cols, id) => {
    for (const col of cols) {
      const card = (col.cards ?? []).find(c => c.id === id)
      if (card) return card
    }
    return null
  }
  return (
    <div class="kanban-board" style={{ display: 'flex', gap: '16px', overflowX: 'auto' }}>
      <For each={columns.items}>
        {(column) => (
          <section class={isDragging(column.id) ? 'kanban-board__column kanban-board__column--drag-over' : 'kanban-board__column'}>
            <header class="kanban-board__column-header">
              <h3 class="kanban-board__column-title">{column.title}</h3>
              <span class="kanban-board__column-count">{column.cards?.length ?? 0}</span>
            </header>
            <For each={column.cards ?? []}>
              {(card) => (
                <article
                  class={isDragging(card.id) ? 'kanban-board__card kanban-board__card--dragging' : 'kanban-board__card'}
                  draggable={true}
                  onDragStart={() => onDragStart(card.id)}
                  onDragEnd={onDragEnd}
                >
                  <h4 class="kanban-board__card-title">{card.title}</h4>
                  <span class={\`kanban-board__card-priority kanban-board__card-priority--\${card.priority}\`}>{card.priority}</span>
                </article>
              )}
            </For>
          </section>
        )}
      </For>
    </div>
  )
}`

const TASK_CARD = `function TaskCard(props) {
  const [expanded, setExpanded] = createSignal(false)
  const [completed, setCompleted] = createSignal(props.completed ?? false)
  const [assignees] = createStore({ list: props.assignees ?? [] })
  const dueDate = createMemo(() => props.dueDate ? new Date(props.dueDate).toLocaleDateString() : 'No due date')
  const overdue = createMemo(() => props.dueDate ? new Date(props.dueDate) < new Date() : false)
  const priorityLabel = () => props.priority ? props.priority.toUpperCase() : 'NORMAL'
  const cardClass = () => \`task-card task-card--\${props.priority ?? 'normal'} \${completed() ? 'task-card--done' : ''} \${overdue() ? 'task-card--overdue' : ''}\`
  const toggleComplete = () => setCompleted(!completed())
  return (
    <article class={cardClass()} style={{ padding: '16px', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
      <header class="task-card__header">
        <input class="task-card__checkbox" type="checkbox" checked={completed()} onChange={toggleComplete} />
        <h3 class="task-card__title">{props.title ?? 'Untitled task'}</h3>
        <span class={\`task-card__priority task-card__priority--\${props.priority ?? 'normal'}\`}>{priorityLabel()}</span>
      </header>
      <p class="task-card__description">{props.description ?? ''}</p>
      <footer class="task-card__footer">
        <span class="task-card__due">{dueDate()}</span>
        <div class="task-card__assignees">
          <For each={assignees.list}>
            {(assignee) => (
              <span class="task-card__assignee" title={assignee.name}>
                {assignee.initials ?? assignee.name.slice(0, 2).toUpperCase()}
              </span>
            )}
          </For>
        </div>
        <button class="task-card__expand" onClick={() => setExpanded(!expanded())}>
          {expanded() ? 'Show less' : 'Show more'}
        </button>
      </footer>
    </article>
  )
}`

const STATUS_BADGE = `function StatusBadge(props) {
  const [count, setCount] = createSignal(props.count ?? 0)
  const status = () => props.status ?? 'default'
  const variant = () => {
    const s = status()
    if (s === 'success') return 'status-badge--success'
    if (s === 'warning') return 'status-badge--warning'
    if (s === 'error') return 'status-badge--error'
    return 'status-badge--default'
  }
  const dotClass = () => \`status-badge__dot status-badge__dot--\${status()}\`
  const label = () => props.label ?? status()
  const showCount = () => count() > 0
  return (
    <span class={\`status-badge \${variant()}\`} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
      <span class={dotClass()} style={{ width: '8px', height: '8px', borderRadius: '50%' }} />
      <span class="status-badge__label">{label()}</span>
      {showCount() && (
        <span class="status-badge__count">{count()}</span>
      )}
    </span>
  )
}`

const GAUGE_METER = `function GaugeMeter(props) {
  const [value, setValue] = createSignal(props.value ?? 0)
  const min = () => props.min ?? 0
  const max = () => props.max ?? 100
  const range = () => max() - min()
  const ratio = () => range() === 0 ? 0 : Math.min(1, Math.max(0, (value() - min()) / range()))
  const angle = () => ratio() * 180 - 90
  const threshold = () => ratio() >= 0.9 ? 'critical' : ratio() >= 0.7 ? 'warning' : 'normal'
  const gaugeClass = () => \`gauge-meter gauge-meter--\${threshold()}\`
  const needleStyle = createMemo(() => ({ transform: \`rotate(\${angle()}deg)\`, transformOrigin: 'bottom center', transition: 'transform 0.3s ease' }))
  const ticks = createMemo(() => {
    const arr = []
    for (let i = 0; i <= 10; i++) arr.push(i * 10)
    return arr
  })
  const increment = (delta) => setValue(v => Math.min(max(), Math.max(min(), v + delta)))
  return (
    <div class={gaugeClass()} style={{ position: 'relative', width: '160px', height: '100px', overflow: 'hidden' }}>
      <div class="gauge-meter__dial">
        <For each={ticks()}>
          {(tick) => (
            <span class="gauge-meter__tick" style={{ transform: \`rotate(\${(tick / 10) * 18 - 90}deg)\` }} />
          )}
        </For>
      </div>
      <div class="gauge-meter__needle" style={needleStyle()} />
      <div class="gauge-meter__readout">
        <span class="gauge-meter__value">{value()}</span>
        <span class="gauge-meter__label">{props.label ?? ''}</span>
      </div>
      <div class="gauge-meter__controls">
        <button class="gauge-meter__btn" onClick={() => increment(-5)}>\u2212</button>
        <button class="gauge-meter__btn" onClick={() => increment(5)}>+</button>
      </div>
    </div>
  )
}`

describe('real-world dashboard components', () => {
  // --- StatCard (1 forwarded root: the outer div; no <For>) ---
  it('forwards the StatCard root div with one mergeClass + one mergeStyle (1 merge)', () => {
    const output = transform(STAT_CARD)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    // nested children keep plain string classes (never wrapped)
    expect(output).toContain('class="stat-card__header"')
    expect(output).toContain('class="stat-card__label"')
    expect(output).toContain('class="stat-card__value"')
    expect(output).toContain('class="stat-card__delta"')
    // dynamic template-literal root class survives as the mergeClass base
    expect(output).toContain('stat-card--up')
    expect(output).toContain('stat-card--down')
  })

  it('leaves StatCard helper arrows (trend, trendClass, deltaText) without extra merges and keeps nested arrow span plain', () => {
    const output = transform(STAT_CARD)
    // helper arrows return non-JSX (booleans, strings, template literals) -> 0 roots
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    // the nested ternary-class arrow span is a child, NOT a root -> plain class
    expect(output).toContain('stat-card__arrow--up')
    expect(output).toContain('stat-card__arrow--down')
    // the root inline style object base is preserved inside the mergeStyle call
    expect(output).toContain('padding')
    expect(output).toContain('20px')
    // deltaText() call survives but is never wrapped in a merge (it's a child text node)
    expect(output).toContain('deltaText()')
  })

  // --- ChartContainer (2 forwarded roots: outer div + For bar callback div) ---
  it('forwards the ChartContainer outer div + bar For callback div (2 merges)', () => {
    const output = transform(CHART_CONTAINER)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // For callback root uses its own param name
    expect(output).toContain('point.class')
    expect(output).toContain('point.style')
    // nested bar children keep plain classes
    expect(output).toContain('class="chart__bar-label"')
    expect(output).toContain('class="chart__bar-value"')
    // statusClass() root base is preserved
    expect(output).toContain('statusClass()')
    expect(output).toContain('chart--')
  })

  it('preserves ChartContainer bar callback dynamic ternary class and leaves helper arrows without merges', () => {
    const output = transform(CHART_CONTAINER)
    // the For callback root dynamic ternary class survives as the merge base
    expect(output).toContain('chart__bar--hover')
    expect(output).toContain('point.value')
    // helper arrows (maxValue, barHeight, isHovered) return non-JSX -> 0 extra roots
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    // the onMouseEnter / onMouseLeave arrows return CallExpressions -> skipped
    expect(output).toContain('setHoverIndex')
    // barHeight() call inside the nested style is preserved (child style, not wrapped)
    expect(output).toContain('barHeight(')
  })

  // --- MetricWidget (1 forwarded root: the outer article; no <For>) ---
  it('forwards the MetricWidget root article with one mergeClass + one mergeStyle (1 merge)', () => {
    const output = transform(METRIC_WIDGET)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    // nested children keep plain classes
    expect(output).toContain('class="metric-widget__header"')
    expect(output).toContain('class="metric-widget__title"')
    expect(output).toContain('class="metric-widget__body"')
    expect(output).toContain('class="metric-widget__value"')
    // statusClass() root base preserved
    expect(output).toContain('statusClass()')
    expect(output).toContain('metric-widget--')
  })

  it('keeps MetricWidget nested expand button + unit span plain and leaves helper arrows without merges', () => {
    const output = transform(METRIC_WIDGET)
    // only the root article is forwarded -> exactly 1 merge each
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    // the expand button is a child -> plain class, referencing a ternary text child
    expect(output).toContain('class="metric-widget__expand"')
    expect(output).toContain('setExpanded')
    // unit() helper returns a string -> not a root
    expect(output).toContain('unit()')
    // formatted() createMemo returns a string -> not a root
    expect(output).toContain('formatted()')
  })

  // --- ProgressRing (1 forwarded root: the outer div; svg/circle are children) ---
  it('forwards the ProgressRing root div only, leaving nested svg + circles plain (1 merge)', () => {
    const output = transform(PROGRESS_RING)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    // svg is lowercase DOM but a CHILD -> plain class, never wrapped
    expect(output).toContain('class="progress-ring__svg"')
    expect(output).toContain('class="progress-ring__track"')
    expect(output).toContain('class="progress-ring__fill"')
    // nested label children stay plain
    expect(output).toContain('class="progress-ring__percent"')
    expect(output).toContain('class="progress-ring__caption"')
    // ringClass() root base preserved
    expect(output).toContain('ringClass()')
  })

  it('preserves ProgressRing circleStyle() as the mergeStyle base and leaves helper arrows without merges', () => {
    const output = transform(PROGRESS_RING)
    // only the root div is forwarded
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    // the svg child's style={circleStyle()} is a CHILD style -> stays plain, not wrapped
    expect(output).toContain('circleStyle()')
    // circumference / dashOffset helpers return numbers -> 0 roots
    expect(output).toContain('circumference()')
    expect(output).toContain('dashOffset()')
    // dynamic template-literal root class prefix survives as the merge base
    expect(output).toContain('progress-ring--')
  })

  // --- ActivityFeed (2 forwarded roots: root ul + For item callback li) ---
  it('forwards the ActivityFeed root ul + item For callback li (2 merges)', () => {
    const output = transform(ACTIVITY_FEED)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // For callback root uses its own param name
    expect(output).toContain('activity.class')
    expect(output).toContain('activity.style')
    // nested children keep plain classes
    expect(output).toContain('class="activity-feed__icon"')
    expect(output).toContain('class="activity-feed__user"')
    expect(output).toContain('class="activity-feed__text"')
    expect(output).toContain('class="activity-feed__time"')
    // dynamic ternary class on the li root survives inside the merge call
    expect(output).toContain('activity-feed__item--unread')
  })

  it('leaves ActivityFeed helper arrows (formatTime, typeIcon) without merges and keeps root ul style base', () => {
    const output = transform(ACTIVITY_FEED)
    // helper arrows have block bodies returning strings / return ternaries of strings -> 0 roots
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    // formatTime / typeIcon calls survive as child text content, never wrapped
    expect(output).toContain('formatTime(')
    expect(output).toContain('typeIcon(')
    // root ul inline style object base preserved inside mergeStyle
    expect(output).toContain('listStyle')
    expect(output).toContain('padding')
    // filter() call survives (createMemo returns array, not JSX)
    expect(output).toContain('filter()')
  })

  // --- NotificationPanel (2 forwarded roots: root div + For item callback div) ---
  it('forwards the NotificationPanel root div + item For callback div, leaving logical-&& buttons plain (2 merges)', () => {
    const output = transform(NOTIFICATION_PANEL)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // For callback root uses its own param name
    expect(output).toContain('notification.class')
    expect(output).toContain('notification.style')
    // the {cond && <button>} logical children are inline JSX, NOT roots -> plain
    expect(output).toContain('class="notification-panel__mark"')
    expect(output).toContain('class="notification-panel__dismiss"')
    // header children stay plain
    expect(output).toContain('class="notification-panel__title"')
    expect(output).toContain('class="notification-panel__count"')
    // dynamic template-literal root class preserved as merge base
    expect(output).toContain('notification-panel--open')
    expect(output).toContain('notification-panel--closed')
  })

  it('leaves NotificationPanel helper arrows (markRead, dismiss) without merges and preserves panelClass() base', () => {
    const output = transform(NOTIFICATION_PANEL)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    // markRead / dismiss arrows return CallExpressions -> 0 roots
    expect(output).toContain('markRead(')
    expect(output).toContain('dismiss(')
    // panelClass() root base preserved inside the mergeClass call
    expect(output).toContain('panelClass()')
    // unreadCount createMemo returns a number -> not a root
    expect(output).toContain('unreadCount()')
    // nested message paragraph stays plain
    expect(output).toContain('class="notification-panel__message"')
  })

  // --- UserProfileCard (1 forwarded root: the outer section; no <For>) ---
  it('forwards the UserProfileCard root section with one mergeClass + one mergeStyle (1 merge)', () => {
    const output = transform(USER_PROFILE_CARD)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    // nested children keep plain classes
    expect(output).toContain('class="profile-card__avatar"')
    expect(output).toContain('class="profile-card__initials"')
    expect(output).toContain('class="profile-card__name"')
    expect(output).toContain('class="profile-card__bio"')
    expect(output).toContain('class="profile-card__stats"')
    // cardClass() root base preserved
    expect(output).toContain('cardClass()')
    expect(output).toContain('profile-card--following')
  })

  it('keeps UserProfileCard follow button (dynamic ternary class) plain and leaves helper arrows without merges', () => {
    const output = transform(USER_PROFILE_CARD)
    // only the root section is forwarded
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    // the follow button is a child with a dynamic ternary class -> stays plain, not wrapped
    expect(output).toContain('profile-card__btn--active')
    expect(output).toContain('toggleFollow')
    // initials createMemo returns a string -> not a root
    expect(output).toContain('initials()')
    // the disabled attribute is preserved untouched on the child button
    expect(output).toContain('disabled')
    expect(output).toContain('loading()')
  })

  // --- SettingsPanel (2 forwarded roots: root div + For row callback div) ---
  it('forwards the SettingsPanel root div + row For callback div (2 merges)', () => {
    const output = transform(SETTINGS_PANEL)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // For callback root uses its own param name
    expect(output).toContain('setting.class')
    expect(output).toContain('setting.style')
    // nested children keep plain classes
    expect(output).toContain('class="settings-panel__header"')
    expect(output).toContain('class="settings-panel__title"')
    expect(output).toContain('class="settings-panel__row-info"')
    expect(output).toContain('class="settings-panel__row-label"')
    // dynamic ternary class on the row root survives
    expect(output).toContain('settings-panel__row--active')
    // panelClass() root base preserved
    expect(output).toContain('panelClass()')
  })

  it('keeps SettingsPanel toggle button (dynamic ternary class) plain and leaves helper arrows without merges', () => {
    const output = transform(SETTINGS_PANEL)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    // the toggle button is a child with a dynamic ternary class -> plain, not wrapped
    expect(output).toContain('settings-panel__toggle--on')
    expect(output).toContain('class="settings-panel__toggle-knob"')
    // toggleSetting / isActive helpers return non-JSX -> 0 roots
    expect(output).toContain('toggleSetting(')
    expect(output).toContain('isActive(')
    // nested subtitle stays plain
    expect(output).toContain('class="settings-panel__subtitle"')
  })

  // --- Timeline (2 forwarded roots: root ol + For item callback li) ---
  it('forwards the Timeline root ol + item For callback li (2 merges)', () => {
    const output = transform(TIMELINE)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // For callback root uses its own param name
    expect(output).toContain('event.class')
    expect(output).toContain('event.style')
    // nested children keep plain classes
    expect(output).toContain('class="timeline__dot"')
    expect(output).toContain('class="timeline__content"')
    expect(output).toContain('class="timeline__date"')
    expect(output).toContain('class="timeline__time"')
    expect(output).toContain('class="timeline__title"')
    // dynamic template-literal class on the li root survives
    expect(output).toContain('timeline__item--selected')
  })

  it('leaves Timeline helper arrows (formatDate, formatTime, eventType) without merges and keeps nested description plain', () => {
    const output = transform(TIMELINE)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    // formatDate / formatTime / eventType helpers return strings -> 0 roots
    expect(output).toContain('formatDate(')
    expect(output).toContain('formatTime(')
    expect(output).toContain('eventType(')
    // isSelected helper returns a boolean -> not a root
    expect(output).toContain('isSelected(')
    // nested description paragraph stays plain
    expect(output).toContain('class="timeline__description"')
    // root ol inline style base preserved
    expect(output).toContain('listStyle')
  })

  // --- CalendarWidget (2 forwarded roots: root div + For cell callback div) ---
  it('forwards the CalendarWidget root div + cell For callback div (2 merges)', () => {
    const output = transform(CALENDAR_WIDGET)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // For callback root uses its own param name
    expect(output).toContain('day.class')
    expect(output).toContain('day.style')
    // nested children keep plain classes
    expect(output).toContain('class="calendar__header"')
    expect(output).toContain('class="calendar__month"')
    expect(output).toContain('class="calendar__nav"')
    expect(output).toContain('class="calendar__grid"')
    // cellClass(day) call on the For callback root survives as the merge base
    expect(output).toContain('cellClass(')
    expect(output).toContain('calendar__cell--empty')
    expect(output).toContain('calendar__cell--selected')
  })

  it('leaves CalendarWidget logical-&& day span plain and keeps days createMemo without merges', () => {
    const output = transform(CALENDAR_WIDGET)
    // the {day != null && <span>} is a logical child, NOT a root -> plain class
    expect(output).toContain('class="calendar__day"')
    // only root + For callback are forwarded
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    // days createMemo returns an array -> not a root
    expect(output).toContain('days()')
    // prevMonth / nextMonth arrows return CallExpressions -> skipped
    expect(output).toContain('prevMonth')
    expect(output).toContain('nextMonth')
    // monthName() helper returns a string -> not a root
    expect(output).toContain('monthName()')
  })

  // --- WeatherWidget (1 forwarded root: the outer div; no <For>) ---
  it('forwards the WeatherWidget root div with one mergeClass + one mergeStyle (1 merge)', () => {
    const output = transform(WEATHER_WIDGET)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    // nested children keep plain classes
    expect(output).toContain('class="weather__icon"')
    expect(output).toContain('class="weather__info"')
    expect(output).toContain('class="weather__temp"')
    expect(output).toContain('class="weather__condition"')
    expect(output).toContain('class="weather__location"')
    expect(output).toContain('class="weather__unit-toggle"')
    // widgetClass() root base preserved
    expect(output).toContain('widgetClass()')
    expect(output).toContain('weather--')
  })

  it('leaves WeatherWidget conditionIcon block-body helper and toggleUnit arrow without merges', () => {
    const output = transform(WEATHER_WIDGET)
    // conditionIcon has a block body returning strings -> 0 roots
    expect(output).toContain('conditionIcon()')
    // toggleUnit arrow returns a CallExpression -> skipped
    expect(output).toContain('toggleUnit')
    // only the root div is forwarded
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    // displayTemp / unitLabel helpers return non-JSX -> not roots
    expect(output).toContain('displayTemp()')
    expect(output).toContain('unitLabel()')
    // the unit-toggle button child text uses a ternary but stays plain
    expect(output).toContain('Switch to')
  })

  // --- TodoList (2 forwarded roots: root div + For item callback li) ---
  it('forwards the TodoList root div + item For callback li (2 merges)', () => {
    const output = transform(TODO_LIST)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // For callback root uses its own param name
    expect(output).toContain('todo.class')
    expect(output).toContain('todo.style')
    // nested children keep plain classes
    expect(output).toContain('class="todo-list__header"')
    expect(output).toContain('class="todo-list__input"')
    expect(output).toContain('class="todo-list__add"')
    expect(output).toContain('class="todo-list__items"')
    expect(output).toContain('class="todo-list__checkbox"')
    expect(output).toContain('class="todo-list__text"')
    expect(output).toContain('class="todo-list__remove"')
    // dynamic ternary class on the li root survives
    expect(output).toContain('todo-list__item--done')
  })

  it('leaves TodoList onInput arrow + filtered/remaining createMemos without merges and keeps filter buttons plain', () => {
    const output = transform(TODO_LIST)
    // onInput={(e) => setInput(...)} arrow returns a CallExpression -> skipped
    expect(output).toContain('setInput(')
    // filtered / remaining createMemos return array / number -> not roots
    expect(output).toContain('filtered()')
    expect(output).toContain('remaining()')
    // only root + For callback are forwarded
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    // filter buttons are children with dynamic ternary classes -> plain, not wrapped
    expect(output).toContain('todo-list__filter--active')
    expect(output).toContain('class="todo-list__filters"')
    // addTodo arrow has a block body -> not a root
    expect(output).toContain('addTodo')
  })

  // --- KanbanBoard (3 forwarded roots: root div + column For section + card For article) ---
  it('forwards the KanbanBoard root div + column For section + card For article (3 merges)', () => {
    const output = transform(KANBAN_BOARD)
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countMergeStyleCalls(output)).toBe(3)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // outer For callback uses column param
    expect(output).toContain('column.class')
    expect(output).toContain('column.style')
    // inner For callback uses card param
    expect(output).toContain('card.class')
    expect(output).toContain('card.style')
    // nested header / title children stay plain
    expect(output).toContain('class="kanban-board__column-header"')
    expect(output).toContain('class="kanban-board__column-title"')
    expect(output).toContain('class="kanban-board__column-count"')
    expect(output).toContain('class="kanban-board__card-title"')
    // dynamic ternary classes survive inside the merge call bases
    expect(output).toContain('kanban-board__column--drag-over')
    expect(output).toContain('kanban-board__card--dragging')
  })

  it('leaves KanbanBoard onDrop / draggedCard helpers without merges and preserves dynamic template-literal priority class', () => {
    const output = transform(KANBAN_BOARD)
    // onDrop / draggedCard have block bodies returning non-JSX -> 0 roots
    expect(output).toContain('onDrop')
    expect(output).toContain('draggedCard(')
    // exactly 3 forwarded roots
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countMergeStyleCalls(output)).toBe(3)
    // the nested card priority span is a CHILD -> dynamic template-literal class plain
    expect(output).toContain('kanban-board__card-priority--')
    // onDragStart / onDragEnd / isDragging helpers return non-JSX -> not roots
    expect(output).toContain('onDragStart(')
    expect(output).toContain('onDragEnd')
    expect(output).toContain('isDragging(')
    // draggable attribute preserved on the card root
    expect(output).toContain('draggable')
  })

  // --- TaskCard (2 forwarded roots: root article + For assignee callback span) ---
  it('forwards the TaskCard root article + assignee For callback span (2 merges)', () => {
    const output = transform(TASK_CARD)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // For callback root uses its own param name
    expect(output).toContain('assignee.class')
    expect(output).toContain('assignee.style')
    // nested children keep plain classes
    expect(output).toContain('class="task-card__header"')
    expect(output).toContain('class="task-card__checkbox"')
    expect(output).toContain('class="task-card__title"')
    expect(output).toContain('class="task-card__description"')
    expect(output).toContain('class="task-card__footer"')
    expect(output).toContain('class="task-card__due"')
    expect(output).toContain('class="task-card__assignees"')
    // cardClass() root base preserved
    expect(output).toContain('cardClass()')
    expect(output).toContain('task-card--done')
    expect(output).toContain('task-card--overdue')
  })

  it('leaves TaskCard dueDate / overdue createMemos without merges and keeps nested priority span plain', () => {
    const output = transform(TASK_CARD)
    // dueDate / overdue createMemos return string / boolean -> not roots
    expect(output).toContain('dueDate()')
    expect(output).toContain('overdue()')
    // priorityLabel helper returns a string -> not a root
    expect(output).toContain('priorityLabel()')
    // only root + For callback are forwarded
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    // nested priority span is a CHILD -> dynamic template-literal class stays plain (not wrapped)
    expect(output).toContain('task-card__priority--')
    expect(output).toContain('task-card__priority task-card__priority--')
    // toggleComplete helper returns a CallExpression -> not a root
    expect(output).toContain('toggleComplete')
    // expand button child stays plain
    expect(output).toContain('class="task-card__expand"')
  })

  // --- StatusBadge (1 forwarded root: the outer span; no <For>) ---
  it('forwards the StatusBadge root span with one mergeClass + one mergeStyle (1 merge)', () => {
    const output = transform(STATUS_BADGE)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    // nested children keep plain classes
    expect(output).toContain('class="status-badge__label"')
    // dynamic template-literal root class survives as the merge base
    expect(output).toContain('status-badge--success')
    expect(output).toContain('status-badge--warning')
    expect(output).toContain('status-badge--error')
    expect(output).toContain('status-badge--default')
  })

  it('leaves StatusBadge logical-&& count span plain and keeps dot child style without merge wrapping', () => {
    const output = transform(STATUS_BADGE)
    // the {showCount() && <span>} is a logical child, NOT a root -> plain class
    expect(output).toContain('class="status-badge__count"')
    // only the root span is forwarded
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    // the dot child has its OWN class (a call) + style object -> stays plain, not wrapped
    expect(output).toContain('status-badge__dot')
    expect(output).toContain('borderRadius')
    // variant() / dotClass() / label() helpers return strings -> not roots
    expect(output).toContain('variant()')
    expect(output).toContain('dotClass()')
    expect(output).toContain('label()')
    // showCount helper returns a boolean -> not a root
    expect(output).toContain('showCount()')
  })

  // --- GaugeMeter (2 forwarded roots: root div + For tick callback span) ---
  it('forwards the GaugeMeter root div + tick For callback span (2 merges)', () => {
    const output = transform(GAUGE_METER)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // For callback root uses its own param name
    expect(output).toContain('tick.class')
    expect(output).toContain('tick.style')
    // nested children keep plain classes
    expect(output).toContain('class="gauge-meter__dial"')
    expect(output).toContain('class="gauge-meter__needle"')
    expect(output).toContain('class="gauge-meter__readout"')
    expect(output).toContain('class="gauge-meter__value"')
    expect(output).toContain('class="gauge-meter__label"')
    expect(output).toContain('class="gauge-meter__btn"')
    // gaugeClass() root base preserved; dynamic template-literal modifier prefix survives
    expect(output).toContain('gaugeClass()')
    expect(output).toContain('gauge-meter--')
  })

  it('leaves GaugeMeter ticks createMemo + increment arrow without merges and preserves needleStyle() base', () => {
    const output = transform(GAUGE_METER)
    // ticks createMemo returns an array -> not a root
    expect(output).toContain('ticks()')
    // increment arrow returns a CallExpression -> skipped
    expect(output).toContain('increment(')
    // only root + For callback are forwarded
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    // needleStyle() is a CHILD style (on the needle div) -> stays plain, not wrapped
    expect(output).toContain('needleStyle()')
    // ratio / angle / threshold helpers return numbers / strings -> not roots
    expect(output).toContain('ratio()')
    expect(output).toContain('angle()')
    expect(output).toContain('threshold()')
    // the controls section child stays plain
    expect(output).toContain('class="gauge-meter__controls"')
  })
})
