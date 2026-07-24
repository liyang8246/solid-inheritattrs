import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from './_helpers'

// Each describe block below contains exactly 4 tests, across 16 categories,
// for a total of 64 tests. The plugin forwards `class` from props onto the
// root DOM element via `_mergeClass(base, props.class)`. For string-literal
// class attributes the base is the quoted string; assertions check the
// `_mergeClass("classname` prefix WITHOUT a closing quote (robust against
// trailing content). Missing/non-string bases use the literal prefix
// `_mergeClass(null`, `_mergeClass(undefined`, `_mergeClass(true`.

describe('class as single-word string literal', () => {
  const cases = ['btn', 'card', 'container', 'header']
  for (const cls of cases) {
    it(`forwards class="${cls}" as the first mergeClass arg`, () => {
      const source = `function Comp(props) { return <div class="${cls}">x</div> }`
      const output = transform(source)
      expect(output).toContain(`_mergeClass("${cls}`)
      expect(output).toContain('props.class')
      expect(countMergeClassCalls(output)).toBe(1)
    })
  }
})

describe('class as multi-word string literal', () => {
  const cases = ['btn primary', 'card large', 'foo bar baz', 'one two three four']
  for (const cls of cases) {
    it(`forwards multi-word class="${cls}"`, () => {
      const source = `function Comp(props) { return <div class="${cls}">x</div> }`
      const output = transform(source)
      expect(output).toContain(`_mergeClass("${cls}`)
      expect(output).toContain('props.class')
      expect(countMergeClassCalls(output)).toBe(1)
    })
  }
})

describe('class as tailwind utility string literal', () => {
  const cases = [
    'flex items-center',
    'px-4 py-2 bg-blue-500',
    'hover:bg-blue-600 focus:outline-none',
    'grid grid-cols-3 gap-4',
  ]
  for (const cls of cases) {
    it(`forwards tailwind class="${cls}"`, () => {
      const source = `function Comp(props) { return <div class="${cls}">x</div> }`
      const output = transform(source)
      expect(output).toContain(`_mergeClass("${cls}`)
      expect(output).toContain('props.class')
      expect(countMergeClassCalls(output)).toBe(1)
    })
  }
})

describe('class as empty string literal', () => {
  const tags = ['div', 'span', 'button', 'p']
  for (const tag of tags) {
    it(`forwards empty class="" on <${tag}> as _mergeClass("", ...)`, () => {
      const source = `function Comp(props) { return <${tag} class="">x</${tag}> }`
      const output = transform(source)
      expect(output).toContain('_mergeClass("')
      expect(output).toContain('""')
      expect(output).not.toContain('_mergeClass(null')
      expect(output).toContain('props.class')
      expect(countMergeClassCalls(output)).toBe(1)
    })
  }
})

describe('class with special chars (dashes, colons, underscores)', () => {
  const cases = ['my-class', 'bg:red', 'under_score', 'a-b:c_d']
  for (const cls of cases) {
    it(`forwards class="${cls}" containing special chars`, () => {
      const source = `function Comp(props) { return <div class="${cls}">x</div> }`
      const output = transform(source)
      expect(output).toContain(`_mergeClass("${cls}`)
      expect(output).toContain('props.class')
      expect(countMergeClassCalls(output)).toBe(1)
    })
  }
})

describe('class as very long string literal', () => {
  const cases = [
    'a '.repeat(40).trim(),
    'x'.repeat(200),
    'flex items-center '.repeat(10).trim(),
    'btn '.repeat(30).trim(),
  ]
  for (const cls of cases) {
    it(`forwards a very long class string (len ${cls.length})`, () => {
      const source = `function Comp(props) { return <div class="${cls}">x</div> }`
      const output = transform(source)
      expect(output).toContain(`_mergeClass("${cls}`)
      expect(output).toContain('props.class')
      expect(countMergeClassCalls(output)).toBe(1)
    })
  }
})

describe('class with numbers', () => {
  const cases = ['col-span-12', 'grid-cols-3', 'p-4 m-2', 'text-2xl']
  for (const cls of cases) {
    it(`forwards class="${cls}" containing digits`, () => {
      const source = `function Comp(props) { return <div class="${cls}">x</div> }`
      const output = transform(source)
      expect(output).toContain(`_mergeClass("${cls}`)
      expect(output).toContain('props.class')
      expect(countMergeClassCalls(output)).toBe(1)
    })
  }
})

describe('class as single-char string literal', () => {
  const cases = ['x', 'y', 'z', 'a']
  for (const cls of cases) {
    it(`forwards single-char class="${cls}"`, () => {
      const source = `function Comp(props) { return <div class="${cls}">x</div> }`
      const output = transform(source)
      expect(output).toContain(`_mergeClass("${cls}`)
      expect(output).toContain('props.class')
      expect(countMergeClassCalls(output)).toBe(1)
    })
  }
})

