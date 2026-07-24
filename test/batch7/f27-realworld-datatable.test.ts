import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from '../_helpers'

// Realistic DataTable component tests. Each component is a plausible SolidJS
// table exercising signals, stores, <For> iteration, ternary state branches,
// helper functions, and nested wrapper divs.
//
// The plugin visits EVERY function whose first parameter is a plain identifier
// (top-level OR nested, including <For> render callbacks) and forwards
// class/style using that function's actual param name. Each forwarded root DOM
// element yields exactly one _mergeClass( and one _mergeStyle( call. Roots
// carrying a JSX spread attribute are skipped. Only direct return statements of
// a function's block body are examined — returns nested inside if-blocks are
// not. Functions returning non-JSX (CallExpression, MemberExpression, etc.)
// are skipped.

const BASIC_TABLE = `function BasicDataTable(props) {
  const columns = () => props.columns
  const rows = () => props.rows
  return (
    <table class="basic-data-table">
      <thead class="basic-data-table__head">
        <tr class="basic-data-table__row basic-data-table__row--header">
          <For each={columns()}>
            {(col) => <th class="basic-data-table__th" scope="col">{col.label}</th>}
          </For>
        </tr>
      </thead>
      <tbody class="basic-data-table__body">
        <For each={rows()}>
          {(row) => (
            <tr class="basic-data-table__row basic-data-table__row--body" data-row-id={row.id}>
              <For each={columns()}>
                {(col) => <td class="basic-data-table__td" data-key={col.key}>{row[col.key]}</td>}
              </For>
            </tr>
          )}
        </For>
      </tbody>
      <tfoot class="basic-data-table__footer">
        <tr class="basic-data-table__row basic-data-table__row--footer">
          <td class="basic-data-table__td" colspan={columns().length}>{props.footerText}</td>
        </tr>
      </tfoot>
    </table>
  )
}`

const SORTABLE_TABLE = `function SortableDataTable(props) {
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
  const indicator = (key) => sortKey() === key ? (sortDir() === 'asc' ? ' ▲' : ' ▼') : ''
  const sortedRows = () => {
    const list = [...props.rows]
    const dir = sortDir() === 'asc' ? 1 : -1
    return list.sort((a, b) => {
      const av = a[sortKey()]
      const bv = b[sortKey()]
      if (av < bv) return -1 * dir
      if (av > bv) return 1 * dir
      return 0
    })
  }
  return (
    <table class="sortable-data-table" style={{ width: '100%' }}>
      <thead class="sortable-data-table__head">
        <tr class="sortable-data-table__row sortable-data-table__row--header">
          <For each={props.columns}>
            {(col) => (
              <th class="sortable-data-table__th" onClick={() => toggleSort(col.key)}>
                {col.label}<span class="sortable-data-table__indicator">{indicator(col.key)}</span>
              </th>
            )}
          </For>
        </tr>
      </thead>
      <tbody class="sortable-data-table__body">
        <For each={sortedRows()}>
          {(row) => (
            <tr class="sortable-data-table__row sortable-data-table__row--body">
              <For each={props.columns}>
                {(col) => <td class="sortable-data-table__td">{row[col.key]}</td>}
              </For>
            </tr>
          )}
        </For>
      </tbody>
    </table>
  )
}`

const PAGINATED_TABLE = `function PaginatedDataTable(props) {
  const currentPage = () => props.page ?? 1
  const totalPages = () => Math.ceil((props.rows?.length ?? 0) / (props.pageSize ?? 10))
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
    <div class="paginated-data-table" style={{ display: 'flex', flexDirection: 'column' }}>
      <table class="paginated-data-table__table">
        <thead class="paginated-data-table__head">
          <tr class="paginated-data-table__row paginated-data-table__row--header">
            <For each={props.columns}>
              {(col) => <th class="paginated-data-table__th">{col.label}</th>}
            </For>
          </tr>
        </thead>
        <tbody class="paginated-data-table__body">
          <For each={props.rows}>
            {(row) => (
              <tr class="paginated-data-table__row paginated-data-table__row--body">
                <For each={props.columns}>
                  {(col) => <td class="paginated-data-table__td">{row[col.key]}</td>}
                </For>
              </tr>
            )}
          </For>
        </tbody>
      </table>
      <nav class="paginated-data-table__nav">
        <button class="paginated-data-table__nav-btn" onClick={() => goTo(currentPage() - 1)} disabled={!canPrev()}>Prev</button>
        <For each={pages()}>
          {(page) => (
            <button class="paginated-data-table__page-btn" onClick={() => goTo(page)} disabled={page === currentPage()}>
              {page}
            </button>
          )}
        </For>
        <button class="paginated-data-table__nav-btn" onClick={() => goTo(currentPage() + 1)} disabled={!canNext()}>Next</button>
        <span class="paginated-data-table__info">Page {currentPage()} of {totalPages()}</span>
      </nav>
    </div>
  )
}`

