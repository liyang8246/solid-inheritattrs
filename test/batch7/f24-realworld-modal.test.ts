import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from '../_helpers'

// f24 — Real-world SolidJS modal components.
//
// Each scenario models a modal pattern drawn from real SolidJS projects.
// The plugin must forward `class` and `style` onto the root DOM element
// only, leaving nested elements and component children untouched. Non-DOM
// roots (<Portal>) throw compile-time errors. Two tests per scenario = 32.

describe('batch7-f24: real-world modal components', () => {
  describe('modal with overlay div', () => {
    it('forwards class and style onto the overlay root, leaving nested panel untouched', () => {
      const output = transform(`
function OverlayModal(props) {
  return (
    <div class="modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div class="modal-panel bg-white rounded-lg shadow-lg p-6">
        <p class="modal-text text-gray-800">{props.message}</p>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
      expect(output).toContain('_mergeClass("modal-overlay')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      // style was absent => injected with null base
      expect(output).toContain('_mergeStyle(null, props.style)')
      // nested panel and text classes are plain attributes, never wrapped
      expect(output).toContain('class="modal-panel')
      expect(output).not.toContain('_mergeClass("modal-panel')
      expect(output).toContain('class="modal-text')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })

    it('forwards both class and style when the overlay root carries an inline style object', () => {
      const output = transform(`
function StyledOverlay(props) {
  return (
    <div class="overlay" style={{ position: 'fixed', inset: '0', backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div class="content">{props.children}</div>
    </div>
  )
}
`)
      expect(output).toContain('_mergeClass("overlay')
      expect(output).toContain('props.class')
      expect(output).toContain('_mergeStyle(')
      expect(output).toContain('props.style')
      // style object properties survive inside the merge call
      expect(output).toContain('position')
      expect(output).toContain('backgroundColor')
      expect(output).toContain('rgba(0,0,0,0.5)')
      // nested content class untouched
      expect(output).toContain('class="content"')
      expect(output).not.toContain('_mergeClass("content')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })
  })

  describe('modal with close button', () => {
    it('forwards the overlay root; the nested close button keeps its own class and handler', () => {
      const output = transform(`
function CloseModal(props) {
  return (
    <div class="modal fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div class="modal-box bg-white rounded-lg p-4 max-w-sm relative">
        <button class="close-btn absolute top-2 right-2 text-gray-400 hover:text-gray-600" aria-label="Close" onClick={() => props.onClose?.()}>×</button>
        <div class="modal-body">{props.children}</div>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('_mergeClass("modal')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      // close button class is a plain attribute, never wrapped
      expect(output).toContain('class="close-btn')
      expect(output).not.toContain('_mergeClass("close-btn')
      // the close handler and aria-label survive verbatim
      expect(output).toContain('aria-label="Close"')
      expect(output).toContain('props.onClose')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })

    it('forwards the root; a nested close button with an SVG icon is left untouched', () => {
      const output = transform(`
function IconCloseModal(props) {
  return (
    <div class="modal-overlay fixed inset-0 z-50 bg-black/40 flex items-center justify-center">
      <div class="modal-card relative bg-white rounded-xl p-6">
        <button class="close-icon absolute -top-3 -right-3 w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center" onClick={() => props.onClose?.()}>
          <svg class="w-4 h-4" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M6 18L18 6" /></svg>
        </button>
        <h2 class="modal-title text-lg font-semibold">{props.title}</h2>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('_mergeClass("modal-overlay')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      // svg and close-icon classes are plain attributes
      expect(output).toContain('class="close-icon')
      expect(output).toContain('class="w-4 h-4"')
      expect(output).not.toContain('_mergeClass("close-icon')
      expect(output).not.toContain('_mergeClass("w-4 h-4')
      // svg attributes survive
      expect(output).toContain('viewBox="0 0 24 24"')
      expect(output).toContain('stroke-width="2"')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })
  })

  describe('modal with header/body/footer', () => {
    it('forwards only the root overlay; header, body, and footer sections keep their classes', () => {
      const output = transform(`
function SectionModal(props) {
  return (
    <div class="modal-root fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div class="modal-window bg-white rounded-lg shadow-xl max-w-lg w-full overflow-hidden">
        <div class="modal-header flex items-center justify-between border-b px-6 py-4">
          <h3 class="modal-title text-base font-semibold text-gray-900">{props.title}</h3>
        </div>
        <div class="modal-body px-6 py-4 text-sm text-gray-700">{props.children}</div>
        <div class="modal-footer flex justify-end gap-3 border-t px-6 py-4 bg-gray-50">
          <button class="btn-cancel px-4 py-2 rounded text-gray-600" onClick={() => props.onClose?.()}>Cancel</button>
          <button class="btn-ok px-4 py-2 rounded bg-blue-600 text-white" onClick={() => props.onConfirm?.()}>OK</button>
        </div>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('_mergeClass("modal-root')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      // every nested section class is preserved and NOT wrapped
      expect(output).toContain('class="modal-header')
      expect(output).toContain('class="modal-body')
      expect(output).toContain('class="modal-footer')
      expect(output).toContain('class="btn-cancel')
      expect(output).toContain('class="btn-ok')
      expect(output).not.toContain('_mergeClass("modal-header')
      expect(output).not.toContain('_mergeClass("btn-ok')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })

    it('forwards the root; a nested template-literal header class is preserved but never wrapped', () => {
      const output = transform(`
function ThemedSectionModal(props) {
  const headerClass = \`modal-header px-6 py-4 \${props.compact ? 'py-2' : 'py-4'}\`
  return (
    <div class="modal-root fixed inset-0 z-50 bg-black/50">
      <div class="modal-window bg-white rounded-lg shadow-xl max-w-md w-full">
        <div class={headerClass}>
          <h3 class="modal-title font-semibold">{props.title}</h3>
        </div>
        <div class="modal-body px-6 py-4">{props.children}</div>
        <div class="modal-footer flex justify-end gap-2 px-6 py-4 border-t">
          <button class="btn-confirm px-4 py-2 rounded bg-green-600 text-white" onClick={() => props.onConfirm?.()}>Confirm</button>
        </div>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('_mergeClass("modal-root')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      // the nested template-literal class survives as a plain attribute
      expect(output).toContain('headerClass')
      expect(output).toContain('props.compact')
      expect(output).not.toContain('_mergeClass(headerClass')
      // nested plain-string classes untouched
      expect(output).toContain('class="modal-body')
      expect(output).toContain('class="btn-confirm')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })
  })

  describe('modal with animation classes', () => {
    it('forwards a dynamic template-literal root class with conditional animation utilities', () => {
      const output = transform(`
function AnimatedOverlay(props) {
  const closing = props.closing ?? false
  return (
    <div class={\`modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/50 transition-opacity duration-300 \${closing ? 'opacity-0' : 'opacity-100'}\`}>
      <div class="modal-card bg-white rounded-lg shadow-xl p-6 transition-transform duration-300">
        <p class="modal-text text-gray-800">{props.message}</p>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      // the root template-literal class survives as the merge base
      expect(output).toContain('modal-overlay')
      expect(output).toContain('transition-opacity')
      expect(output).toContain('closing')
      expect(output).toContain('opacity-0')
      expect(output).toContain('opacity-100')
      // the nested card class is a plain string, never wrapped
      expect(output).toContain('class="modal-card')
      expect(output).not.toContain('_mergeClass("modal-card')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })

    it('forwards both branches of a ternary returning enter/exit animation states', () => {
      const output = transform(`
function TransitionModal(props) {
  return props.mounted ? (
    <div class="modal-enter fixed inset-0 z-50 bg-black/50 animate-fade-in">
      <div class="modal-panel bg-white rounded-lg p-6">
        <p class="modal-msg">{props.children}</p>
      </div>
    </div>
  ) : (
    <div class="modal-exit fixed inset-0 z-50 bg-black/50 animate-fade-out">
      <div class="modal-panel bg-white rounded-lg p-6 opacity-50">
        <p class="modal-msg">{props.children}</p>
      </div>
    </div>
  )
}
`)
      // both ternary branches are DOM roots => two of each helper call
      expect(output).toContain('_mergeClass("modal-enter')
      expect(output).toContain('_mergeClass("modal-exit')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      // nested panels in both branches are untouched
      expect(output).toContain('class="modal-panel')
      expect(output).not.toContain('_mergeClass("modal-panel')
      expect(countMergeClassCalls(output)).toBe(2)
      expect(countMergeStyleCalls(output)).toBe(2)
    })
  })

  describe('modal with dynamic z-index style', () => {
    it('forwards style containing a dynamic z-index derived from a non-style prop', () => {
      const output = transform(`
function ZIndexModal(props) {
  const z = props.zIndex ?? 50
  return (
    <div class="modal-overlay fixed inset-0 flex items-center justify-center bg-black/50" style={{ zIndex: z }}>
      <div class="modal-card bg-white rounded-lg p-6">
        <p class="modal-text">{props.message}</p>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('_mergeClass("modal-overlay')
      expect(output).toContain('props.class')
      expect(output).toContain('_mergeStyle(')
      expect(output).toContain('props.style')
      // props.zIndex is NOT props.style => style forwarding is not skipped
      expect(output).toContain('props.zIndex')
      expect(output).toContain('zIndex')
      expect(output).toContain('z')
      // nested card untouched
      expect(output).toContain('class="modal-card')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })

    it('forwards a computed z-index plus opacity in the style object', () => {
      const output = transform(`
function LayeredModal(props) {
  const baseZ = props.baseZ ?? 40
  const layer = props.layer ?? 1
  return (
    <div class="layered-modal fixed inset-0 flex items-center justify-center" style={{ zIndex: baseZ + layer, opacity: 0.8, backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div class="layered-card bg-white rounded-lg p-6 shadow-2xl">
        <span class="layered-label">{props.label}</span>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('_mergeClass("layered-modal')
      expect(output).toContain('props.class')
      expect(output).toContain('_mergeStyle(')
      expect(output).toContain('props.style')
      // computed style values survive inside the merge call
      expect(output).toContain('baseZ')
      expect(output).toContain('layer')
      expect(output).toContain('opacity')
      expect(output).toContain('backgroundColor')
      // props.baseZ / props.layer are not props.style => not skipped
      expect(output).toContain('props.baseZ')
      expect(output).toContain('props.layer')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })
  })

  describe('modal with portal', () => {
    it('throws a non-DOM error when <Portal> is the component root', () => {
      const code = `
import { Portal } from 'solid-js/web'
function PortalModal(props) {
  return (
    <Portal>
      <div class="modal-overlay fixed inset-0 z-50 bg-black/50">
        <div class="modal-card bg-white rounded-lg p-6">{props.children}</div>
      </div>
    </Portal>
  )
}
`
      // <Portal> is capitalized => a SolidJS component, not a DOM element.
      // The plugin throws a compile-time error rather than forwarding.
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Portal>/)
      expect(() => transform(code)).toThrow(/PortalModal/)
    })

    it('throws for a named-export arrow whose Portal root wraps an overlay div', () => {
      const code = `
import { Portal } from 'solid-js/web'
export const PortalDialog = (props) => (
  <Portal mount={props.mount}>
    <div class="dialog fixed inset-0 z-50 bg-black/50">
      <div class="dialog-card bg-white p-6">{props.children}</div>
    </div>
  </Portal>
)
`
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Portal>/)
      expect(() => transform(code)).toThrow(/PortalDialog/)
    })
  })

  describe('modal with transition', () => {
    it('forwards the truthy ternary branch; the null branch is ignored', () => {
      const output = transform(`
function ToggleModal(props) {
  return props.open ? (
    <div class="modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div class="modal-card bg-white rounded-lg shadow-xl p-6">
        <h2 class="modal-title text-lg font-bold">{props.title}</h2>
        <div class="modal-body text-sm text-gray-700">{props.children}</div>
      </div>
    </div>
  ) : null
}
`)
      expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
      expect(output).toContain('_mergeClass("modal-overlay')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      // only one root element (the null branch is not JSX)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })

    it('forwards the right side of a logical && return; the condition is not a root', () => {
      const output = transform(`
function CondModal(props) {
  return props.visible && (
    <div class="cond-modal fixed inset-0 z-50 bg-black/50 flex items-center justify-center">
      <div class="cond-card bg-white rounded-lg p-6">
        <p class="cond-text">{props.message}</p>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('_mergeClass("cond-modal')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      // props.visible is the logical left side, not a root
      expect(output).toContain('props.visible')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })
  })

  describe('modal with focus trap', () => {
    it('forwards the overlay root; tabindex, role, ref, and aria survive on the card', () => {
      const output = transform(`
function FocusTrapModal(props) {
  let cardRef
  return (
    <div class="modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => props.onClose?.()}>
      <div class="modal-card bg-white rounded-lg p-6 outline-none focus:ring-2 focus:ring-blue-500" ref={cardRef} tabIndex={-1} role="dialog" aria-modal="true">
        <h2 class="modal-title text-lg font-semibold">{props.title}</h2>
        <div class="modal-body text-sm">{props.children}</div>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('_mergeClass("modal-overlay')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      // card accessibility attributes are preserved verbatim
      expect(output).toContain('ref={cardRef}')
      expect(output).toContain('tabIndex={-1}')
      expect(output).toContain('role="dialog"')
      expect(output).toContain('aria-modal="true"')
      expect(output).toContain('onClick')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })

    it('forwards the root; a keydown focus-trap handler in onMount/onCleanup is untouched', () => {
      const output = transform(`
import { onMount, onCleanup } from 'solid-js'
function FocusKeyModal(props) {
  let rootRef
  const handleKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault()
    }
    if (e.key === 'Escape') {
      props.onClose?.()
    }
  }
  onMount(() => rootRef?.addEventListener('keydown', handleKeyDown))
  onCleanup(() => rootRef?.removeEventListener('keydown', handleKeyDown))
  return (
    <div class="focus-modal fixed inset-0 z-50 flex items-center justify-center bg-black/50" ref={rootRef}>
      <div class="focus-card bg-white rounded-lg p-6" role="dialog" aria-modal="true">
        <p class="focus-text">{props.children}</p>
      </div>
    </div>
  )
}
`)
      // solid-js import preserved alongside the injected runtime import
      expect(output).toContain('solid-js')
      expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
      expect(output).toContain('_mergeClass("focus-modal')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      // ref and handler survive
      expect(output).toContain('ref={rootRef}')
      expect(output).toContain('handleKeyDown')
      expect(output).toContain('addEventListener')
      expect(output).toContain('removeEventListener')
      // the one-param block-body handler arrow is not a component root
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })
  })

  describe('modal with backdrop click', () => {
    it('forwards the root overlay; the backdrop onClick handler is preserved', () => {
      const output = transform(`
function BackdropModal(props) {
  const handleBackdrop = (e) => {
    if (e.target === e.currentTarget) {
      props.onClose?.()
    }
  }
  return (
    <div class="backdrop-modal fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={handleBackdrop}>
      <div class="backdrop-card bg-white rounded-lg p-6" onClick={(e) => e.stopPropagation()}>
        <p class="backdrop-text">{props.children}</p>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('_mergeClass("backdrop-modal')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      // root onClick handler preserved
      expect(output).toContain('onClick={handleBackdrop}')
      expect(output).toContain('props.onClose')
      // nested card stopPropagation handler preserved
      expect(output).toContain('stopPropagation')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })

    it('forwards the root; a ref-based outside-click check on the card is untouched', () => {
      const output = transform(`
function RefBackdropModal(props) {
  let cardRef
  const handleOutside = (e) => {
    if (cardRef && !cardRef.contains(e.target)) {
      props.onClose?.()
    }
  }
  return (
    <div class="ref-backdrop fixed inset-0 z-50 bg-black/50" onClick={handleOutside}>
      <div class="ref-card bg-white rounded-lg p-6" ref={cardRef}>
        <span class="ref-label">{props.label}</span>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('_mergeClass("ref-backdrop')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      // ref and contains-based check preserved
      expect(output).toContain('ref={cardRef}')
      expect(output).toContain('cardRef.contains')
      expect(output).toContain('handleOutside')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })
  })

  describe('modal with escape key', () => {
    it('forwards the root; an escape listener attached via document.addEventListener is untouched', () => {
      const output = transform(`
import { onMount, onCleanup } from 'solid-js'
function EscapeModal(props) {
  const handleEscape = (e) => {
    if (e.key === 'Escape') {
      props.onClose?.()
    }
  }
  onMount(() => document.addEventListener('keydown', handleEscape))
  onCleanup(() => document.removeEventListener('keydown', handleEscape))
  return (
    <div class="escape-modal fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div class="escape-card bg-white rounded-lg p-6">
        <p class="escape-text">{props.children}</p>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('solid-js')
      expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
      expect(output).toContain('_mergeClass("escape-modal')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      // escape handler and listener wiring survive
      expect(output).toContain('handleEscape')
      expect(output).toContain('Escape')
      expect(output).toContain('addEventListener')
      expect(output).toContain('removeEventListener')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })

    it('forwards the root; escape + enter key combo handling is preserved', () => {
      const output = transform(`
import { onMount, onCleanup } from 'solid-js'
function KeyComboModal(props) {
  const handleKey = (e) => {
    if (e.key === 'Escape') props.onClose?.()
    if (e.key === 'Enter') props.onConfirm?.()
  }
  onMount(() => document.addEventListener('keydown', handleKey))
  onCleanup(() => document.removeEventListener('keydown', handleKey))
  return (
    <div class="keycombo-modal fixed inset-0 z-50 bg-black/50 flex items-center justify-center">
      <div class="keycombo-card bg-white rounded-lg p-6">
        <button class="keycombo-btn px-4 py-2 rounded bg-blue-600 text-white" onClick={() => props.onConfirm?.()}>Confirm</button>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('solid-js')
      expect(output).toContain('_mergeClass("keycombo-modal')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      // both key handlers survive
      expect(output).toContain('Escape')
      expect(output).toContain('Enter')
      expect(output).toContain('props.onClose')
      expect(output).toContain('props.onConfirm')
      // nested button class untouched
      expect(output).toContain('class="keycombo-btn')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })
  })

  describe('modal with size variants', () => {
    it('forwards a template-literal root class; the nested size-card template is preserved unwrapped', () => {
      const output = transform(`
function SizeModal(props) {
  const size = props.size ?? 'md'
  const sizeClass = size === 'sm' ? 'max-w-sm' : size === 'lg' ? 'max-w-2xl' : 'max-w-md'
  return (
    <div class={\`size-modal fixed inset-0 z-50 flex items-center justify-center bg-black/50\`}>
      <div class={\`size-card bg-white rounded-lg shadow-xl p-6 \${sizeClass}\`}>
        <h2 class="size-title text-lg font-bold">{props.title}</h2>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      // root template-literal class survives as the merge base
      expect(output).toContain('size-modal')
      // nested card template-literal class is preserved but NOT wrapped
      expect(output).toContain('sizeClass')
      expect(output).not.toContain('_mergeClass(sizeClass')
      // size prop is not props.class => forwarding not skipped
      expect(output).toContain('props.size')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })

    it('forwards the root; size + theme computed classes on nested elements are untouched', () => {
      const output = transform(`
function ThemeSizeModal(props) {
  const size = props.size ?? 'md'
  const theme = props.theme ?? 'light'
  const sizeMap = { sm: 'w-80', md: 'w-96', lg: 'w-[32rem]' }
  const themeClass = theme === 'dark' ? 'bg-gray-900 text-white' : 'bg-white text-gray-900'
  return (
    <div class={\`theme-modal fixed inset-0 z-50 flex items-center justify-center bg-black/50\`}>
      <div class={\`theme-card \${sizeMap[size]} \${themeClass} rounded-lg shadow-xl p-6\`}>
        <p class="theme-text">{props.children}</p>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('_mergeClass(')
      expect(output).toContain('theme-modal')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      // nested card computed classes survive, NOT wrapped
      expect(output).toContain('sizeMap')
      expect(output).toContain('themeClass')
      expect(output).not.toContain('_mergeClass(theme-card')
      // props.theme / props.size are not props.class => not skipped
      expect(output).toContain('props.theme')
      expect(output).toContain('props.size')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })
  })

  describe('modal with scroll lock', () => {
    it('forwards the root; document.body.style scroll-lock code in lifecycle hooks is untouched', () => {
      const output = transform(`
import { onMount, onCleanup } from 'solid-js'
function ScrollLockModal(props) {
  let prevOverflow
  onMount(() => {
    prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  })
  onCleanup(() => {
    document.body.style.overflow = prevOverflow
  })
  return (
    <div class="scroll-modal fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div class="scroll-card bg-white rounded-lg p-6 max-h-[80vh] overflow-y-auto">
        <div class="scroll-content">{props.children}</div>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('solid-js')
      expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
      expect(output).toContain('_mergeClass("scroll-modal')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      // scroll-lock body manipulation survives
      expect(output).toContain('document.body.style.overflow')
      expect(output).toContain('prevOverflow')
      expect(output).toContain('\'hidden\'')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })

    it('forwards the root; scrollbar-width padding compensation is preserved', () => {
      const output = transform(`
import { onMount, onCleanup } from 'solid-js'
function PaddingScrollModal(props) {
  onMount(() => {
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth
    document.body.style.paddingRight = \`\${scrollbarWidth}px\`
    document.body.style.overflow = 'hidden'
  })
  onCleanup(() => {
    document.body.style.paddingRight = ''
    document.body.style.overflow = ''
  })
  return (
    <div class="pad-modal fixed inset-0 z-50 bg-black/50 flex items-center justify-center">
      <div class="pad-card bg-white rounded-lg p-6">
        <p class="pad-text">{props.children}</p>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('solid-js')
      expect(output).toContain('_mergeClass("pad-modal')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      // scrollbar measurement and padding compensation survive
      expect(output).toContain('scrollbarWidth')
      expect(output).toContain('document.body.style.paddingRight')
      expect(output).toContain('clientWidth')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })
  })

  describe('modal with centered positioning', () => {
    it('forwards the root; flexbox centering classes on root and nested elements are preserved', () => {
      const output = transform(`
function CenteredFlexModal(props) {
  return (
    <div class="centered-modal fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div class="centered-card bg-white rounded-lg shadow-xl p-6 max-w-md w-full">
        <h2 class="centered-title text-xl font-bold text-center">{props.title}</h2>
        <div class="centered-body text-center text-gray-600">{props.children}</div>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('_mergeClass("centered-modal')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      // flexbox utility classes survive
      expect(output).toContain('flex')
      expect(output).toContain('items-center')
      expect(output).toContain('justify-center')
      // nested centered classes untouched
      expect(output).toContain('class="centered-card')
      expect(output).toContain('class="centered-title')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })

    it('forwards class and style when centering is done via an inline style object', () => {
      const output = transform(`
function CenteredStyleModal(props) {
  return (
    <div class="style-modal fixed inset-0 z-50" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div class="style-card bg-white rounded-lg shadow-xl p-6 max-w-md">
        <p class="style-text">{props.children}</p>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('_mergeClass("style-modal')
      expect(output).toContain('props.class')
      expect(output).toContain('_mergeStyle(')
      expect(output).toContain('props.style')
      // centering style properties survive inside the merge call
      expect(output).toContain('display')
      expect(output).toContain('alignItems')
      expect(output).toContain('justifyContent')
      expect(output).toContain('backgroundColor')
      // nested card class untouched
      expect(output).toContain('class="style-card')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })
  })

  describe('modal with responsive classes', () => {
    it('forwards a template-literal root class with responsive breakpoint utilities', () => {
      const output = transform(`
function ResponsiveModal(props) {
  return (
    <div class={\`responsive-modal fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 sm:p-0\`}>
      <div class="responsive-card bg-white rounded-lg shadow-xl w-full sm:max-w-lg p-4 sm:p-6">
        <h2 class="responsive-title text-base sm:text-lg font-semibold">{props.title}</h2>
        <div class="responsive-body text-sm sm:text-base">{props.children}</div>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      // responsive utilities survive in the root template-literal base
      expect(output).toContain('responsive-modal')
      expect(output).toContain('sm:p-0')
      // nested responsive classes are plain attributes
      expect(output).toContain('class="responsive-card')
      expect(output).toContain('sm:max-w-lg')
      expect(output).toContain('sm:text-lg')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })

    it('forwards the root; a conditional full-screen breakpoint class on the card is untouched', () => {
      const output = transform(`
function BreakpointModal(props) {
  const fullScreen = props.fullScreen ?? false
  return (
    <div class={\`bp-modal fixed inset-0 z-50 flex items-center justify-center bg-black/50 \${fullScreen ? 'p-0' : 'p-4 sm:p-8'}\`}>
      <div class={\`bp-card bg-white rounded-lg shadow-xl \${fullScreen ? 'w-full h-full rounded-none' : 'w-full max-w-md sm:max-w-lg p-6'}\`}>
        <p class="bp-text">{props.children}</p>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('_mergeClass(')
      expect(output).toContain('bp-modal')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      // root conditional class survives
      expect(output).toContain('fullScreen')
      expect(output).toContain('props.fullScreen')
      // nested card conditional template-literal class is NOT wrapped
      expect(output).not.toContain('_mergeClass(bp-card')
      expect(output).toContain('rounded-none')
      expect(output).toContain('sm:max-w-lg')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })
  })

  describe('modal with custom overlay', () => {
    it('forwards class; a classList directive on the root is left untouched and style is injected', () => {
      const output = transform(`
function CustomOverlayModal(props) {
  return (
    <div class="custom-overlay fixed inset-0 z-50" classList={{ 'bg-black/50': !props.transparent, 'bg-transparent': props.transparent, 'backdrop-blur-sm': props.blur }}>
      <div class="custom-card bg-white rounded-lg shadow-xl p-6">
        <p class="custom-text">{props.children}</p>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('_mergeClass("custom-overlay')
      expect(output).toContain('props.class')
      // classList is NOT class => style counts as missing => injected with null
      expect(output).toContain('_mergeStyle(null, props.style)')
      expect(output).toContain('props.style')
      // classList directive and its keys survive verbatim
      expect(output).toContain('classList')
      expect(output).toContain('bg-black/50')
      expect(output).toContain('bg-transparent')
      expect(output).toContain('backdrop-blur-sm')
      expect(output).toContain('props.transparent')
      expect(output).toContain('props.blur')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })

    it('forwards class and style; data/aria attributes and a computed backdrop-filter survive', () => {
      const output = transform(`
function StyledCustomModal(props) {
  const blurAmount = props.blur ?? 0
  return (
    <div class="styled-overlay fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: \`blur(\${blurAmount}px)\` }} data-overlay="custom" aria-hidden={false}>
      <div class="styled-card bg-white rounded-lg p-6">
        <span class="styled-label">{props.label}</span>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('_mergeClass("styled-overlay')
      expect(output).toContain('props.class')
      expect(output).toContain('_mergeStyle(')
      expect(output).toContain('props.style')
      // style object values survive inside the merge call
      expect(output).toContain('backgroundColor')
      expect(output).toContain('backdropFilter')
      expect(output).toContain('blurAmount')
      // props.blur is not props.style => style forwarding not skipped
      expect(output).toContain('props.blur')
      // data and aria attributes preserved
      expect(output).toContain('data-overlay="custom"')
      expect(output).toContain('aria-hidden')
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })
  })

  describe('modal with nested content', () => {
    it('forwards only the root; nested capitalized child components are never forwarded or thrown on', () => {
      const output = transform(`
function NestedContentModal(props) {
  return (
    <div class="nested-modal fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div class="nested-card bg-white rounded-lg shadow-xl p-6 max-w-lg">
        <ModalHeader title={props.title} onClose={() => props.onClose?.()} />
        <ModalBody>{props.children}</ModalBody>
        <ModalFooter onConfirm={() => props.onConfirm?.()} onCancel={() => props.onCancel?.()} />
      </div>
    </div>
  )
}
`)
      // nested capitalized components are children, NOT roots => no throw, no forward
      expect(output).toContain('_mergeClass("nested-modal')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      expect(output).toContain('<ModalHeader')
      expect(output).toContain('<ModalBody')
      expect(output).toContain('<ModalFooter')
      // the root is the only element wrapped
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })

    it('forwards only the root across three levels of nested DOM elements', () => {
      const output = transform(`
function DeepNestedModal(props) {
  return (
    <div class="deep-modal fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div class="deep-card bg-white rounded-lg shadow-xl overflow-hidden">
        <div class="deep-header flex items-center justify-between px-6 py-4 border-b">
          <h2 class="deep-title text-lg font-semibold">{props.title}</h2>
          <button class="deep-close text-gray-400 hover:text-gray-600" onClick={() => props.onClose?.()}>×</button>
        </div>
        <div class="deep-body px-6 py-4">
          <p class="deep-text text-sm text-gray-700">{props.description}</p>
          <div class="deep-children">{props.children}</div>
        </div>
        <div class="deep-footer flex justify-end gap-2 px-6 py-4 border-t bg-gray-50">
          <button class="deep-btn px-4 py-2 rounded bg-blue-600 text-white" onClick={() => props.onConfirm?.()}>OK</button>
        </div>
      </div>
    </div>
  )
}
`)
      expect(output).toContain('_mergeClass("deep-modal')
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')
      // every nested DOM class is a plain attribute, never wrapped
      expect(output).toContain('class="deep-card')
      expect(output).toContain('class="deep-header')
      expect(output).toContain('class="deep-title')
      expect(output).toContain('class="deep-close')
      expect(output).toContain('class="deep-body')
      expect(output).toContain('class="deep-text')
      expect(output).toContain('class="deep-footer')
      expect(output).toContain('class="deep-btn')
      expect(output).not.toContain('_mergeClass("deep-card')
      expect(output).not.toContain('_mergeClass("deep-close')
      expect(output).not.toContain('_mergeClass("deep-btn')
      // exactly one mergeClass and one mergeStyle for the single root
      expect(countMergeClassCalls(output)).toBe(1)
      expect(countMergeStyleCalls(output)).toBe(1)
    })
  })
})
