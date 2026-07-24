import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, transform } from './_helpers'

describe('logical AND - basic', () => {
  it('wraps basic AND with identifier and string literal', () => {
    const output = transform('const C = (props) => <div class={cond && "active"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(cond && "active", props.class)')
  })

  it('wraps basic AND with props member and string literal', () => {
    const output = transform('const C = (props) => <div class={props.open && "open"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.open && "open", props.class)')
  })

  it('wraps basic AND with bare identifier and string literal', () => {
    const output = transform('const C = (props) => <div class={state && "on"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(state && "on", props.class)')
  })

  it('wraps basic AND with flag identifier and string literal', () => {
    const output = transform('const C = (props) => <div class={flag && "show"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(flag && "show", props.class)')
  })
})

describe('logical AND - chained', () => {
  it('wraps chained AND of two identifiers with string', () => {
    const output = transform('const C = (props) => <div class={a && b && "both"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(a && b && "both", props.class)')
  })

  it('wraps chained AND of two props members with string', () => {
    const output = transform('const C = (props) => <div class={props.a && props.b && "both"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.a && props.b && "both", props.class)')
  })

  it('wraps chained AND of three identifiers with string', () => {
    const output = transform('const C = (props) => <div class={x && y && z && "all"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(x && y && z && "all", props.class)')
  })

  it('wraps chained AND of two props conditions with string', () => {
    const output = transform('const C = (props) => <div class={props.cond1 && props.cond2 && "multi"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.cond1 && props.cond2 && "multi", props.class)')
  })
})

describe('logical AND - with comparison', () => {
  it('wraps AND with greater-than comparison and string', () => {
    const output = transform('const C = (props) => <div class={count > 0 && "has"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(count > 0 && "has", props.class)')
  })

  it('wraps AND with strict equality comparison and string', () => {
    const output = transform('const C = (props) => <div class={props.size === "lg" && "large"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.size === "lg" && "large", props.class)')
  })

  it('wraps AND with non-equality to null and string', () => {
    const output = transform('const C = (props) => <div class={props.value !== null && "set"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.value !== null && "set", props.class)')
  })

  it('wraps AND with greater-than-or-equal comparison and string', () => {
    const output = transform('const C = (props) => <div class={props.age >= 18 && "adult"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.age >= 18 && "adult", props.class)')
  })

  it('wraps AND with less-than-or-equal comparison and string', () => {
    const output = transform('const C = (props) => <div class={props.n <= 5 && "small"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.n <= 5 && "small", props.class)')
  })
})

describe('logical AND - with function call', () => {
  it('wraps AND with global function call and string', () => {
    const output = transform('const C = (props) => <div class={isActive() && "on"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(isActive() && "on", props.class)')
  })

  it('wraps AND with props method call and string', () => {
    const output = transform('const C = (props) => <div class={props.check() && "checked"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.check() && "checked", props.class)')
  })

  it('wraps AND with helper function call and string', () => {
    const output = transform('const C = (props) => <div class={hasPermission() && "allowed"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(hasPermission() && "allowed", props.class)')
  })

  it('wraps AND with props is-ready method call and string', () => {
    const output = transform('const C = (props) => <div class={props.isReady() && "ready"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.isReady() && "ready", props.class)')
  })
})

describe('logical AND - with member access', () => {
  it('wraps AND with member access state.open and string', () => {
    const output = transform('const C = (props) => <div class={state.open && "open"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(state.open && "open", props.class)')
  })

  it('wraps AND with nested props member access and string', () => {
    const output = transform('const C = (props) => <div class={props.theme.dark && "dark"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.theme.dark && "dark", props.class)')
  })

  it('wraps AND with config member access and string', () => {
    const output = transform('const C = (props) => <div class={config.enabled && "on"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(config.enabled && "on", props.class)')
  })

  it('wraps AND with deep props user admin access and string', () => {
    const output = transform('const C = (props) => <div class={props.user.admin && "admin"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.user.admin && "admin", props.class)')
  })
})