const SELECTABLE_TABLE = `function SelectableDataTable(props) {
  const [selected, setSelected] = createSignal(new Set())
  const allRows = () => props.rows ?? []
  const selectedCount = () => selected().size
  const toggleRow = (id) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  const isRowSelected = (id) => selected().has(id)
  const toggleAll = () => {
    const all = allRows().every(r => isRowSelected(r.id))
    setSelected(all ? new Set() : new Set(allRows().map(r => r.id)))
  }
  return (
    <table class="selectable-data-table">
      <thead class="selectable-data-table__head">
        <tr class="selectable-data-table__row selectable-data-table__row--header">
          <th class="selectable-data-table__th selectable-data-table__th--check">
            <input type="checkbox" checked={selectedCount() === allRows().length && allRows().length > 0} onChange={toggleAll} />
          </th>
          <For each={props.columns}>
            {(col) => <th class="selectable-data-table__th">{col.label}</th>}
          </For>
        </tr>
      </thead>
      <tbody class="selectable-data-table__body">
        <For each={allRows()}>
          {(row) => (
            <tr class={isRowSelected(row.id) ? 'selectable-data-table__row selectable-data-table__row--selected' : 'selectable-data-table__row selectable-data-table__row--body'}>
              <td class="selectable-data-table__td selectable-data-table__td--check">
                <input type="checkbox" checked={isRowSelected(row.id)} onChange={() => toggleRow(row.id)} />
              </td>
              <For each={props.columns}>
                {(col) => <td class="selectable-data-table__td">{row[col.key]}</td>}
              </For>
            </tr>
          )}
        </For>
      </tbody>
      <tfoot class="selectable-data-table__footer">
        <tr class="selectable-data-table__row selectable-data-table__row--footer">
          <td class="selectable-data-table__td" colspan={props.columns.length + 1}>
            {selectedCount()} of {allRows().length} selected
          </td>
        </tr>
      </tfoot>
    </table>
  )
}`

const RESIZABLE_TABLE = `function ResizableDataTable(props) {
  const [columnWidths, setColumnWidths] = createSignal({})
  const minWidth = () => props.minWidth ?? 80
  const startResize = (colKey, startX, startWidth) => {
    const onMove = (e) => {
      const delta = e.clientX - startX
      const newWidth = Math.max(minWidth(), startWidth + delta)
      setColumnWidths(prev => ({ ...prev, [colKey]: newWidth }))
    }
    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }
  const getWidth = (colKey) => columnWidths()[colKey] ?? props.defaultWidth ?? 120
  return (
    <div class="resizable-data-table" style={{ position: 'relative' }}>
      <table class="resizable-data-table__table" style={{ tableLayout: 'fixed' }}>
        <colgroup class="resizable-data-table__colgroup">
          <For each={props.columns}>
            {(col) => <col style={{ width: getWidth(col.key) + 'px' }} />}
          </For>
        </colgroup>
        <thead class="resizable-data-table__head">
          <tr class="resizable-data-table__row resizable-data-table__row--header">
            <For each={props.columns}>
              {(col) => (
                <th class="resizable-data-table__th" style={{ position: 'relative' }}>
                  {col.label}
                  <span class="resizable-data-table__resize-handle" onMouseDown={(e) => startResize(col.key, e.clientX, getWidth(col.key))} />
                </th>
              )}
            </For>
          </tr>
        </thead>
        <tbody class="resizable-data-table__body">
          <For each={props.rows}>
            {(row) => (
              <tr class="resizable-data-table__row resizable-data-table__row--body">
                <For each={props.columns}>
                  {(col) => <td class="resizable-data-table__td">{row[col.key]}</td>}
                </For>
              </tr>
            )}
          </For>
        </tbody>
      </table>
    </div>
  )
}`

const STICKY_HEADER_TABLE = `function StickyHeaderDataTable(props) {
  const headerHeight = () => props.headerHeight ?? 48
  const rowHeight = () => props.rowHeight ?? 40
  const maxHeight = () => props.maxHeight ?? 400
  return (
    <div class="sticky-header-data-table" style={{ maxHeight: maxHeight() + 'px', overflowY: 'auto' }}>
      <table class="sticky-header-data-table__table" style={{ width: '100%' }}>
        <thead class="sticky-header-data-table__head" style={{ position: 'sticky', top: 0, height: headerHeight() + 'px' }}>
          <tr class="sticky-header-data-table__row sticky-header-data-table__row--header">
            <For each={props.columns}>
              {(col) => <th class="sticky-header-data-table__th" scope="col">{col.label}</th>}
            </For>
          </tr>
        </thead>
        <tbody class="sticky-header-data-table__body">
          <For each={props.rows}>
            {(row) => (
              <tr class="sticky-header-data-table__row sticky-header-data-table__row--body" style={{ height: rowHeight() + 'px' }}>
                <For each={props.columns}>
                  {(col) => <td class="sticky-header-data-table__td">{row[col.key]}</td>}
                </For>
              </tr>
            )}
          </For>
        </tbody>
      </table>
    </div>
  )
}`

