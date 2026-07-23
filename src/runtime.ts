/**
 * Runtime helpers for merging class and style values.
 * Called by the babel-transformed component code at runtime.
 */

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