describe('logical AND - with signal', () => {
  it('wraps AND with count signal access and string', () => {
    const output = transform('const C = (props) => <div class={count() && "has-count"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(count() && "has-count", props.class)')
  })

  it('wraps AND with selected signal access and string', () => {
    const output = transform('const C = (props) => <div class={selected() && "selected"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(selected() && "selected", props.class)')
  })

  it('wraps AND with visible signal access and string', () => {
    const output = transform('const C = (props) => <div class={visible() && "visible"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(visible() && "visible", props.class)')
  })

  it('wraps AND with loading signal access and string', () => {
    const output = transform('const C = (props) => <div class={loading() && "loading"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(loading() && "loading", props.class)')
  })
})

describe('logical AND - with typeof', () => {
  it('wraps AND with typeof string check and string', () => {
    const output = transform('const C = (props) => <div class={typeof props.x === "string" && "str"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(typeof props.x === "string" && "str", props.class)')
  })

  it('wraps AND with typeof number check and string', () => {
    const output = transform('const C = (props) => <div class={typeof props.value === "number" && "num"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(typeof props.value === "number" && "num", props.class)')
  })

  it('wraps AND with typeof boolean check and string', () => {
    const output = transform('const C = (props) => <div class={typeof props.flag === "boolean" && "bool"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(typeof props.flag === "boolean" && "bool", props.class)')
  })

  it('wraps AND with typeof object check and string', () => {
    const output = transform('const C = (props) => <div class={typeof props.data === "object" && "obj"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(typeof props.data === "object" && "obj", props.class)')
  })
})

describe('logical OR - basic', () => {
  it('wraps basic OR with props theme and default string', () => {
    const output = transform('const C = (props) => <div class={props.theme || "default"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.theme || "default", props.class)')
  })

  it('wraps basic OR with bare identifier and fallback string', () => {
    const output = transform('const C = (props) => <div class={cond || "fallback"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(cond || "fallback", props.class)')
  })

  it('wraps basic OR with props mod and base string', () => {
    const output = transform('const C = (props) => <div class={props.mod || "base"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.mod || "base", props.class)')
  })

  it('wraps basic OR with bare state identifier and initial string', () => {
    const output = transform('const C = (props) => <div class={state || "initial"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(state || "initial", props.class)')
  })
})

describe('logical OR - chained', () => {
  it('wraps chained OR of two props members with fallback', () => {
    const output = transform('const C = (props) => <div class={props.a || props.b || "c"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.a || props.b || "c", props.class)')
  })

  it('wraps chained OR of two identifiers with fallback', () => {
    const output = transform('const C = (props) => <div class={x || y || "z"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(x || y || "z", props.class)')
  })

  it('wraps chained OR of props primary and secondary with default', () => {
    const output = transform('const C = (props) => <div class={props.primary || props.secondary || "default"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.primary || props.secondary || "default", props.class)')
  })

  it('wraps chained OR of three identifiers with none fallback', () => {
    const output = transform('const C = (props) => <div class={first || second || third || "none"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(first || second || third || "none", props.class)')
  })
})

describe('logical OR - with fallback', () => {
  it('wraps OR fallback with props theme and light', () => {
    const output = transform('const C = (props) => <div class={props.theme || "light"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.theme || "light", props.class)')
  })

  it('wraps OR fallback with props size and md', () => {
    const output = transform('const C = (props) => <div class={props.size || "md"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.size || "md", props.class)')
  })

  it('wraps OR fallback with props label and submit', () => {
    const output = transform('const C = (props) => <div class={props.label || "Submit"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.label || "Submit", props.class)')
  })

  it('wraps OR fallback with props icon and default-icon', () => {
    const output = transform('const C = (props) => <div class={props.icon || "default-icon"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.icon || "default-icon", props.class)')
  })
})

describe('nullish coalescing - basic', () => {
  it('wraps basic nullish coalescing with props theme and default', () => {
    const output = transform('const C = (props) => <div class={props.theme ?? "default"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.theme ?? "default", props.class)')
  })

  it('wraps basic nullish coalescing with bare value and none', () => {
    const output = transform('const C = (props) => <div class={value ?? "none"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(value ?? "none", props.class)')
  })

  it('wraps basic nullish coalescing with props mod and base', () => {
    const output = transform('const C = (props) => <div class={props.mod ?? "base"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.mod ?? "base", props.class)')
  })

  it('wraps basic nullish coalescing with count and zero', () => {
    const output = transform('const C = (props) => <div class={count ?? 0} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(count ?? 0, props.class)')
  })
})