const EXPANDABLE_TABLE = `function ExpandableDataTable(props) {
  const [expanded, setExpanded] = createSignal(new Set())
  const isExpanded = (id) => expanded().has(id)
  const toggleExpand = (id) => {
    setExpanded(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  const renderDetail = (row) => {
    return (
      <tr class="expandable-data-table__row expandable-data-table__row--detail">
        <td class="expandable-data-table__td expandable-data-table__td--detail" colspan={props.columns.length + 1}>
          <div class="expandable-data-table__detail">
            <For each={props.detailFields ?? []}>
              {(field) => (
                <div class="expandable-data-table__detail-field">
                  <span class="expandable-data-table__detail-label">{field.label}</span>
                  <span class="expandable-data-table__detail-value">{row[field.key]}</span>
                </div>
              )}
            </For>
          </div>
        </td>
      </tr>
    )
  }
  return (
    <table class="expandable-data-table">
      <thead class="expandable-data-table__head">
        <tr class="expandable-data-table__row expandable-data-table__row--header">
          <th class="expandable-data-table__th expandable-data-table__th--toggle" />
          <For each={props.columns}>
            {(col) => <th class="expandable-data-table__th">{col.label}</th>}
          </For>
        </tr>
      </thead>
      <tbody class="expandable-data-table__body">
        <For each={props.rows}>
          {(row) => (
            <tr class="expandable-data-table__row expandable-data-table__row--body" onClick={() => toggleExpand(row.id)}>
              <td class="expandable-data-table__td expandable-data-table__td--toggle">
                <span class="expandable-data-table__caret">{isExpanded(row.id) ? '▼' : '▶'}</span>
              </td>
              <For each={props.columns}>
                {(col) => <td class="expandable-data-table__td">{row[col.key]}</td>}
              </For>
            </tr>
          )}
        </For>
        <For each={props.rows.filter(r => isExpanded(r.id))}>
          {(row) => renderDetail(row)}
        </For>
      </tbody>
    </table>
  )
}`

const INLINE_EDIT_TABLE = `function InlineEditDataTable(props) {
  const [editing, setEditing] = createSignal(null)
  const [draft, setDraft] = createSignal('')
  const startEdit = (rowId, colKey, value) => {
    setEditing({ rowId, colKey })
    setDraft(value)
  }
  const commitEdit = (rowId, colKey) => {
    props.onEdit?.({ rowId, colKey, value: draft() })
    setEditing(null)
  }
  const cancelEdit = () => setEditing(null)
  const isEditing = (rowId, colKey) => {
    const e = editing()
    return e && e.rowId === rowId && e.colKey === colKey
  }
  const renderCell = (row, col) => {
    if (isEditing(row.id, col.key)) {
      return (
        <td class="inline-edit-data-table__td inline-edit-data-table__td--editing">
          <input class="inline-edit-data-table__input" value={draft()} onInput={e => setDraft(e.currentTarget.value)} onBlur={() => commitEdit(row.id, col.key)} onKeyDown={e => { if (e.key === 'Enter') commitEdit(row.id, col.key); if (e.key === 'Escape') cancelEdit() }} />
        </td>
      )
    }
    return (
      <td class="inline-edit-data-table__td" onClick={() => startEdit(row.id, col.key, row[col.key])}>
        {row[col.key]}
      </td>
    )
  }
  return (
    <table class="inline-edit-data-table">
      <thead class="inline-edit-data-table__head">
        <tr class="inline-edit-data-table__row inline-edit-data-table__row--header">
          <For each={props.columns}>
            {(col) => <th class="inline-edit-data-table__th">{col.label}</th>}
          </For>
        </tr>
      </thead>
      <tbody class="inline-edit-data-table__body">
        <For each={props.rows}>
          {(row) => (
            <tr class="inline-edit-data-table__row inline-edit-data-table__row--body">
              <For each={props.columns}>
                {(col) => renderCell(row, col)}
              </For>
            </tr>
          )}
        </For>
      </tbody>
    </table>
  )
}`

const LOADING_SKELETON_TABLE = `function LoadingSkeletonDataTable(props) {
  const isLoading = () => props.loading ?? false
  const skeletonRows = () => props.skeletonCount ?? 5
  return (
    isLoading()
      ? (
        <table class="loading-skeleton-data-table loading-skeleton-data-table--loading">
          <thead class="loading-skeleton-data-table__head">
            <tr class="loading-skeleton-data-table__row loading-skeleton-data-table__row--header">
              <For each={props.columns ?? []}>
                {(col) => <th class="loading-skeleton-data-table__th">{col.label}</th>}
              </For>
            </tr>
          </thead>
          <tbody class="loading-skeleton-data-table__body">
            <For each={Array.from({ length: skeletonRows() })}>
              {(_, idx) => (
                <tr class="loading-skeleton-data-table__row loading-skeleton-data-table__row--skeleton">
                  <For each={props.columns ?? []}>
                    {(col) => (
                      <td class="loading-skeleton-data-table__td loading-skeleton-data-table__td--skeleton">
                        <span class="loading-skeleton-data-table__bar" />
                      </td>
                    )}
                  </For>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      )
      : (
        <table class="loading-skeleton-data-table">
          <thead class="loading-skeleton-data-table__head">
            <tr class="loading-skeleton-data-table__row loading-skeleton-data-table__row--header">
              <For each={props.columns ?? []}>
                {(col) => <th class="loading-skeleton-data-table__th">{col.label}</th>}
              </For>
            </tr>
          </thead>
          <tbody class="loading-skeleton-data-table__body">
            <For each={props.rows ?? []}>
              {(row) => (
                <tr class="loading-skeleton-data-table__row loading-skeleton-data-table__row--body">
                  <For each={props.columns ?? []}>
                    {(col) => <td class="loading-skeleton-data-table__td">{row[col.key]}</td>}
                  </For>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      )
  )
}`

