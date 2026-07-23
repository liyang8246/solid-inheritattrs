import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

function countMergeClassCalls(output: string): number {
  return (output.match(/mergeClass\s*\(/g) ?? []).length
}

function countMergeStyleCalls(output: string): number {
  return (output.match(/mergeStyle\s*\(/g) ?? []).length
}

// Mega real-world stress tests: large (40-80 line) DataTable components.
// Each component is a realistic SolidJS table exercising signals, stores,
// <For> iteration, ternary state branches, and nested wrapper divs.
//
// The plugin transforms EVERY function whose first parameter is a plain
// identifier and whose trailing return is a JSX root (direct element,
// ternary, or logical). That means a <For> render callback like
// `(row) => <tr ...>` is forwarded too, using its own param name
// (e.g. `row.class`). Only the trailing return is examined, so early
// returns inside `if` blocks are left untouched. Functions returning a
// non-JSX value (a CallExpression, member access, etc.) are skipped.
//
// Each test pins the exact merge-call count (= number of forwarded roots,
// one mergeClass + one mergeStyle per root) and confirms that non-root
// child elements keep their class/style as plain string literals.

const BASIC_TABLE = `function DataTable(props) {
  const columns = props.columns
  const rows = props.rows
  const getKey = (col) => col.key
  return (
    <table class="data-table" id={props.id}>
      <caption class="data-table__caption">{props.caption}</caption>
      <thead class="data-table__head">
        <tr class="data-table__row data-table__row--header">
          <For each={columns}>
            {(column) => (
              <th class="data-table__th" scope="col">
                {column.label}
              </th>
            )}
          </For>
        </tr>
      </thead>
      <tbody class="data-table__body">
        <For each={rows}>
          {(row) => (
            <tr class="data-table__row data-table__row--body" data-row-id={row.id}>
              <For each={columns}>
                {(column) => (
                  <td class="data-table__td" data-key={column.key}>
                    {row[getKey(column)]}
                  </td>
                )}
              </For>
            </tr>
          )}
        </For>
      </tbody>
      <tfoot class="data-table__foot">
        <tr class="data-table__row data-table__row--footer">
          <td class="data-table__cell" colspan={columns.length}>
            {props.footer}
          </td>
        </tr>
      </tfoot>
    </table>
  )
}`

const SORTABLE_TABLE = `function SortableTable(props) {
  const [sortKey, setSortKey] = createSignal(props.initialSortKey ?? 'name')
  const [sortDir, setSortDir] = createSignal('asc')
  const toggleSort = (key) => {
    if (sortKey() === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }
  const indicator = (key) => sortKey() === key ? (sortDir() === 'asc' ? ' ^' : ' v') : ''
  const sortedRows = () => {
    const rows = [...props.rows]
    const dir = sortDir() === 'asc' ? 1 : -1
    return rows.sort((a, b) => {
      const av = a[sortKey()]
      const bv = b[sortKey()]
      if (av < bv) return -1 * dir
      if (av > bv) return 1 * dir
      return 0
    })
  }
  return (
    <table class="sortable-table" style={{ width: '100%' }}>
      <thead class="sortable-table__head">
        <tr class="sortable-table__row sortable-table__row--header">
          <For each={props.columns}>
            {(column) => (
              <th class="sortable-table__th" onClick={() => toggleSort(column.key)}>
                {column.label}<span class="sortable-table__indicator">{indicator(column.key)}</span>
              </th>
            )}
          </For>
        </tr>
      </thead>
      <tbody class="sortable-table__body">
        <For each={sortedRows()}>
          {(row) => (
            <tr class="sortable-table__row sortable-table__row--body">
              <For each={props.columns}>
                {(column) => (
                  <td class="sortable-table__td" data-key={column.key}>{row[column.key]}</td>
                )}
              </For>
            </tr>
          )}
        </For>
      </tbody>
    </table>
  )
}`

const PAGINATED_TABLE = `function PaginatedTable(props) {
  const currentPage = () => props.currentPage ?? 1
  const totalPages = () => props.totalPages ?? 1
  const pages = () => {
    const total = totalPages()
    const arr = []
    for (let i = 1; i <= total; i++) arr.push(i)
    return arr
  }
  const canPrev = () => currentPage() > 1
  const canNext = () => currentPage() < totalPages()
  const goTo = (page) => props.onPageChange?.(page)
  return (
    <div class="paginated-table" style={{ display: 'flex', flexDirection: 'column' }}>
      <table class="paginated-table__table">
        <thead class="paginated-table__head">
          <tr class="paginated-table__row paginated-table__row--header">
            <For each={props.columns}>
              {(column) => <th class="paginated-table__th">{column.label}</th>}
            </For>
          </tr>
        </thead>
        <tbody class="paginated-table__body">
          <For each={props.rows}>
            {(row) => (
              <tr class="paginated-table__row paginated-table__row--body">
                <For each={props.columns}>
                  {(column) => <td class="paginated-table__td">{row[column.key]}</td>}
                </For>
              </tr>
            )}
          </For>
        </tbody>
      </table>
      <footer class="paginated-table__footer">
        <button class="pagination__nav" onClick={() => goTo(currentPage() - 1)} disabled={!canPrev()}>Prev</button>
        <For each={pages()}>
          {(page) => (
            <button class="pagination__page" onClick={() => goTo(page)} disabled={page === currentPage()}>
              {page}
            </button>
          )}
        </For>
        <button class="pagination__nav" onClick={() => goTo(currentPage() + 1)} disabled={!canNext()}>Next</button>
        <span class="pagination__info">Page {currentPage()} of {totalPages()}</span>
      </footer>
    </div>
  )
}`

const SELECTABLE_TABLE = `function SelectableTable(props) {
  const [selected, setSelected] = createStore({ ids: new Set() })
  const allRows = () => props.rows
  const selectedCount = () => selected.ids.size
  const toggleRow = (id) => {
    setSelected('ids', (prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  const isRowSelected = (id) => selected.ids.has(id)
  const toggleAll = () => {
    const all = allRows().every(r => isRowSelected(r.id))
    setSelected('ids', () => all ? new Set() : new Set(allRows().map(r => r.id)))
  }
  return (
    <table class="selectable-table">
      <thead class="selectable-table__head">
        <tr class="selectable-table__row selectable-table__row--header">
          <th class="selectable-table__th selectable-table__th--check">
            <input type="checkbox" checked={selectedCount() === allRows().length && allRows().length > 0} onChange={toggleAll} />
          </th>
          <For each={props.columns}>
            {(column) => <th class="selectable-table__th">{column.label}</th>}
          </For>
        </tr>
      </thead>
      <tbody class="selectable-table__body">
        <For each={allRows()}>
          {(row) => (
            <tr class={isRowSelected(row.id) ? 'selectable-table__row selectable-table__row--selected' : 'selectable-table__row selectable-table__row--body'}>
              <td class="selectable-table__td selectable-table__td--check">
                <input type="checkbox" checked={isRowSelected(row.id)} onChange={() => toggleRow(row.id)} />
              </td>
              <For each={props.columns}>
                {(column) => <td class="selectable-table__td">{row[column.key]}</td>}
              </For>
            </tr>
          )}
        </For>
      </tbody>
      <tfoot class="selectable-table__footer">
        <tr class="selectable-table__row selectable-table__row--footer">
          <td class="selectable-table__td" colspan={props.columns.length + 1}>
            {selectedCount()} of {allRows().length} selected
          </td>
        </tr>
      </tfoot>
    </table>
  )
}`

const EDITABLE_TABLE = `function EditableTable(props) {
  const [editing, setEditing] = createSignal(null)
  const [draft, setDraft] = createSignal('')
  const startEdit = (rowId, key, value) => {
    setEditing({ rowId, key })
    setDraft(value)
  }
  const commitEdit = (rowId, key) => {
    props.onEdit?.({ rowId, key, value: draft() })
    setEditing(null)
  }
  const cancelEdit = () => setEditing(null)
  const isEditing = (rowId, key) => {
    const e = editing()
    return e && e.rowId === rowId && e.key === key
  }
  const renderCell = (row, column) => {
    if (isEditing(row.id, column.key)) {
      return (
        <td class="editable-table__td editable-table__td--editing">
          <input class="editable-table__input" value={draft()} onInput={e => setDraft(e.currentTarget.value)} onBlur={() => commitEdit(row.id, column.key)} onKeyDown={e => { if (e.key === 'Enter') commitEdit(row.id, column.key); if (e.key === 'Escape') cancelEdit() }} />
        </td>
      )
    }
    return (
      <td class="editable-table__td" onClick={() => startEdit(row.id, column.key, row[column.key])}>
        {row[column.key]}
      </td>
    )
  }
  return (
    <table class="editable-table">
      <thead class="editable-table__head">
        <tr class="editable-table__row editable-table__row--header">
          <For each={props.columns}>
            {(column) => <th class="editable-table__th">{column.label}</th>}
          </For>
        </tr>
      </thead>
      <tbody class="editable-table__body">
        <For each={props.rows}>
          {(row) => (
            <tr class="editable-table__row editable-table__row--body">
              <For each={props.columns}>
                {(column) => renderCell(row, column)}
              </For>
            </tr>
          )}
        </For>
      </tbody>
    </table>
  )
}`

const STATEFUL_TABLE = `function StatefulTable(props) {
  const isLoading = () => props.loading ?? false
  const isEmpty = () => !isLoading() && (props.rows ?? []).length === 0
  return (
    isLoading()
      ? (
        <table class="stateful-table stateful-table--loading">
          <thead class="stateful-table__head">
            <tr class="stateful-table__row stateful-table__row--header">
              <For each={props.columns ?? []}>
                {(column) => <th class="stateful-table__th">{column.label}</th>}
              </For>
            </tr>
          </thead>
          <tbody class="stateful-table__body">
            <For each={[0, 1, 2]}>
              {(_) => (
                <tr class="stateful-table__row stateful-table__row--skeleton">
                  <For each={props.columns ?? []}>
                    {(_) => <td class="stateful-table__td stateful-table__td--skeleton"><span class="skeleton-bar" /></td>}
                  </For>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      )
      : isEmpty()
        ? (
          <div class="stateful-table stateful-table--empty">
            <div class="stateful-table__empty-icon" />
            <p class="stateful-table__empty-text">{props.emptyText ?? 'No data available'}</p>
            <button class="stateful-table__action" onClick={() => props.onRefresh?.()}>{props.refreshLabel ?? 'Refresh'}</button>
          </div>
        )
        : (
          <table class="stateful-table">
            <thead class="stateful-table__head">
              <tr class="stateful-table__row stateful-table__row--header">
                <For each={props.columns}>
                  {(column) => <th class="stateful-table__th">{column.label}</th>}
                </For>
              </tr>
            </thead>
            <tbody class="stateful-table__body">
              <For each={props.rows}>
                {(row) => (
                  <tr class="stateful-table__row stateful-table__row--body">
                    <For each={props.columns}>
                      {(column) => <td class="stateful-table__td">{row[column.key]}</td>}
                    </For>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        )
  )
}`

const VIRTUAL_TABLE = `function VirtualTable(props) {
  const rowHeight = () => props.rowHeight ?? 40
  const visibleCount = () => props.visibleCount ?? 20
  const totalHeight = () => rowHeight() * (props.rows?.length ?? 0)
  const [scrollTop, setScrollTop] = createSignal(0)
  const startIndex = () => Math.floor(scrollTop() / rowHeight())
  const visibleRows = () => {
    const start = startIndex()
    const end = Math.min(start + visibleCount(), props.rows?.length ?? 0)
    return (props.rows ?? []).slice(start, end)
  }
  const onScroll = (e) => setScrollTop(e.currentTarget.scrollTop)
  const offsetY = () => startIndex() * rowHeight()
  return (
    <div class="virtual-table" style={{ position: 'relative', height: totalHeight() + 'px', overflow: 'hidden' }}>
      <div class="virtual-table__viewport" style={{ height: visibleCount() * rowHeight() + 'px', overflowY: 'auto' }} onScroll={onScroll}>
        <div class="virtual-table__spacer" style={{ height: offsetY() + 'px' }} />
        <table class="virtual-table__table" style={{ position: 'sticky', top: 0 }}>
          <thead class="virtual-table__head">
            <tr class="virtual-table__row virtual-table__row--header">
              <For each={props.columns}>
                {(column) => <th class="virtual-table__th">{column.label}</th>}
              </For>
            </tr>
          </thead>
          <tbody class="virtual-table__body">
            <For each={visibleRows()}>
              {(row) => (
                <tr class="virtual-table__row virtual-table__row--body" style={{ height: rowHeight() + 'px' }}>
                  <For each={props.columns}>
                    {(column) => <td class="virtual-table__td">{row[column.key]}</td>}
                  </For>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
    </div>
  )
}`

describe('mega real-world component — data table', () => {
  // Root: <table>. Three <For> callbacks (header th, body tr, nested td)
  // are each forwarded on their own root using their param name. The static
  // header/footer <tr> and <caption> keep plain class strings. Total = 4.
  it('basic table forwards the root plus every For callback root (4 merges)', () => {
    const output = transform(BASIC_TABLE)
    expect(countMergeClassCalls(output)).toBe(4)
    expect(countMergeStyleCalls(output)).toBe(4)
    expect(output).toContain('props.class')
    // non-root static header row is left as a plain string literal
    expect(output).toContain('class="data-table__row data-table__row--header"')
    expect(output).toContain('data-table')
  })

  // Root: <table class="sortable-table" style={...}>. Both class AND style are
  // forwarded (root carries a style attribute). Helper arrows returning
  // non-JSX (signals, sort comparator) are skipped. Total = 4.
  it('sortable table forwards root class+style and For callback roots (4 merges)', () => {
    const output = transform(SORTABLE_TABLE)
    expect(countMergeClassCalls(output)).toBe(4)
    expect(countMergeStyleCalls(output)).toBe(4)
    expect(output).toContain('props.class')
    // root has a style attr -> props.style is incorporated
    expect(output).toContain('props.style')
    // the sort-indicator span is a child of <th>, not a root -> stays plain
    expect(output).toContain('class="sortable-table__indicator"')
  })

  // Root: outer <div>. The nested <table>, footer, and pagination buttons are
  // children of the root, NOT roots themselves, so they keep plain classes.
  // The page-button <For> callback adds a 5th forwarded root. Total = 5.
  it('paginated table forwards the wrapping div root but leaves the inner table plain (5 merges)', () => {
    const output = transform(PAGINATED_TABLE)
    expect(countMergeClassCalls(output)).toBe(5)
    expect(countMergeStyleCalls(output)).toBe(5)
    expect(output).toContain('props.class')
    // the nested <table class="paginated-table__table"> is a child, not a root
    expect(output).toContain('class="paginated-table__table"')
    expect(output).toContain('paginated-table')
  })

  // Root: <table>. The body <tr> uses a dynamic ternary class for the
  // selected state; it is still wrapped so row.class is incorporated.
  // createStore callbacks returning Sets (non-JSX) are skipped. Total = 4.
  it('selectable table wraps the dynamic-class row root and skips store callbacks (4 merges)', () => {
    const output = transform(SELECTABLE_TABLE)
    expect(countMergeClassCalls(output)).toBe(4)
    expect(countMergeStyleCalls(output)).toBe(4)
    expect(output).toContain('props.class')
    // the body <tr> root has a dynamic class -> still merged with row.class
    expect(output).toContain('row.class')
    // the static <thead> is a child, not a root -> stays plain
    expect(output).toContain('class="selectable-table__head"')
  })

  // Root: <table>. renderCell has TWO params (row, column) yet is still
  // transformed on its trailing <td> (first param drives row.class); its
  // early-return editing <td> is inside an if-block so it stays plain, and
  // the <input> child stays plain. The inner For returns a CallExpression
  // (renderCell(...)) so it is NOT forwarded. Total = 4.
  it('editable table transforms the multi-param renderCell trailing root only (4 merges)', () => {
    const output = transform(EDITABLE_TABLE)
    expect(countMergeClassCalls(output)).toBe(4)
    expect(countMergeStyleCalls(output)).toBe(4)
    expect(output).toContain('props.class')
    // the <input> inside the early-return editing cell is a child -> plain
    expect(output).toContain('class="editable-table__input"')
    expect(output).toContain('editable-table')
  })

  // Root: a three-way ternary (loading table / empty div / data table). All
  // three branches are forwarded (props.class). The loading and data branches
  // each add three <For> callback roots; the empty branch adds none.
  // Total = 3 ternary roots + 3 + 3 = 9.
  it('stateful table forwards all three ternary branches and their For roots (9 merges)', () => {
    const output = transform(STATEFUL_TABLE)
    expect(countMergeClassCalls(output)).toBe(9)
    expect(countMergeStyleCalls(output)).toBe(9)
    expect(output).toContain('props.class')
    // the skeleton <span> is a child of <td>, not a root -> stays plain
    expect(output).toContain('class="skeleton-bar"')
    // the loading branch root class survives inside the merge call
    expect(output).toContain('stateful-table--loading')
  })

  // Root: outer <div>. The nested viewport <div>, spacer <div>, and <table>
  // are all children of the root, so they keep plain classes/styles. Only the
  // root div plus the three <For> callback roots (th, tr, td) are forwarded.
  // Total = 4.
  it('virtual table forwards only the outermost div, leaving nested wrappers plain (4 merges)', () => {
    const output = transform(VIRTUAL_TABLE)
    expect(countMergeClassCalls(output)).toBe(4)
    expect(countMergeStyleCalls(output)).toBe(4)
    expect(output).toContain('props.class')
    // the viewport <div> and inner <table> are children, not roots -> plain
    expect(output).toContain('class="virtual-table__viewport"')
    expect(output).toContain('class="virtual-table__table"')
  })
})