describe('nullish coalescing - with member access', () => {
  it('wraps nullish coalescing with config color member and black', () => {
    const output = transform('const C = (props) => <div class={props.config.color ?? "black"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.config.color ?? "black", props.class)')
  })

  it('wraps nullish coalescing with user name member and anonymous', () => {
    const output = transform('const C = (props) => <div class={props.user.name ?? "anonymous"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.user.name ?? "anonymous", props.class)')
  })

  it('wraps nullish coalescing with options size member and md', () => {
    const output = transform('const C = (props) => <div class={props.options.size ?? "md"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.options.size ?? "md", props.class)')
  })

  it('wraps nullish coalescing with data label member and no-label', () => {
    const output = transform('const C = (props) => <div class={props.data.label ?? "no-label"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.data.label ?? "no-label", props.class)')
  })
})

describe('nullish coalescing - with function call', () => {
  it('wraps nullish coalescing with get-theme function and default', () => {
    const output = transform('const C = (props) => <div class={getTheme() ?? "default"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(getTheme() ?? "default", props.class)')
  })

  it('wraps nullish coalescing with props resolve method and fallback', () => {
    const output = transform('const C = (props) => <div class={props.resolve() ?? "fallback"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.resolve() ?? "fallback", props.class)')
  })

  it('wraps nullish coalescing with current function and initial', () => {
    const output = transform('const C = (props) => <div class={current() ?? "initial"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(current() ?? "initial", props.class)')
  })

  it('wraps nullish coalescing with props compute method and zero', () => {
    const output = transform('const C = (props) => <div class={props.compute() ?? 0} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.compute() ?? 0, props.class)')
  })
})

describe('mixed AND/OR', () => {
  it('wraps mixed AND/OR of props members with default fallback', () => {
    const output = transform('const C = (props) => <div class={props.a && props.b || "default"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.a && props.b || "default", props.class)')
  })

  it('wraps mixed AND/OR returning yes or no', () => {
    const output = transform('const C = (props) => <div class={props.cond && "yes" || "no"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.cond && "yes" || "no", props.class)')
  })

  it('wraps mixed OR/AND of props members with both', () => {
    const output = transform('const C = (props) => <div class={props.x || props.y && "both"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.x || props.y && "both", props.class)')
  })
})

describe('nested logical', () => {
  it('wraps nested logical with grouped AND on both sides of OR', () => {
    const output = transform('const C = (props) => <div class={(props.a && props.b) || (props.c && props.d)} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.a && props.b || props.c && props.d, props.class)')
  })

  it('wraps nested logical with inner OR fallback under outer AND', () => {
    const output = transform('const C = (props) => <div class={props.outer && (props.inner || "fallback")} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.outer && (props.inner || "fallback"), props.class)')
  })

  it('wraps nested logical with grouped OR under AND with on', () => {
    const output = transform('const C = (props) => <div class={(props.x || props.y) && "on"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass((props.x || props.y) && "on", props.class)')
  })
})

describe('logical returning typed value', () => {
  it('wraps AND returning string literal value', () => {
    const output = transform('const C = (props) => <div class={props.str && "active"} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.str && "active", props.class)')
  })

  it('wraps AND returning boolean literal value', () => {
    const output = transform('const C = (props) => <div class={props.bool && true} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.bool && true, props.class)')
  })

  it('wraps AND returning number literal value', () => {
    const output = transform('const C = (props) => <div class={props.num && 42} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.num && 42, props.class)')
  })

  it('wraps AND returning null literal value', () => {
    const output = transform('const C = (props) => <div class={props.nil && null} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(props.nil && null, props.class)')
  })
})

describe('logical with template literal', () => {
  it('wraps AND returning template literal with interpolation', () => {
    // eslint-disable-next-line no-template-curly-in-string -- source under test contains a template literal placeholder
    const output = transform('const C = (props) => <div class={props.cond && `item-${props.id}`} />;')
    expect(countMergeClassCalls(output)).toBe(1)
    // eslint-disable-next-line no-template-curly-in-string -- asserting the literal placeholder survives the transform
    expect(output).toContain('_mergeClass(props.cond && `item-${props.id}`, props.class)')
  })
})