const EMPTY_STATE_TABLE = `function EmptyStateDataTable(props) {
  const isEmpty = () => (props.rows ?? []).length === 0
  const emptyText = () => props.emptyText ?? 'No records found'
  const emptyIcon = () => props.emptyIcon ?? '📭'
  return (
    isEmpty()
      ? (
        <div class="empty-state-data-table empty-state-data-table--empty">
          <div class="empty-state-data-table__empty-icon">{emptyIcon()}</div>
          <p class="empty-state-data-table__empty-text">{emptyText()}</p>
          <button class="empty-state-data-table__action" onClick={() => props.onRefresh?.()}>
            {props.refreshLabel ?? 'Refresh'}
          </button>
        </div>
      )
      : (
        <table class="empty-state-data-table">
          <thead class="empty-state-data-table__head">
            <tr class="empty-state-data-table__row empty-state-data-table__row--header">
              <For each={props.columns}>
                {(col) => <th class="empty-state-data-table__th">{col.label}</th>}
              </For>
            </tr>
          </thead>
          <tbody class="empty-state-data-table__body">
            <For each={props.rows}>
              {(row) => (
                <tr class="empty-state-data-table__row empty-state-data-table__row--body">
                  <For each={props.columns}>
                    {(col) => <td class="empty-state-data-table__td">{row[col.key]}</td>}
                  </For>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      )
  )
}`

const FILTER_ROW_TABLE = `function FilterRowDataTable(props) {
  const [filters, setFilters] = createSignal({})
  const setFilter = (colKey, value) => {
    setFilters(prev => ({ ...prev, [colKey]: value }))
  }
  const clearFilters = () => setFilters({})
  const filteredRows = () => {
    const entries = Object.entries(filters())
    if (entries.length === 0) return props.rows ?? []
    return (props.rows ?? []).filter(row => {
      return entries.every(([key, val]) => {
        if (!val) return true
        return String(row[key] ?? '').toLowerCase().includes(String(val).toLowerCase())
      })
    })
  }
  return (
    <table class="filter-row-data-table">
      <thead class="filter-row-data-table__head">
        <tr class="filter-row-data-table__row filter-row-data-table__row--header">
          <For each={props.columns}>
            {(col) => (
              <th class="filter-row-data-table__th">
                {col.label}
              </th>
            )}
          </For>
        </tr>
        <tr class="filter-row-data-table__row filter-row-data-table__row--filter">
          <For each={props.columns}>
            {(col) => (
              <th class="filter-row-data-table__th filter-row-data-table__th--filter">
                <input class="filter-row-data-table__filter-input" type="text" placeholder={col.filterPlaceholder ?? 'Filter...'} value={filters()[col.key] ?? ''} onInput={e => setFilter(col.key, e.currentTarget.value)} />
              </th>
            )}
          </For>
        </tr>
      </thead>
      <tbody class="filter-row-data-table__body">
        <For each={filteredRows()}>
          {(row) => (
            <tr class="filter-row-data-table__row filter-row-data-table__row--body">
              <For each={props.columns}>
                {(col) => <td class="filter-row-data-table__td">{row[col.key]}</td>}
              </For>
            </tr>
          )}
        </For>
      </tbody>
    </table>
  )
}`

const GROUPED_HEADER_TABLE = `function GroupedHeaderDataTable(props) {
  const flatColumns = () => props.columns.flatMap(group => group.columns ?? [])
  return (
    <table class="grouped-header-data-table">
      <thead class="grouped-header-data-table__head">
        <tr class="grouped-header-data-table__row grouped-header-data-table__row--group">
          <For each={props.columns}>
            {(group) => (
              <th class="grouped-header-data-table__th grouped-header-data-table__th--group" colspan={group.columns?.length ?? 1}>
                {group.label}
              </th>
            )}
          </For>
        </tr>
        <tr class="grouped-header-data-table__row grouped-header-data-table__row--header">
          <For each={flatColumns()}>
            {(col) => <th class="grouped-header-data-table__th">{col.label}</th>}
          </For>
        </tr>
      </thead>
      <tbody class="grouped-header-data-table__body">
        <For each={props.rows}>
          {(row) => (
            <tr class="grouped-header-data-table__row grouped-header-data-table__row--body">
              <For each={flatColumns()}>
                {(col) => <td class="grouped-header-data-table__td">{row[col.key]}</td>}
              </For>
            </tr>
          )}
        </For>
      </tbody>
    </table>
  )
}`

