/**
 * Runtime helpers for merging class and style values.
 * Called by the babel-transformed component code at runtime.
 */

/**
 * Warn when class/style is passed to a component with a non-DOM root.
 * Injected by the Babel plugin into component function bodies.
 * Gated by `process.env.NODE_ENV !== 'production'` at the call site
 * (Vite replaces it at build time → tree-shaken in production).
 */
export function warnNonDomRoot(componentName: string, rootTag: string): void {
  if (typeof console !== 'undefined' && console.warn) {
    console.warn(
      `[solid-inheritattrs] Component "${componentName}" has non-DOM root <${rootTag}>. `
      + `class/style attributes cannot be forwarded and will be ignored.`,
    )
  }
}

/**
 * Merge two class values. Handles string, object (classList), and array forms.
 * Preserves Solid's reactivity by being called inside effects.
 */
export function mergeClass(base: unknown, incoming: unknown): unknown {
  if (incoming == null || incoming === false || incoming === '')
    return base
  if (base == null || base === false || base === '')
    return incoming

  // Both strings — concatenate
  if (typeof base === 'string' && typeof incoming === 'string') {
    return `${base} ${incoming}`
  }

  // Mixed types — use array form (Solid supports class={[...]})
  return [base, incoming]
}

/**
 * Merge two style values. Handles string and object forms.
 */
export function mergeStyle(base: unknown, incoming: unknown): unknown {
  if (incoming == null || incoming === '')
    return base
  if (base == null || base === '')
    return incoming

  // Both strings — concatenate with semicolon
  if (typeof base === 'string' && typeof incoming === 'string') {
    return `${base};${incoming}`
  }

  // Both objects — shallow merge
  if (typeof base === 'object' && typeof incoming === 'object') {
    return {
      ...(base as Record<string, unknown>),
      ...(incoming as Record<string, unknown>),
    }
  }

  // Mixed types — prefer incoming
  return incoming
}
