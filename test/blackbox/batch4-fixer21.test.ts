import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

function countMergeStyleCalls(output: string): number {
  return (output.match(/_mergeStyle\s*\(/g) ?? []).length
}

describe('batch4-fixer21: mega real-world modal components', () => {
  it('basic modal: forwards class/style onto the overlay root only, leaving nested elements untouched', () => {
    const output = transform(`
function Modal(props) {
  const title = props.title ?? 'Untitled'
  const closeLabel = props.closeLabel ?? 'Close'
  const confirmLabel = props.confirmLabel ?? 'Confirm'
  const cancelLabel = props.cancelLabel ?? 'Cancel'
  return (
    <div class="modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div class="modal-content bg-white rounded-lg shadow-xl max-w-lg w-full mx-4 overflow-hidden">
        <div class="modal-header flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <h2 class="modal-title text-lg font-semibold text-gray-900">{title}</h2>
          <button class="modal-close text-gray-400 hover:text-gray-600 transition-colors" aria-label="Close" onClick={() => props.onClose?.()}>{closeLabel}</button>
        </div>
        <div class="modal-body px-6 py-4 text-gray-700 text-sm leading-relaxed">
          <p class="modal-description mb-3 text-gray-500">{props.description ?? ''}</p>
          <div class="modal-children">{props.children}</div>
        </div>
        <div class="modal-footer flex items-center justify-end gap-3 border-t border-gray-200 px-6 py-4 bg-gray-50">
          <button class="btn-secondary px-4 py-2 rounded-md text-gray-600 hover:bg-gray-100" onClick={() => props.onSecondary?.()}>{props.secondaryLabel ?? 'Dismiss'}</button>
          <button class="btn-cancel px-4 py-2 rounded-md text-gray-700 hover:bg-gray-100" onClick={() => props.onCancel?.()}>{cancelLabel}</button>
          <button class="btn-confirm px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700" onClick={() => props.onConfirm?.()}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}
`)
    // runtime import is injected once for the file
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    // both props.class and props.style are forwarded onto the root overlay
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // the root overlay class is wrapped in a mergeClass call; nested classes are not
    expect(output).toContain('_mergeClass("modal-overlay')
    expect(output).not.toContain('_mergeClass("modal-content')
    expect(output).not.toContain('_mergeClass("btn-confirm')
    // nested element classes are preserved verbatim as plain attributes
    expect(output).toContain('class="modal-content')
    expect(output).toContain('class="btn-confirm')
    // exactly one mergeClass and one mergeStyle — only the single root element
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('portal modal: throws because <Portal> is a non-DOM component root', () => {
    const code = `
import { Portal } from 'solid-js/web'
function Modal(props) {
  const title = props.title ?? 'Modal'
  const showActions = props.showActions ?? true
  return (
    <Portal>
      <div class="modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/50">
        <div class="modal-card bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
          <div class="modal-header flex items-center justify-between mb-4">
            <h3 class="modal-title text-base font-semibold text-gray-900">{title}</h3>
            <button class="modal-close text-gray-400 hover:text-gray-600" aria-label="Close" onClick={() => props.onClose?.()}>×</button>
          </div>
          <div class="modal-body text-gray-700 text-sm leading-relaxed">{props.children}</div>
          <div class="modal-footer flex justify-end gap-2 mt-6">
            <button class="btn-cancel px-3 py-1.5 rounded-md text-gray-600 hover:bg-gray-100" onClick={() => props.onClose?.()}>Cancel</button>
            <button class="btn-confirm px-3 py-1.5 rounded-md bg-blue-600 text-white hover:bg-blue-700" onClick={() => props.onConfirm?.()}>OK</button>
          </div>
        </div>
      </div>
    </Portal>
  )
}
`
    // <Portal> is capitalized — a SolidJS component, not a DOM element.
    // Per spec, the plugin throws a compile-time error for non-DOM roots
    // rather than silently forwarding onto a component.
    expect(() => transform(code)).toThrow(/non-DOM/)
    // the error message calls out the offending tag and the enclosing component name
    expect(() => transform(code)).toThrow(/Portal/)
    expect(() => transform(code)).toThrow(/Modal/)
  })

  it('animated modal: forwards onto the rendered ternary branch with a dynamic template-literal class', () => {
    const output = transform(`
import { createSignal, onCleanup } from 'solid-js'
function AnimatedModal(props) {
  const [visible, setVisible] = createSignal(props.open ?? false)
  const [closing, setClosing] = createSignal(false)
  let frame
  const startClose = () => {
    setClosing(true)
    frame = requestAnimationFrame(() => {
      setVisible(false)
      props.onClose?.()
    })
  }
  onCleanup(() => cancelAnimationFrame(frame))
  return visible() ? (
    <div class={\`modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/50 \${closing() ? 'opacity-0' : 'opacity-100'}\`}>
      <div class="modal-card bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6 transition-all duration-200">
        <h2 class="modal-title text-lg font-bold text-gray-900">{props.title}</h2>
        <div class="modal-body text-gray-700 text-sm mt-2 leading-relaxed">{props.children}</div>
        <div class="modal-actions flex justify-end gap-2 mt-6">
          <button class="btn-cancel px-3 py-1.5 rounded-md text-gray-600 hover:bg-gray-100" onClick={startClose}>Cancel</button>
          <button class="btn-confirm px-3 py-1.5 rounded-md bg-blue-600 text-white hover:bg-blue-700" onClick={() => props.onConfirm?.()}>Confirm</button>
        </div>
      </div>
    </div>
  ) : null
}
`)
    // solid-js import survives, runtime import injected, no crash
    expect(output).toBeTruthy()
    expect(output).toContain('createSignal')
    expect(output).toContain('onCleanup')
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    // only the truthy ternary branch is a root element; the null branch is ignored
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    // the root template-literal class is preserved verbatim as the mergeClass base value
    expect(output).toContain('modal-overlay')
    expect(output).toContain('closing()')
    expect(output).toContain('opacity-0')
    // the nested card class is a plain string and is NOT wrapped in a mergeClass call
    expect(output).not.toContain('_mergeClass("modal-card')
    expect(output).toContain('class="modal-card')
  })

  it('configurable modal: forwards a computed template-literal root class with size/position/theme', () => {
    const output = transform(`
function ConfigurableModal(props) {
  const size = props.size ?? 'md'
  const position = props.position ?? 'center'
  const theme = props.theme ?? 'light'
  const sizeClass = size === 'sm' ? 'max-w-sm' : size === 'lg' ? 'max-w-2xl' : 'max-w-md'
  const posClass = position === 'top' ? 'items-start' : position === 'bottom' ? 'items-end' : 'items-center'
  const themeClass = theme === 'dark' ? 'bg-gray-900 text-white' : 'bg-white text-gray-900'
  const radius = props.rounded === false ? 'rounded-lg' : 'rounded-2xl'
  const shadow = props.flat ? '' : 'shadow-xl'
  return (
    <div class={\`modal-overlay fixed inset-0 z-50 flex \${posClass} bg-black/50 \${theme === 'dark' ? 'opacity-80' : 'opacity-50'}\`}>
      <div class={\`modal-content \${sizeClass} \${themeClass} \${radius} \${shadow} p-6\`}>
        <div class="modal-header flex items-center justify-between border-b border-gray-200 pb-3">
          <h3 class="modal-title text-lg font-semibold">{props.title}</h3>
          <button class="modal-close text-gray-400 hover:text-gray-600 transition-colors" aria-label="Close" onClick={() => props.onClose?.()}>×</button>
        </div>
        <div class="modal-body py-4 text-sm leading-relaxed">{props.children}</div>
        <div class="modal-footer flex justify-end gap-2 pt-4 border-t border-gray-200">
          <button class="btn-cancel px-4 py-2 rounded-md text-gray-600 hover:bg-gray-100" onClick={() => props.onClose?.()}>Cancel</button>
          <button class="btn-confirm px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700" onClick={() => props.onConfirm?.()}>Confirm</button>
        </div>
      </div>
    </div>
  )
}
`)
    // runtime import injected, both forwards applied to the root
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // the root template-literal class survives as the mergeClass base value
    expect(output).toContain('modal-overlay')
    expect(output).toContain('posClass')
    expect(output).toContain('themeClass')
    // the nested content template-literal class is preserved but NOT wrapped
    expect(output).toContain('modal-content')
    expect(output).toContain('sizeClass')
    // only the single root is wrapped — count proves the nested template is untouched
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    // nested plain-string classes survive verbatim
    expect(output).toContain('class="modal-header')
    expect(output).toContain('class="btn-confirm')
  })

  it('nested modal: two component functions in one file each get forwarded, with one import', () => {
    const output = transform(`
function ConfirmModal(props) {
  const cancelLabel = props.cancelLabel ?? 'Cancel'
  const confirmLabel = props.confirmLabel ?? 'OK'
  const variant = props.variant ?? 'primary'
  const confirmColor = variant === 'danger' ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'
  return (
    <div class="confirm-modal fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div class="confirm-card bg-white rounded-lg shadow-lg p-5 max-w-sm w-full mx-4">
        <div class="confirm-icon flex justify-center mb-3 text-3xl text-gray-400">!</div>
        <div class="confirm-body text-gray-800 text-sm text-center py-2">{props.message}</div>
        <div class="confirm-actions flex justify-center gap-3 pt-4">
          <button class="btn-cancel px-4 py-2 rounded-md text-gray-600 hover:bg-gray-100" onClick={() => props.onCancel?.()}>{cancelLabel}</button>
          <button class={\`btn-confirm px-4 py-2 rounded-md text-white \${confirmColor}\`} onClick={() => props.onConfirm?.()}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}
function NestedModal(props) {
  return (
    <div class="nested-modal fixed inset-0 z-40 flex items-center justify-center bg-black/30">
      <div class="nested-card bg-white rounded-lg shadow-md p-6 max-w-md w-full mx-4">
        <h2 class="nested-title text-lg font-bold text-gray-900">{props.title}</h2>
        <div class="nested-body text-gray-700 text-sm mt-2 leading-relaxed">{props.children}</div>
        <div class="nested-action mt-4 flex justify-end">
          <ConfirmModal class="nested-confirm" message={props.message} onConfirm={() => props.onConfirm?.()} onCancel={() => props.onClose?.()} confirmLabel="Yes" cancelLabel="No" variant={props.variant} />
        </div>
      </div>
    </div>
  )
}
`)
    // a single runtime import is injected for the whole file, regardless of component count
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect((output.match(/@liyang8246\/solid-attr-forward\/runtime/g) ?? []).length).toBe(1)
    // both component roots are forwarded
    expect(output).toContain('_mergeClass("confirm-modal')
    expect(output).toContain('_mergeClass("nested-modal')
    expect(output).toContain('props.class')
    // the nested <ConfirmModal class="nested-confirm"> usage is a child, not a root: untouched
    expect(output).toContain('class="nested-confirm')
    expect(output).not.toContain('_mergeClass("nested-confirm')
    // the nested confirm button template class survives unwrapped
    expect(output).toContain('confirmColor')
    // two components => exactly two of each helper call, one import
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  it('modal with slots: render-prop calls on props.header/body/footer, no-param render helpers skipped', () => {
    const output = transform(`
function SlotModal(props) {
  const renderDefault = () => <div class="slot-default text-gray-400 text-sm">No content provided</div>
  const renderFallbackHeader = () => <h2 class="slot-fallback text-base font-semibold text-gray-900">Untitled</h2>
  return (
    <div class="slot-modal fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div class="slot-card bg-white rounded-lg shadow-xl max-w-lg w-full mx-4 overflow-hidden">
        <div class="slot-header border-b border-gray-200 px-6 py-3 flex items-center justify-between">
          {props.header ? props.header() : renderFallbackHeader()}
        </div>
        <div class="slot-body px-6 py-4 text-gray-700 text-sm leading-relaxed">
          {props.body ? props.body() : renderDefault()}
        </div>
        <div class="slot-divider h-px bg-gray-200"></div>
        <div class="slot-footer flex items-center justify-end gap-2 border-t border-gray-200 px-6 py-3 bg-gray-50">
          {props.footer ? props.footer() : <button class="btn-ok px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700">OK</button>}
        </div>
      </div>
    </div>
  )
}
`)
    // runtime import injected, root forwarded with both class and style
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect(output).toContain('_mergeClass("slot-modal')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // nested element classes are preserved and NOT wrapped
    expect(output).toContain('class="slot-card')
    expect(output).not.toContain('_mergeClass("slot-card')
    expect(output).toContain('class="btn-ok')
    expect(output).not.toContain('_mergeClass("btn-ok')
    // no-param render helpers are skipped — their JSX classes stay plain attributes
    expect(output).toContain('class="slot-default')
    expect(output).not.toContain('_mergeClass("slot-default')
    expect(output).toContain('class="slot-fallback')
    // only the single root is forwarded
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('modal with event handling: forwards root with ref/onClick preserved; one-param handler arrows untouched', () => {
    const output = transform(`
import { onMount, onCleanup } from 'solid-js'
function EventModal(props) {
  let overlayRef
  let cardRef
  const handleKey = (e) => {
    if (e.key === 'Escape') {
      props.onClose?.()
    }
    if (e.key === 'Enter') {
      props.onConfirm?.()
    }
  }
  const handleOutside = (e) => {
    if (cardRef && !cardRef.contains(e.target)) {
      props.onClose?.()
    }
  }
  const handleFocus = () => {
    cardRef?.focus?.()
  }
  onMount(() => {
    document.addEventListener('keydown', handleKey)
    handleFocus()
  })
  onCleanup(() => {
    document.removeEventListener('keydown', handleKey)
  })
  return (
    <div class="event-modal fixed inset-0 z-50 flex items-center justify-center bg-black/50" ref={overlayRef} onClick={handleOutside}>
      <div class="event-card bg-white rounded-lg shadow-xl max-w-md w-full p-6 outline-none focus:ring-2 focus:ring-blue-500" ref={cardRef} tabIndex={-1} role="dialog" aria-modal="true">
        <h2 class="event-title text-lg font-semibold text-gray-900">{props.title}</h2>
        <div class="event-body text-gray-700 text-sm mt-2 leading-relaxed">{props.children}</div>
        <div class="event-actions flex justify-end gap-2 mt-6">
          <button class="btn-cancel px-3 py-1.5 rounded-md text-gray-600 hover:bg-gray-100" onClick={() => props.onClose?.()}>Cancel</button>
          <button class="btn-confirm px-3 py-1.5 rounded-md bg-blue-600 text-white hover:bg-blue-700" onClick={() => props.onConfirm?.()}>Confirm</button>
        </div>
      </div>
    </div>
  )
}
`)
    // no crash; solid-js import preserved alongside the injected runtime import
    expect(output).toBeTruthy()
    expect(output).toContain('solid-js')
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    // the root forwards class/style and keeps its existing ref/onClick attributes intact
    expect(output).toContain('_mergeClass("event-modal')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('ref={overlayRef}')
    expect(output).toContain('onClick={handleOutside}')
    // the one-param block-body handler arrows are not turned into components: no extra forwarding
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    // the nested card is not wrapped; its attributes are preserved verbatim
    expect(output).not.toContain('_mergeClass("event-card')
    expect(output).toContain('class="event-card')
    expect(output).toContain('tabIndex={-1}')
    expect(output).toContain('aria-modal="true"')
  })
})