const FROZEN_COLUMN_TABLE = `function FrozenColumnDataTable(props) {
  const frozenCount = () => props.frozenCount ?? 1
  const isFrozen = (idx) => idx < frozenCount()
  const frozenStyle = (idx) => isFrozen(idx) ? { position: 'sticky', left: idx * 120 + 'px', zIndex: 2, background: '#fff' } : {}
  return (
    <div class="frozen-column-data-table" style={{ overflowX: 'auto', position: 'relative' }}>
      <table class="frozen-column-data-table__table" style={{ borderCollapse: 'collapse' }}>
        <thead class="frozen-column-data-table__head">
          <tr class="frozen-column-data-table__row frozen-column-data-table__row--header">
            <For each={props.columns}>
              {(col, idx) => (
                <th class="frozen-column-data-table__th" style={frozenStyle(idx)}>
                  {col.label}
                </th>
              )}
            </For>
          </tr>
        </thead>
        <tbody class="frozen-column-data-table__body">
          <For each={props.rows}>
            {(row) => (
              <tr class="frozen-column-data-table__row frozen-column-data-table__row--body">
                <For each={props.columns}>
                  {(col, idx) => (
                    <td class="frozen-column-data-table__td" style={frozenStyle(idx)}>
                      {row[col.key]}
                    </td>
                  )}
                </For>
              </tr>
            )}
          </For>
        </tbody>
      </table>
    </div>
  )
}`

const VIRTUAL_SCROLL_TABLE = `function VirtualScrollDataTable(props) {
  const rowHeight = () => props.rowHeight ?? 40
  const visibleCount = () => props.visibleCount ?? 20
  const totalHeight = () => rowHeight() * (props.rows?.length ?? 0)
  const [scrollTop, setScrollTop] = createSignal(0)
  const startIndex = () => Math.floor(scrollTop() / rowHeight())
  const endIndex = () => Math.min(startIndex() + visibleCount(), props.rows?.length ?? 0)
  const visibleRows = () => (props.rows ?? []).slice(startIndex(), endIndex())
  const onScroll = (e) => setScrollTop(e.currentTarget.scrollTop)
  const offsetY = () => startIndex() * rowHeight()
  const renderRow = (row, idx) => {
    return (
      <tr class="virtual-scroll-data-table__row virtual-scroll-data-table__row--body" style={{ height: rowHeight() + 'px' }}>
        <For each={props.columns}>
          {(col) => <td class="virtual-scroll-data-table__td">{row[col.key]}</td>}
        </For>
      </tr>
    )
  }
  return (
    <div class="virtual-scroll-data-table" style={{ position: 'relative', height: totalHeight() + 'px', overflow: 'hidden' }}>
      <div class="virtual-scroll-data-table__viewport" style={{ height: visibleCount() * rowHeight() + 'px', overflowY: 'auto' }} onScroll={onScroll}>
        <div class="virtual-scroll-data-table__spacer" style={{ height: offsetY() + 'px' }} />
        <table class="virtual-scroll-data-table__table" style={{ position: 'sticky', top: 0 }}>
          <thead class="virtual-scroll-data-table__head">
            <tr class="virtual-scroll-data-table__row virtual-scroll-data-table__row--header">
              <For each={props.columns}>
                {(col) => <th class="virtual-scroll-data-table__th">{col.label}</th>}
              </For>
            </tr>
          </thead>
          <tbody class="virtual-scroll-data-table__body">
            <For each={visibleRows()}>
              {(row, idx) => renderRow(row, idx)}
            </For>
          </tbody>
        </table>
      </div>
    </div>
  )
}`

const CELL_FORMATTING_TABLE = `function CellFormattingDataTable(props) {
  const formatCurrency = (val) => val != null ? '$' + Number(val).toFixed(2) : '—'
  const formatDate = (val) => val != null ? new Date(val).toLocaleDateString() : '—'
  const formatPercent = (val) => val != null ? (Number(val) * 100).toFixed(1) + '%' : '—'
  const getFormatter = (colKey) => {
    if (colKey === 'price') return formatCurrency
    if (colKey === 'date') return formatDate
    if (colKey === 'rate') return formatPercent
    return null
  }
  const renderCell = (row, col) => {
    const formatter = getFormatter(col.key)
    const value = formatter ? formatter(row[col.key]) : row[col.key]
    return (
      <td class="cell-formatting-data-table__td" data-format={formatter ? col.key : 'none'}>
        <span class="cell-formatting-data-table__cell-value">{value}</span>
      </td>
    )
  }
  return (
    <table class="cell-formatting-data-table">
      <thead class="cell-formatting-data-table__head">
        <tr class="cell-formatting-data-table__row cell-formatting-data-table__row--header">
          <For each={props.columns}>
            {(col) => <th class="cell-formatting-data-table__th">{col.label}</th>}
          </For>
        </tr>
      </thead>
      <tbody class="cell-formatting-data-table__body">
        <For each={props.rows}>
          {(row) => (
            <tr class="cell-formatting-data-table__row cell-formatting-data-table__row--body">
              <For each={props.columns}>
                {(col) => renderCell(row, col)}
              </For>
            </tr>
          )}
        </For>
      </tbody>
    </table>
  )
}`

