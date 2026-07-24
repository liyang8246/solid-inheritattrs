import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from './_helpers'

// Each component is a realistic app-level SolidJS component using signals,
// For, Show and event handlers. All nested list callbacks return capitalized
// sub-components (non-DOM roots) so only the top-level DOM root is transformed,
// keeping merge counts deterministic (class=1, style=1) per component.

describe('realworld app components', () => {
  describe('dataTable', () => {
    it('forwards class to table root', () => {
      const output = transform(`
        function DataTable(props) {
          const [sortKey, setSortKey] = createSignal('name')
          return (
            <table class="data-table" onClick={() => setSortKey('age')}>
              <thead><tr><th>Name</th></tr></thead>
              <tbody>
                <For each={props.rows}>{(row) => <TableRow data={row} />}</For>
              </tbody>
            </table>
          )
        }
      `)
      expect(output).toContain('_mergeClass("data-table')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to table root', () => {
      const output = transform(`
        const DataTable = (props) => {
          const [selected, setSelected] = createSignal(null)
          return (
            <table class="data-table" style={{ width: '100%' }}>
              <tbody>
                <For each={props.rows}>{(row) => <TableRow data={row} active={selected() === row.id} />}</For>
              </tbody>
            </table>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("data-table')
    })
  })

  describe('dataGrid', () => {
    it('forwards class to div root', () => {
      const output = transform(`
        function DataGrid(props) {
          const [cols] = createSignal(props.columns)
          return (
            <div class="data-grid">
              <For each={cols()}>{(col) => <GridColumn col={col} />}</For>
            </div>
          )
        }
      `)
      expect(output).toContain('_mergeClass("data-grid')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to div root', () => {
      const output = transform(`
        const DataGrid = (props) => (
          <div class="data-grid" style={{ display: 'grid', gap: '12px' }}>
            <For each={props.columns}>{(col) => <GridColumn col={col} />}</For>
          </div>
        )
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("data-grid')
    })
  })

  describe('formField', () => {
    it('forwards class to div root', () => {
      const output = transform(`
        function FormField(props) {
          const [val, setVal] = createSignal('')
          return (
            <div class="form-field">
              <label>{props.label}</label>
              <input value={val()} onInput={(e) => setVal(e.currentTarget.value)} />
            </div>
          )
        }
      `)
      expect(output).toContain('_mergeClass("form-field')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to div root', () => {
      const output = transform(`
        const FormField = (props) => {
          const [touched, setTouched] = createSignal(false)
          return (
            <div class="form-field" style={{ marginBottom: '16px' }}>
              <label>{props.label}</label>
              <input onFocus={() => setTouched(true)} />
            </div>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("form-field')
    })
  })

  describe('formSection', () => {
    it('forwards class to fieldset root', () => {
      const output = transform(`
        function FormSection(props) {
          const [open, setOpen] = createSignal(true)
          return (
            <fieldset class="form-section">
              <legend onClick={() => setOpen(!open())}>{props.title}</legend>
              <Show when={open()}>{props.children}</Show>
            </fieldset>
          )
        }
      `)
      expect(output).toContain('_mergeClass("form-section')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to fieldset root', () => {
      const output = transform(`
        const FormSection = (props) => (
          <fieldset class="form-section" style={{ border: '1px solid #ccc' }}>
            <legend>{props.title}</legend>
            <For each={props.fields}>{(f) => <FieldRow field={f} />}</For>
          </fieldset>
        )
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("form-section')
    })
  })

  describe('loginForm', () => {
    it('forwards class to form root', () => {
      const output = transform(`
        function LoginForm(props) {
          const [user, setUser] = createSignal('')
          const [pass, setPass] = createSignal('')
          return (
            <form class="login-form" onSubmit={(e) => { e.preventDefault(); props.onLogin(user(), pass()) }}>
              <input value={user()} onInput={(e) => setUser(e.currentTarget.value)} />
              <input type="password" value={pass()} onInput={(e) => setPass(e.currentTarget.value)} />
              <button type="submit">Login</button>
            </form>
          )
        }
      `)
      expect(output).toContain('_mergeClass("login-form')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to form root', () => {
      const output = transform(`
        const LoginForm = (props) => {
          const [loading, setLoading] = createSignal(false)
          return (
            <form class="login-form" style={{ maxWidth: '360px' }} onSubmit={() => setLoading(true)}>
              <FormField name="email" />
              <FormField name="password" />
              <Show when={loading()}><Spinner /></Show>
              <button type="submit">Sign in</button>
            </form>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("login-form')
    })
  })

  describe('searchBar', () => {
    it('forwards class to div root', () => {
      const output = transform(`
        function SearchBar(props) {
          const [q, setQ] = createSignal('')
          return (
            <div class="search-bar">
              <input value={q()} onInput={(e) => setQ(e.currentTarget.value)} placeholder="Search" />
              <button onClick={() => props.onSearch(q())}>Go</button>
            </div>
          )
        }
      `)
      expect(output).toContain('_mergeClass("search-bar')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to div root', () => {
      const output = transform(`
        const SearchBar = (props) => {
          const [focused, setFocused] = createSignal(false)
          return (
            <div class="search-bar" style={{ display: 'flex' }}>
              <input onFocus={() => setFocused(true)} />
              <Show when={focused()}><SearchSuggestions query={props.query} /></Show>
            </div>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("search-bar')
    })
  })

  describe('filterPanel', () => {
    it('forwards class to div root', () => {
      const output = transform(`
        function FilterPanel(props) {
          const [open, setOpen] = createSignal(false)
          return (
            <div class="filter-panel">
              <h3 onClick={() => setOpen(!open())}>Filters</h3>
              <Show when={open()}>
                <For each={props.filters}>{(f) => <FilterChip filter={f} />}</For>
              </Show>
            </div>
          )
        }
      `)
      expect(output).toContain('_mergeClass("filter-panel')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to div root', () => {
      const output = transform(`
        const FilterPanel = (props) => (
          <div class="filter-panel" style={{ padding: '16px' }}>
            <For each={props.groups}>{(g) => <FilterGroup group={g} />}</For>
          </div>
        )
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("filter-panel')
    })
  })

  describe('sidebar', () => {
    it('forwards class to aside root', () => {
      const output = transform(`
        function Sidebar(props) {
          const [collapsed, setCollapsed] = createSignal(false)
          return (
            <aside class="sidebar">
              <button onClick={() => setCollapsed(!collapsed())}>Toggle</button>
              <Show when={!collapsed()}>
                <For each={props.items}>{(i) => <SidebarLink item={i} />}</For>
              </Show>
            </aside>
          )
        }
      `)
      expect(output).toContain('_mergeClass("sidebar')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to aside root', () => {
      const output = transform(`
        const Sidebar = (props) => {
          const [active, setActive] = createSignal('')
          return (
            <aside class="sidebar" style={{ width: '240px' }}>
              <nav>
                <For each={props.items}>{(i) => <SidebarLink item={i} active={active() === i.id} onClick={() => setActive(i.id)} />}</For>
              </nav>
            </aside>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("sidebar')
    })
  })

  describe('navbar', () => {
    it('forwards class to nav root', () => {
      const output = transform(`
        function Navbar(props) {
          const [menuOpen, setMenuOpen] = createSignal(false)
          return (
            <nav class="navbar">
              <button onClick={() => setMenuOpen(!menuOpen())}>Menu</button>
              <Show when={menuOpen()}>
                <For each={props.links}>{(l) => <NavLink link={l} />}</For>
              </Show>
            </nav>
          )
        }
      `)
      expect(output).toContain('_mergeClass("navbar')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to nav root', () => {
      const output = transform(`
        const Navbar = (props) => (
          <nav class="navbar" style={{ position: 'sticky', top: '0' }}>
            <For each={props.links}>{(l) => <NavLink link={l} />}</For>
          </nav>
        )
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("navbar')
    })
  })

  describe('header', () => {
    it('forwards class to header root', () => {
      const output = transform(`
        function Header(props) {
          const [time, setTime] = createSignal(Date.now())
          return (
            <header class="app-header">
              <h1>{props.title}</h1>
              <span>{time()}</span>
            </header>
          )
        }
      `)
      expect(output).toContain('_mergeClass("app-header')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to header root', () => {
      const output = transform(`
        const Header = (props) => {
          const [scrolled, setScrolled] = createSignal(false)
          return (
            <header class="app-header" style={{ height: '64px', display: 'flex' }}>
              <Logo />
              <For each={props.actions}>{(a) => <HeaderAction action={a} />}</For>
            </header>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("app-header')
    })
  })

  describe('footer', () => {
    it('forwards class to footer root', () => {
      const output = transform(`
        function Footer(props) {
          const [year] = createSignal(2024)
          return (
            <footer class="app-footer">
              <p>{year()}</p>
              <For each={props.links}>{(l) => <FooterLink link={l} />}</For>
            </footer>
          )
        }
      `)
      expect(output).toContain('_mergeClass("app-footer')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to footer root', () => {
      const output = transform(`
        const Footer = (props) => (
          <footer class="app-footer" style={{ padding: '24px' }}>
            <For each={props.columns}>{(c) => <FooterColumn col={c} />}</For>
          </footer>
        )
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("app-footer')
    })
  })

  describe('statusBar', () => {
    it('forwards class to div root', () => {
      const output = transform(`
        function StatusBar(props) {
          const [online, setOnline] = createSignal(true)
          return (
            <div class="status-bar">
              <span>{online() ? 'online' : 'offline'}</span>
              <button onClick={() => setOnline(!online())}>Toggle</button>
            </div>
          )
        }
      `)
      expect(output).toContain('_mergeClass("status-bar')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to div root', () => {
      const output = transform(`
        const StatusBar = (props) => {
          const [msg, setMsg] = createSignal('Ready')
          return (
            <div class="status-bar" style={{ background: '#333' }}>
              <Show when={msg()}><StatusMessage text={msg()} /></Show>
              <button onClick={() => setMsg('Done')}>Clear</button>
            </div>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("status-bar')
    })
  })

  describe('toolbar', () => {
    it('forwards class to div root', () => {
      const output = transform(`
        function Toolbar(props) {
          const [active, setActive] = createSignal('select')
          return (
            <div class="toolbar">
              <For each={props.tools}>{(t) => <ToolbarButton tool={t} active={active() === t.id} onClick={() => setActive(t.id)} />}</For>
            </div>
          )
        }
      `)
      expect(output).toContain('_mergeClass("toolbar')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to div root', () => {
      const output = transform(`
        const Toolbar = (props) => (
          <div class="toolbar" style={{ display: 'flex', gap: '4px' }}>
            <For each={props.tools}>{(t) => <ToolbarButton tool={t} />}</For>
          </div>
        )
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("toolbar')
    })
  })

  describe('menuBar', () => {
    it('forwards class to nav root', () => {
      const output = transform(`
        function MenuBar(props) {
          const [open, setOpen] = createSignal(null)
          return (
            <nav class="menu-bar">
              <For each={props.menus}>{(m) => <MenuItem menu={m} open={open() === m.id} onHover={() => setOpen(m.id)} />}</For>
            </nav>
          )
        }
      `)
      expect(output).toContain('_mergeClass("menu-bar')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to nav root', () => {
      const output = transform(`
        const MenuBar = (props) => {
          const [active, setActive] = createSignal('file')
          return (
            <nav class="menu-bar" style={{ borderBottom: '1px solid #eee' }}>
              <For each={props.menus}>{(m) => <MenuItem menu={m} active={active() === m.id} onClick={() => setActive(m.id)} />}</For>
            </nav>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("menu-bar')
    })
  })

  describe('contextMenu', () => {
    it('forwards class to div root', () => {
      const output = transform(`
        function ContextMenu(props) {
          const [visible, setVisible] = createSignal(false)
          return (
            <div class="context-menu">
              <Show when={visible()}>
                <For each={props.items}>{(i) => <ContextItem item={i} />}</For>
              </Show>
            </div>
          )
        }
      `)
      expect(output).toContain('_mergeClass("context-menu')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to div root', () => {
      const output = transform(`
        const ContextMenu = (props) => {
          const [pos, setPos] = createSignal({ x: 0, y: 0 })
          return (
            <div class="context-menu" style={{ position: 'absolute', left: '0px' }}>
              <For each={props.items}>{(i) => <ContextItem item={i} />}</For>
            </div>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("context-menu')
    })
  })

  describe('commandPalette', () => {
    it('forwards class to div root', () => {
      const output = transform(`
        function CommandPalette(props) {
          const [q, setQ] = createSignal('')
          return (
            <div class="command-palette">
              <input value={q()} onInput={(e) => setQ(e.currentTarget.value)} placeholder="Type a command" />
              <Show when={q()}>
                <For each={props.commands}>{(c) => <CommandItem cmd={c} query={q()} />}</For>
              </Show>
            </div>
          )
        }
      `)
      expect(output).toContain('_mergeClass("command-palette')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to div root', () => {
      const output = transform(`
        const CommandPalette = (props) => {
          const [idx, setIdx] = createSignal(0)
          return (
            <div class="command-palette" style={{ minWidth: '400px' }}>
              <input onKeyDown={() => setIdx(idx() + 1)} />
              <For each={props.commands}>{(c) => <CommandItem cmd={c} selected={idx() === 0} />}</For>
            </div>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("command-palette')
    })
  })

  describe('kanbanCard', () => {
    it('forwards class to article root', () => {
      const output = transform(`
        function KanbanCard(props) {
          const [dragging, setDragging] = createSignal(false)
          return (
            <article class="kanban-card" draggable onDragStart={() => setDragging(true)} onDragEnd={() => setDragging(false)}>
              <h4>{props.task.title}</h4>
              <For each={props.task.labels}>{(l) => <LabelChip label={l} />}</For>
            </article>
          )
        }
      `)
      expect(output).toContain('_mergeClass("kanban-card')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to article root', () => {
      const output = transform(`
        const KanbanCard = (props) => {
          const [editing, setEditing] = createSignal(false)
          return (
            <article class="kanban-card" style={{ background: '#fff' }}>
              <Show when={editing()}><CardEditor task={props.task} /></Show>
              <Show when={!editing()}>
                <p>{props.task.title}</p>
                <button onClick={() => setEditing(true)}>Edit</button>
              </Show>
            </article>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("kanban-card')
    })
  })

  describe('kanbanColumn', () => {
    it('forwards class to section root', () => {
      const output = transform(`
        function KanbanColumn(props) {
          const [tasks, setTasks] = createSignal(props.tasks)
          return (
            <section class="kanban-column">
              <header><h3>{props.title}</h3><span>{tasks().length}</span></header>
              <For each={tasks()}>{(t) => <KanbanCard task={t} />}</For>
            </section>
          )
        }
      `)
      expect(output).toContain('_mergeClass("kanban-column')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to section root', () => {
      const output = transform(`
        const KanbanColumn = (props) => {
          const [over, setOver] = createSignal(false)
          return (
            <section class="kanban-column" style={{ background: '#f4f5f7' }}>
              <h3>{props.title}</h3>
              <For each={props.tasks}>{(t) => <KanbanCard task={t} />}</For>
              <DropZone active={over()} onDrop={() => setOver(false)} />
            </section>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("kanban-column')
    })
  })

  describe('todoItem', () => {
    it('forwards class to li root', () => {
      const output = transform(`
        function TodoItem(props) {
          const [done, setDone] = createSignal(props.done)
          return (
            <li class="todo-item">
              <input type="checkbox" checked={done()} onChange={() => setDone(!done())} />
              <span>{props.text}</span>
            </li>
          )
        }
      `)
      expect(output).toContain('_mergeClass("todo-item')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to li root', () => {
      const output = transform(`
        const TodoItem = (props) => {
          const [editing, setEditing] = createSignal(false)
          return (
            <li class="todo-item" style={{ opacity: props.done ? 0.5 : 1 }}>
              <Show when={editing()}><TodoEditor item={props.item} /></Show>
              <Show when={!editing()}>
                <span>{props.text}</span>
                <button onDoubleClick={() => setEditing(true)}>edit</button>
              </Show>
            </li>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("todo-item')
    })
  })

  describe('todoList', () => {
    it('forwards class to ul root', () => {
      const output = transform(`
        function TodoList(props) {
          const [filter, setFilter] = createSignal('all')
          return (
            <ul class="todo-list">
              <For each={props.todos}>{(t) => <TodoItem todo={t} />}</For>
            </ul>
          )
        }
      `)
      expect(output).toContain('_mergeClass("todo-list')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to ul root', () => {
      const output = transform(`
        const TodoList = (props) => {
          const [filter, setFilter] = createSignal('all')
          return (
            <ul class="todo-list" style={{ listStyle: 'none', padding: '0' }}>
              <For each={props.todos}>{(t) => <TodoItem todo={t} filter={filter()} />}</For>
            </ul>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("todo-list')
    })
  })

  describe('chatMessage', () => {
    it('forwards class to div root', () => {
      const output = transform(`
        function ChatMessage(props) {
          const [expanded, setExpanded] = createSignal(false)
          return (
            <div class="chat-message" onClick={() => setExpanded(!expanded())}>
              <Avatar user={props.user} />
              <div><p>{props.text}</p><Show when={expanded()}><MessageMeta msg={props.msg} /></Show></div>
            </div>
          )
        }
      `)
      expect(output).toContain('_mergeClass("chat-message')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to div root', () => {
      const output = transform(`
        const ChatMessage = (props) => {
          const [liked, setLiked] = createSignal(false)
          return (
            <div class="chat-message" style={{ background: '#f9f9f9' }}>
              <Avatar user={props.user} />
              <p>{props.text}</p>
              <button onClick={() => setLiked(!liked())}>{liked() ? 'unlike' : 'like'}</button>
            </div>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("chat-message')
    })
  })

  describe('chatInput', () => {
    it('forwards class to form root', () => {
      const output = transform(`
        function ChatInput(props) {
          const [text, setText] = createSignal('')
          return (
            <form class="chat-input" onSubmit={(e) => { e.preventDefault(); props.onSend(text()); setText('') }}>
              <input value={text()} onInput={(e) => setText(e.currentTarget.value)} placeholder="Message" />
              <button type="submit">Send</button>
            </form>
          )
        }
      `)
      expect(output).toContain('_mergeClass("chat-input')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to form root', () => {
      const output = transform(`
        const ChatInput = (props) => {
          const [typing, setTyping] = createSignal(false)
          return (
            <form class="chat-input" style={{ display: 'flex' }} onSubmit={() => props.onSend()}>
              <input onFocus={() => setTyping(true)} onBlur={() => setTyping(false)} />
              <Show when={typing()}><TypingIndicator /></Show>
            </form>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("chat-input')
    })
  })

  describe('notificationItem', () => {
    it('forwards class to div root', () => {
      const output = transform(`
        function NotificationItem(props) {
          const [read, setRead] = createSignal(props.read)
          return (
            <div class="notification-item" onClick={() => setRead(true)}>
              <Icon type={props.type} />
              <p>{props.message}</p>
              <Show when={!read()}><Badge label="new" /></Show>
            </div>
          )
        }
      `)
      expect(output).toContain('_mergeClass("notification-item')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to div root', () => {
      const output = transform(`
        const NotificationItem = (props) => {
          const [dismissed, setDismissed] = createSignal(false)
          return (
            <div class="notification-item" style={{ borderLeft: '4px solid #007bff' }}>
              <Show when={!dismissed()}>
                <p>{props.message}</p>
                <button onClick={() => setDismissed(true)}>x</button>
              </Show>
            </div>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("notification-item')
    })
  })

  describe('feedItem', () => {
    it('forwards class to article root', () => {
      const output = transform(`
        function FeedItem(props) {
          const [liked, setLiked] = createSignal(false)
          return (
            <article class="feed-item">
              <header><Avatar user={props.author} /><span>{props.timestamp}</span></header>
              <p>{props.body}</p>
              <button onClick={() => setLiked(!liked())}>{liked() ? 'unlike' : 'like'}</button>
            </article>
          )
        }
      `)
      expect(output).toContain('_mergeClass("feed-item')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to article root', () => {
      const output = transform(`
        const FeedItem = (props) => {
          const [expanded, setExpanded] = createSignal(false)
          return (
            <article class="feed-item" style={{ borderBottom: '1px solid #eee' }}>
              <p>{props.body}</p>
              <Show when={expanded()}>
                <For each={props.comments}>{(c) => <CommentCard comment={c} />}</For>
              </Show>
              <button onClick={() => setExpanded(!expanded())}>comments</button>
            </article>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("feed-item')
    })
  })

  describe('commentCard', () => {
    it('forwards class to div root', () => {
      const output = transform(`
        function CommentCard(props) {
          const [replying, setReplying] = createSignal(false)
          return (
            <div class="comment-card">
              <Avatar user={props.author} />
              <p>{props.body}</p>
              <button onClick={() => setReplying(true)}>reply</button>
              <Show when={replying()}><ReplyForm parent={props.id} /></Show>
            </div>
          )
        }
      `)
      expect(output).toContain('_mergeClass("comment-card')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to div root', () => {
      const output = transform(`
        const CommentCard = (props) => {
          const [editing, setEditing] = createSignal(false)
          return (
            <div class="comment-card" style={{ padding: '12px' }}>
              <Show when={editing()}><CommentEditor comment={props} /></Show>
              <Show when={!editing()}>
                <p>{props.body}</p>
                <button onClick={() => setEditing(true)}>edit</button>
              </Show>
            </div>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("comment-card')
    })
  })

  describe('productCard', () => {
    it('forwards class to article root', () => {
      const output = transform(`
        function ProductCard(props) {
          const [qty, setQty] = createSignal(1)
          return (
            <article class="product-card">
              <img src={props.image} alt={props.name} />
              <h3>{props.name}</h3>
              <span>{props.price}</span>
              <button onClick={() => props.onAdd(qty())}>Add to cart</button>
            </article>
          )
        }
      `)
      expect(output).toContain('_mergeClass("product-card')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to article root', () => {
      const output = transform(`
        const ProductCard = (props) => {
          const [wish, setWish] = createSignal(false)
          return (
            <article class="product-card" style={{ border: '1px solid #ddd' }}>
              <ProductImage src={props.image} />
              <h3>{props.name}</h3>
              <button onClick={() => setWish(!wish())}>{wish() ? 'wished' : 'wish'}</button>
            </article>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("product-card')
    })
  })

  describe('shoppingCart', () => {
    it('forwards class to div root', () => {
      const output = transform(`
        function ShoppingCart(props) {
          const [open, setOpen] = createSignal(false)
          return (
            <div class="shopping-cart">
              <button onClick={() => setOpen(!open())}>Cart ({props.count})</button>
              <Show when={open()}>
                <For each={props.items}>{(i) => <CartRow item={i} />}</For>
              </Show>
            </div>
          )
        }
      `)
      expect(output).toContain('_mergeClass("shopping-cart')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to div root', () => {
      const output = transform(`
        const ShoppingCart = (props) => {
          const [total, setTotal] = createSignal(0)
          return (
            <div class="shopping-cart" style={{ position: 'relative' }}>
              <For each={props.items}>{(i) => <CartRow item={i} onChange={setTotal} />}</For>
              <CartTotal total={total()} />
            </div>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("shopping-cart')
    })
  })

  describe('orderSummary', () => {
    it('forwards class to section root', () => {
      const output = transform(`
        function OrderSummary(props) {
          const [expanded, setExpanded] = createSignal(true)
          return (
            <section class="order-summary">
              <h2 onClick={() => setExpanded(!expanded())}>Order Summary</h2>
              <Show when={expanded()}>
                <For each={props.lines}>{(l) => <OrderLine line={l} />}</For>
              </Show>
            </section>
          )
        }
      `)
      expect(output).toContain('_mergeClass("order-summary')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to section root', () => {
      const output = transform(`
        const OrderSummary = (props) => {
          const [code, setCode] = createSignal('')
          return (
            <section class="order-summary" style={{ background: '#fafafa' }}>
              <For each={props.lines}>{(l) => <OrderLine line={l} />}</For>
              <input value={code()} onInput={(e) => setCode(e.currentTarget.value)} placeholder="Promo code" />
              <button onClick={() => props.apply(code())}>Apply</button>
            </section>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("order-summary')
    })
  })

  describe('userProfile', () => {
    it('forwards class to div root', () => {
      const output = transform(`
        function UserProfile(props) {
          const [tab, setTab] = createSignal('posts')
          return (
            <div class="user-profile">
              <Avatar user={props.user} size="large" />
              <h2>{props.user.name}</h2>
              <For each={props.tabs}>{(tb) => <TabButton tab={tb} active={tab() === tb.id} onClick={() => setTab(tb.id)} />}</For>
            </div>
          )
        }
      `)
      expect(output).toContain('_mergeClass("user-profile')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to div root', () => {
      const output = transform(`
        const UserProfile = (props) => {
          const [editing, setEditing] = createSignal(false)
          return (
            <div class="user-profile" style={{ display: 'flex' }}>
              <Avatar user={props.user} />
              <Show when={editing()}><ProfileEditor user={props.user} /></Show>
              <Show when={!editing()}>
                <Bio text={props.user.bio} />
                <button onClick={() => setEditing(true)}>Edit profile</button>
              </Show>
            </div>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("user-profile')
    })
  })

  describe('settingsPanel', () => {
    it('forwards class to div root', () => {
      const output = transform(`
        function SettingsPanel(props) {
          const [active, setActive] = createSignal('general')
          return (
            <div class="settings-panel">
              <aside>
                <For each={props.sections}>{(s) => <SettingsNav section={s} active={active() === s.id} onClick={() => setActive(s.id)} />}</For>
              </aside>
              <main><SettingsContent section={active()} /></main>
            </div>
          )
        }
      `)
      expect(output).toContain('_mergeClass("settings-panel')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to div root', () => {
      const output = transform(`
        const SettingsPanel = (props) => {
          const [saved, setSaved] = createSignal(false)
          return (
            <div class="settings-panel" style={{ padding: '24px' }}>
              <h2>{props.title}</h2>
              <For each={props.fields}>{(f) => <SettingField field={f} />}</For>
              <button onClick={() => setSaved(true)}>{saved() ? 'Saved' : 'Save'}</button>
            </div>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("settings-panel')
    })
  })

  describe('dashboardWidget', () => {
    it('forwards class to section root', () => {
      const output = transform(`
        function DashboardWidget(props) {
          const [loading, setLoading] = createSignal(props.loading)
          return (
            <section class="dashboard-widget">
              <header><h3>{props.title}</h3></header>
              <Show when={loading()}><WidgetSkeleton /></Show>
              <Show when={!loading()}><WidgetBody data={props.data} /></Show>
            </section>
          )
        }
      `)
      expect(output).toContain('_mergeClass("dashboard-widget')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to section root', () => {
      const output = transform(`
        const DashboardWidget = (props) => {
          const [range, setRange] = createSignal('7d')
          return (
            <section class="dashboard-widget" style={{ border: '1px solid #eee' }}>
              <WidgetHeader title={props.title} range={range()} onRange={setRange} />
              <WidgetBody data={props.data} />
            </section>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("dashboard-widget')
    })
  })

  describe('chartContainer', () => {
    it('forwards class to div root', () => {
      const output = transform(`
        function ChartContainer(props) {
          const [type, setType] = createSignal('bar')
          return (
            <div class="chart-container">
              <For each={props.types}>{(tp) => <ChartTypeButton type={tp} active={type() === tp.id} onClick={() => setType(tp.id)} />}</For>
              <Chart data={props.data} type={type()} />
            </div>
          )
        }
      `)
      expect(output).toContain('_mergeClass("chart-container')
      expect(countMergeClassCalls(output)).toBe(1)
    })

    it('forwards class and style to div root', () => {
      const output = transform(`
        const ChartContainer = (props) => {
          const [hovered, setHovered] = createSignal(false)
          return (
            <div class="chart-container" style={{ position: 'relative' }} onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
              <Chart data={props.data} />
              <Show when={hovered()}><ChartTooltip info={props.info} /></Show>
            </div>
          )
        }
      `)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
      expect(output).toContain('_mergeClass("chart-container')
    })
  })
})