describe('class with unicode characters', () => {
  it('forwards class with e-acute (U+00E9)', () => {
    const source = 'function Comp(props) { return <div class="\u00E9">x</div> }'
    const output = transform(source)
    expect(output).toContain('_mergeClass("\\xE9')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class with CJK characters', () => {
    const source = 'function Comp(props) { return <div class="\u4E2D\u6587">x</div> }'
    const output = transform(source)
    expect(output).toContain('_mergeClass("\\u4E2D\\u6587')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class with Cyrillic characters', () => {
    const source = 'function Comp(props) { return <div class="\u0410\u043B">x</div> }'
    const output = transform(source)
    expect(output).toContain('_mergeClass("\\u0410\\u043B')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class mixing ascii and CJK', () => {
    const source = 'function Comp(props) { return <div class="hello-\u4E16\u754C">x</div> }'
    const output = transform(source)
    expect(output).toContain('_mergeClass("hello-\\u4E16\\u754C')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('boolean class shorthand (class without value)', () => {
  const tags = ['div', 'span', 'button', 'p']
  for (const tag of tags) {
    it(`forwards boolean class shorthand on <${tag}> as _mergeClass(true, ...)`, () => {
      const source = `function Comp(props) { return <${tag} class>x</${tag}> }`
      const output = transform(source)
      expect(output).toContain('_mergeClass(true')
      expect(output).not.toContain('_mergeClass("true')
      expect(output).toContain('props.class')
      expect(countMergeClassCalls(output)).toBe(1)
    })
  }
})

describe('class={null}', () => {
  const tags = ['div', 'span', 'button', 'p']
  for (const tag of tags) {
    it(`forwards class={null} on <${tag}> as _mergeClass(null, ...)`, () => {
      const source = `function Comp(props) { return <${tag} class={null}>x</${tag}> }`
      const output = transform(source)
      expect(output).toContain('_mergeClass(null')
      expect(output).not.toContain('_mergeClass("null')
      expect(output).toContain('props.class')
      expect(countMergeClassCalls(output)).toBe(1)
    })
  }
})

describe('class={undefined}', () => {
  const tags = ['div', 'span', 'button', 'p']
  for (const tag of tags) {
    it(`forwards class={undefined} on <${tag}> as _mergeClass(undefined, ...)`, () => {
      const source = `function Comp(props) { return <${tag} class={undefined}>x</${tag}> }`
      const output = transform(source)
      expect(output).toContain('_mergeClass(undefined')
      expect(output).not.toContain('_mergeClass("undefined')
      expect(output).toContain('props.class')
      expect(countMergeClassCalls(output)).toBe(1)
    })
  }
})

describe('class as JSX expression container with a string', () => {
  const cases = ['btn', 'card large', 'flex', 'a-b']
  for (const cls of cases) {
    it(`extracts the string from class={"${cls}"}`, () => {
      const source = `function Comp(props) { return <div class={"${cls}"}>x</div> }`
      const output = transform(source)
      expect(output).toContain(`_mergeClass("${cls}`)
      expect(output).toContain('props.class')
      expect(countMergeClassCalls(output)).toBe(1)
    })
  }
})

describe('class as multi-line string literal', () => {
  it('forwards a two-line class string', () => {
    const source = `function Comp(props) { return <div class="a
b">x</div> }`
    const output = transform(source)
    expect(output).toContain('_mergeClass("a\\nb')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards a multi-line class with utility tokens', () => {
    const source = `function Comp(props) { return <div class="flex
items-center">x</div> }`
    const output = transform(source)
    expect(output).toContain('_mergeClass("flex\\nitems-center')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards a four-line class string', () => {
    const source = `function Comp(props) { return <div class="a
b
c
d">x</div> }`
    const output = transform(source)
    expect(output).toContain('_mergeClass("a\\nb\\nc\\nd')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards a class string with a trailing newline', () => {
    const source = `function Comp(props) { return <div class="a
">x</div> }`
    const output = transform(source)
    expect(output).toContain('_mergeClass("a\\n')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('class with escaped quotes', () => {
  const cases = ['it\'s', 'a\'b\'c', 'don\'t stop']
  for (const cls of cases) {
    it(`forwards class containing an apostrophe: ${cls}`, () => {
      const source = `function Comp(props) { return <div class="${cls}">x</div> }`
      const output = transform(source)
      expect(output).toContain(`_mergeClass("${cls}`)
      expect(output).toContain('props.class')
      expect(countMergeClassCalls(output)).toBe(1)
    })
  }

  it('forwards class with escaped double quotes via expression container', () => {
    const source = 'function Comp(props) { return <div class={"say \\"hi\\""}>x</div> }'
    const output = transform(source)
    expect(output).toContain('_mergeClass("say')
    expect(output).toContain('say \\"hi\\"')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('style is independently forwarded when class is a string', () => {
  it('forwards both a class string and a style object', () => {
    const source = `function Comp(props) { return <div class="btn" style={{ color: 'red' }}>x</div> }`
    const output = transform(source)
    expect(output).toContain('_mergeClass("btn')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('color')
    expect(output).toContain('red')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards both a class string and a style string', () => {
    const source = `function Comp(props) { return <div class="card" style="color:red">x</div> }`
    const output = transform(source)
    expect(output).toContain('_mergeClass("card')
    expect(output).toContain('props.style')
    expect(output).toContain('color:red')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards style with null base when only class is present', () => {
    const source = `function Comp(props) { return <div class="btn">x</div> }`
    const output = transform(source)
    expect(output).toContain('_mergeClass("btn')
    expect(output).toContain('_mergeStyle(null')
    expect(output).toContain('props.style')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a class string alongside a camelCase style', () => {
    const source = `function Comp(props) { return <div class="btn" style={{ backgroundColor: 'blue' }}>x</div> }`
    const output = transform(source)
    expect(output).toContain('_mergeClass("btn')
    expect(output).toContain('backgroundColor')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})