const SUMMARY_FOOTER_TABLE = `function SummaryFooterDataTable(props) {
  const sumColumn = (colKey) => {
    return (props.rows ?? []).reduce((acc, row) => acc + (Number(row[colKey]) || 0), 0)
  }
  const avgColumn = (colKey) => {
    const rows = props.rows ?? []
    if (rows.length === 0) return 0
    return sumColumn(colKey) / rows.length
  }
  const formatSummary = (col) => {
    if (col.summary === 'sum') return String(sumColumn(col.key))
    if (col.summary === 'avg') return avgColumn(col.key).toFixed(2)
    return ''
  }
  const hasSummary = () => (props.columns ?? []).some(col => col.summary)
  return (
    <table class="summary-footer-data-table">
      <thead class="summary-footer-data-table__head">
        <tr class="summary-footer-data-table__row summary-footer-data-table__row--header">
          <For each={props.columns}>
            {(col) => <th class="summary-footer-data-table__th">{col.label}</th>}
          </For>
        </tr>
      </thead>
      <tbody class="summary-footer-data-table__body">
        <For each={props.rows}>
          {(row) => (
            <tr class="summary-footer-data-table__row summary-footer-data-table__row--body">
              <For each={props.columns}>
                {(col) => <td class="summary-footer-data-table__td">{row[col.key]}</td>}
              </For>
            </tr>
          )}
        </For>
      </tbody>
      <tfoot class="summary-footer-data-table__footer">
        <tr class="summary-footer-data-table__row summary-footer-data-table__row--summary">
          <For each={props.columns}>
            {(col) => (
              <td class="summary-footer-data-table__td summary-footer-data-table__td--summary">
                {col.summary ? formatSummary(col) : '—'}
              </td>
            )}
          </For>
        </tr>
      </tfoot>
    </table>
  )
}`

describe('real-world DataTable components', () => {
  describe('basic table', () => {
    it('forwards root table and all three For callback roots (4 merges)', () => {
      const output = transform(BASIC_TABLE)
      expect(countMergeClassCalls(output)).toBe(4)
      expect(countMergeStyleCalls(output)).toBe(4)
      expect(output).toContain('props.class')
      expect(output).toContain('basic-data-table')
    })

    it('leaves thead, tbody, and tfoot with plain class strings', () => {
      const output = transform(BASIC_TABLE)
      expect(output).toContain('class="basic-data-table__head"')
      expect(output).toContain('class="basic-data-table__body"')
      expect(output).toContain('class="basic-data-table__footer"')
      expect(output).not.toContain('_mergeClass("basic-data-table__head"')
    })
  })

  describe('table with sorting header', () => {
    it('forwards root table with class and style plus For roots (4 merges)', () => {
      const output = transform(SORTABLE_TABLE)
      expect(countMergeClassCalls(output)).toBe(4)
      expect(countMergeStyleCalls(output)).toBe(4)
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      expect(output).toContain('sortable-data-table')
    })

    it('leaves sort indicator span and thead with plain classes', () => {
      const output = transform(SORTABLE_TABLE)
      expect(output).toContain('class="sortable-data-table__indicator"')
      expect(output).toContain('class="sortable-data-table__head"')
      expect(output).not.toContain('_mergeClass("sortable-data-table__indicator"')
    })
  })

  describe('table with pagination', () => {
    it('forwards wrapping div root and all four For callback roots (5 merges)', () => {
      const output = transform(PAGINATED_TABLE)
      expect(countMergeClassCalls(output)).toBe(5)
      expect(countMergeStyleCalls(output)).toBe(5)
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      expect(output).toContain('paginated-data-table')
    })

    it('leaves inner table and nav with plain class strings', () => {
      const output = transform(PAGINATED_TABLE)
      expect(output).toContain('class="paginated-data-table__table"')
      expect(output).toContain('class="paginated-data-table__nav"')
      expect(output).toContain('class="paginated-data-table__nav-btn"')
      expect(output).not.toContain('_mergeClass("paginated-data-table__table"')
    })
  })

  describe('table with row selection', () => {
    it('forwards root table and dynamic-class body row (4 merges)', () => {
      const output = transform(SELECTABLE_TABLE)
      expect(countMergeClassCalls(output)).toBe(4)
      expect(countMergeStyleCalls(output)).toBe(4)
      expect(output).toContain('props.class')
      expect(output).toContain('row.class')
      expect(output).toContain('selectable-data-table')
    })

    it('leaves thead and footer cell with plain class strings', () => {
      const output = transform(SELECTABLE_TABLE)
      expect(output).toContain('class="selectable-data-table__head"')
      expect(output).toContain('class="selectable-data-table__footer"')
      expect(output).toContain('class="selectable-data-table__th selectable-data-table__th--check"')
      expect(output).not.toContain('_mergeClass("selectable-data-table__head"')
    })
  })

  describe('table with column resizing', () => {
    it('forwards wrapping div root and col, th, tr, td roots (5 merges)', () => {
      const output = transform(RESIZABLE_TABLE)
      expect(countMergeClassCalls(output)).toBe(5)
      expect(countMergeStyleCalls(output)).toBe(5)
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      expect(output).toContain('resizable-data-table')
    })

    it('leaves resize handle span and colgroup with plain classes', () => {
      const output = transform(RESIZABLE_TABLE)
      expect(output).toContain('class="resizable-data-table__resize-handle"')
      expect(output).toContain('class="resizable-data-table__colgroup"')
      expect(output).toContain('class="resizable-data-table__head"')
      expect(output).not.toContain('_mergeClass("resizable-data-table__resize-handle"')
    })
  })

  describe('table with sticky header', () => {
    it('forwards wrapping div root and For callback roots (4 merges)', () => {
      const output = transform(STICKY_HEADER_TABLE)
      expect(countMergeClassCalls(output)).toBe(4)
      expect(countMergeStyleCalls(output)).toBe(4)
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      expect(output).toContain('sticky-header-data-table')
    })

    it('leaves inner table and thead with plain class strings', () => {
      const output = transform(STICKY_HEADER_TABLE)
      expect(output).toContain('class="sticky-header-data-table__table"')
      expect(output).toContain('class="sticky-header-data-table__head"')
      expect(output).toContain('class="sticky-header-data-table__body"')
      expect(output).not.toContain('_mergeClass("sticky-header-data-table__table"')
    })
  })

  describe('table with expandable rows', () => {
    it('forwards root table, renderDetail, and all For callback roots (6 merges)', () => {
      const output = transform(EXPANDABLE_TABLE)
      expect(countMergeClassCalls(output)).toBe(6)
      expect(countMergeStyleCalls(output)).toBe(6)
      expect(output).toContain('props.class')
      expect(output).toContain('row.class')
      expect(output).toContain('expandable-data-table')
    })

    it('leaves caret span and detail label with plain classes', () => {
      const output = transform(EXPANDABLE_TABLE)
      expect(output).toContain('class="expandable-data-table__caret"')
      expect(output).toContain('class="expandable-data-table__detail-label"')
      expect(output).toContain('class="expandable-data-table__head"')
      expect(output).not.toContain('_mergeClass("expandable-data-table__caret"')
    })
  })

  describe('table with inline editing', () => {
    it('forwards root table and renderCell trailing root (4 merges)', () => {
      const output = transform(INLINE_EDIT_TABLE)
      expect(countMergeClassCalls(output)).toBe(4)
      expect(countMergeStyleCalls(output)).toBe(4)
      expect(output).toContain('props.class')
      expect(output).toContain('row.class')
      expect(output).toContain('inline-edit-data-table')
    })

    it('leaves editing input and thead with plain classes', () => {
      const output = transform(INLINE_EDIT_TABLE)
      expect(output).toContain('class="inline-edit-data-table__input"')
      expect(output).toContain('class="inline-edit-data-table__head"')
      expect(output).toContain('class="inline-edit-data-table__body"')
      expect(output).not.toContain('_mergeClass("inline-edit-data-table__input"')
    })
  })

  describe('table with loading skeleton', () => {
    it('forwards both ternary table roots and all For roots (8 merges)', () => {
      const output = transform(LOADING_SKELETON_TABLE)
      expect(countMergeClassCalls(output)).toBe(8)
      expect(countMergeStyleCalls(output)).toBe(8)
      expect(output).toContain('props.class')
      expect(output).toContain('loading-skeleton-data-table--loading')
      expect(output).toContain('loading-skeleton-data-table')
    })

    it('leaves skeleton bar span and thead with plain classes', () => {
      const output = transform(LOADING_SKELETON_TABLE)
      expect(output).toContain('class="loading-skeleton-data-table__bar"')
      expect(output).toContain('class="loading-skeleton-data-table__head"')
      expect(output).not.toContain('_mergeClass("loading-skeleton-data-table__bar"')
    })
  })

  describe('table with empty state', () => {
    it('forwards both ternary roots and data table For roots (5 merges)', () => {
      const output = transform(EMPTY_STATE_TABLE)
      expect(countMergeClassCalls(output)).toBe(5)
      expect(countMergeStyleCalls(output)).toBe(5)
      expect(output).toContain('props.class')
      expect(output).toContain('empty-state-data-table--empty')
      expect(output).toContain('empty-state-data-table')
    })

    it('leaves empty icon div and action button with plain classes', () => {
      const output = transform(EMPTY_STATE_TABLE)
      expect(output).toContain('class="empty-state-data-table__empty-icon"')
      expect(output).toContain('class="empty-state-data-table__action"')
      expect(output).toContain('class="empty-state-data-table__empty-text"')
      expect(output).not.toContain('_mergeClass("empty-state-data-table__empty-icon"')
    })
  })

  describe('table with filter row', () => {
    it('forwards root table and all four For callback roots (5 merges)', () => {
      const output = transform(FILTER_ROW_TABLE)
      expect(countMergeClassCalls(output)).toBe(5)
      expect(countMergeStyleCalls(output)).toBe(5)
      expect(output).toContain('props.class')
      expect(output).toContain('col.class')
      expect(output).toContain('filter-row-data-table')
    })

    it('leaves filter input and filter row tr with plain classes', () => {
      const output = transform(FILTER_ROW_TABLE)
      expect(output).toContain('class="filter-row-data-table__filter-input"')
      expect(output).toContain('class="filter-row-data-table__row filter-row-data-table__row--filter"')
      expect(output).toContain('class="filter-row-data-table__head"')
      expect(output).not.toContain('_mergeClass("filter-row-data-table__filter-input"')
    })
  })

  describe('table with grouped headers', () => {
    it('forwards root table and group, header, body, cell roots (5 merges)', () => {
      const output = transform(GROUPED_HEADER_TABLE)
      expect(countMergeClassCalls(output)).toBe(5)
      expect(countMergeStyleCalls(output)).toBe(5)
      expect(output).toContain('props.class')
      expect(output).toContain('group.class')
      expect(output).toContain('grouped-header-data-table')
    })

    it('leaves group row tr and thead with plain classes', () => {
      const output = transform(GROUPED_HEADER_TABLE)
      expect(output).toContain('class="grouped-header-data-table__row grouped-header-data-table__row--group"')
      expect(output).toContain('class="grouped-header-data-table__head"')
      expect(output).toContain('class="grouped-header-data-table__body"')
      expect(output).not.toContain('_mergeClass("grouped-header-data-table__row--group"')
    })
  })

  describe('table with frozen columns', () => {
    it('forwards wrapping div root and For callback roots (4 merges)', () => {
      const output = transform(FROZEN_COLUMN_TABLE)
      expect(countMergeClassCalls(output)).toBe(4)
      expect(countMergeStyleCalls(output)).toBe(4)
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      expect(output).toContain('frozen-column-data-table')
    })

    it('leaves inner table and thead with plain class strings', () => {
      const output = transform(FROZEN_COLUMN_TABLE)
      expect(output).toContain('class="frozen-column-data-table__table"')
      expect(output).toContain('class="frozen-column-data-table__head"')
      expect(output).toContain('class="frozen-column-data-table__body"')
      expect(output).not.toContain('_mergeClass("frozen-column-data-table__table"')
    })
  })

  describe('table with virtual scroll', () => {
    it('forwards outermost div and renderRow trailing root (4 merges)', () => {
      const output = transform(VIRTUAL_SCROLL_TABLE)
      expect(countMergeClassCalls(output)).toBe(4)
      expect(countMergeStyleCalls(output)).toBe(4)
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      expect(output).toContain('row.class')
      expect(output).toContain('virtual-scroll-data-table')
    })

    it('leaves viewport div and inner table with plain classes', () => {
      const output = transform(VIRTUAL_SCROLL_TABLE)
      expect(output).toContain('class="virtual-scroll-data-table__viewport"')
      expect(output).toContain('class="virtual-scroll-data-table__table"')
      expect(output).toContain('class="virtual-scroll-data-table__spacer"')
      expect(output).not.toContain('_mergeClass("virtual-scroll-data-table__viewport"')
    })
  })

  describe('table with cell formatting', () => {
    it('forwards root table and renderCell trailing root (4 merges)', () => {
      const output = transform(CELL_FORMATTING_TABLE)
      expect(countMergeClassCalls(output)).toBe(4)
      expect(countMergeStyleCalls(output)).toBe(4)
      expect(output).toContain('props.class')
      expect(output).toContain('row.class')
      expect(output).toContain('cell-formatting-data-table')
    })

    it('leaves cell value span and thead with plain classes', () => {
      const output = transform(CELL_FORMATTING_TABLE)
      expect(output).toContain('class="cell-formatting-data-table__cell-value"')
      expect(output).toContain('class="cell-formatting-data-table__head"')
      expect(output).toContain('class="cell-formatting-data-table__body"')
      expect(output).not.toContain('_mergeClass("cell-formatting-data-table__cell-value"')
    })
  })

  describe('table with summary footer', () => {
    it('forwards root table and all four For callback roots (5 merges)', () => {
      const output = transform(SUMMARY_FOOTER_TABLE)
      expect(countMergeClassCalls(output)).toBe(5)
      expect(countMergeStyleCalls(output)).toBe(5)
      expect(output).toContain('props.class')
      expect(output).toContain('col.class')
      expect(output).toContain('summary-footer-data-table')
    })

    it('leaves summary row tr and tfoot with plain classes', () => {
      const output = transform(SUMMARY_FOOTER_TABLE)
      expect(output).toContain('class="summary-footer-data-table__row summary-footer-data-table__row--summary"')
      expect(output).toContain('class="summary-footer-data-table__footer"')
      expect(output).toContain('class="summary-footer-data-table__head"')
      expect(output).not.toContain('_mergeClass("summary-footer-data-table__row--summary"')
    })
  })
})
