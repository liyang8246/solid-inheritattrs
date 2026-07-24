import { describe, expect, it } from 'vitest'
import { countMergeStyleCalls, transform } from './_helpers'

// 64 tests covering string style values forwarded via _mergeStyle(base, props.style).
// The plugin rewrites style="..." into style={_mergeStyle("...", props.style)}; a
// missing style attribute is added as style={_mergeStyle(null, props.style)}.
// Assertions check the `_mergeStyle("value` prefix WITHOUT a closing quote
// (robust against trailing content). Degenerate bases (null / undefined / empty
// string) use dedicated assertions. Every test also confirms exactly one
// mergeStyle call and that props.style is the incoming argument.

function assertFwdStyle(css: string): void {
  const output = transform(`function Comp(props) { return <div style="${css}">x</div> }`)
  expect(output).toContain(`_mergeStyle("${css}"`)
  expect(output).toContain('props.style')
  expect(countMergeStyleCalls(output)).toBe(1)
}

function assertFwdStyleExpr(css: string): void {
  const output = transform(`function Comp(props) { return <div style={"${css}"}>x</div> }`)
  expect(output).toContain(`_mergeStyle("${css}"`)
  expect(output).toContain('props.style')
  expect(countMergeStyleCalls(output)).toBe(1)
}

const LONG = 'color:red;background:blue;font-size:14px;margin:10px;padding:20px;border:1px solid black;display:flex;flex-direction:column;align-items:center;justify-content:space-between;width:100%;height:100vh;overflow:hidden;position:relative;top:0;left:0;right:0;bottom:0;z-index:10;opacity:0.5;visibility:visible;pointer-events:none;cursor:pointer;transition:all 0.3s ease;transform:translate(10px, 20px) rotate(45deg) scale(1.5)'

describe('style as single-property string literal', () => {
  const cases = [
    'color:red',
    'color: red',
    'background:blue',
    'font-size:14px',
    'margin:10px',
    'width:100%',
    'height:100vh',
  ]
  for (const css of cases) {
    it(`forwards style="${css}" as the first mergeStyle arg`, () => {
      assertFwdStyle(css)
    })
  }
})

describe('style as multi-property string literal', () => {
  const cases = [
    'color:red;font-size:14px',
    'color: red; font-size: 14px',
    'color:red;font-size:14px;margin:10px',
    'color:red; font-size:14px;margin: 10px',
    'color:red;background:blue;font-size:14px;margin:10px;padding:20px',
    'color:red;background:blue;display:flex',
    'width:100px;height:50vh;margin:1em;padding:2rem',
  ]
  for (const css of cases) {
    it(`forwards multi-property style="${css}"`, () => {
      assertFwdStyle(css)
    })
  }
})

describe('style string with semicolon variations', () => {
  const cases = [
    'color:red;font-size:14px;',
    ';color:red;font-size:14px',
    'color:red;;font-size:14px',
  ]
  for (const css of cases) {
    it(`forwards style with semicolon variation "${css}"`, () => {
      assertFwdStyle(css)
    })
  }
})

describe('style string empty and whitespace-only', () => {
  it('forwards empty style="" as _mergeStyle("", ...)', () => {
    const output = transform(`function Comp(props) { return <div style="">x</div> }`)
    expect(output).toContain('_mergeStyle("')
    expect(output).toContain('""')
    expect(output).not.toContain('_mergeStyle(null')
    expect(output).toContain('props.style')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  const cases = [' ', ';', ';;']
  for (const css of cases) {
    it(`forwards whitespace/semicolon-only style="${css}"`, () => {
      assertFwdStyle(css)
    })
  }
})

describe('style string with !important', () => {
  const cases = [
    'color:red !important',
    'color:red !important;font-size:14px !important',
    'color: red !important',
  ]
  for (const css of cases) {
    it(`forwards style with !important "${css}"`, () => {
      assertFwdStyle(css)
    })
  }
})

describe('style string with vendor prefixes', () => {
  const cases = [
    '-webkit-transform:rotate(45deg)',
    '-moz-appearance:none',
    '-ms-flex-align:center',
    '-webkit-transition:all 0.3s ease',
  ]
  for (const css of cases) {
    it(`forwards vendor-prefixed style="${css}"`, () => {
      assertFwdStyle(css)
    })
  }
})

describe('style string with gradients', () => {
  const cases = [
    'background:linear-gradient(to right, red, blue)',
    'background:radial-gradient(circle, red, blue)',
    'background:conic-gradient(from 0deg, red, blue)',
    'background:linear-gradient(to right, red 0%, green 50%, blue 100%)',
  ]
  for (const css of cases) {
    it(`forwards gradient style="${css}"`, () => {
      assertFwdStyle(css)
    })
  }
})

describe('style string with calc()', () => {
  const cases = [
    'width:calc(100% - 20px)',
    'width:calc(calc(100% - 10px) / 2)',
    'width:calc(100vw - 200px)',
  ]
  for (const css of cases) {
    it(`forwards calc() style="${css}"`, () => {
      assertFwdStyle(css)
    })
  }
})

describe('style string with url()', () => {
  const cases = [
    'background:url(img.png)',
    'background:url(\'img.png\')',
    'background:url(../images/bg.png)',
  ]
  for (const css of cases) {
    it(`forwards url() style="${css}"`, () => {
      assertFwdStyle(css)
    })
  }
})

describe('style string with transform', () => {
  const cases = [
    'transform:translate(10px, 20px)',
    'transform:rotate(45deg) scale(2)',
    'transform:matrix(1, 0, 0, 1, 50, 100)',
  ]
  for (const css of cases) {
    it(`forwards transform style="${css}"`, () => {
      assertFwdStyle(css)
    })
  }
})

describe('style string with animation', () => {
  const cases = [
    'animation:spin 2s linear infinite',
    'animation:3s ease-in 1s infinite reverse both running slidein',
  ]
  for (const css of cases) {
    it(`forwards animation style="${css}"`, () => {
      assertFwdStyle(css)
    })
  }
})

describe('style string with transition', () => {
  const cases = [
    'transition:all 0.3s ease',
    'transition:color 0.3s, background 0.5s',
  ]
  for (const css of cases) {
    it(`forwards transition style="${css}"`, () => {
      assertFwdStyle(css)
    })
  }
})

describe('style string with color functions', () => {
  const cases = [
    'color:rgba(255,0,0,0.5)',
    'color:hsla(120,100%,50%,0.3)',
    'color:#ff0000',
  ]
  for (const css of cases) {
    it(`forwards color function style="${css}"`, () => {
      assertFwdStyle(css)
    })
  }
})

describe('style string with CSS custom properties', () => {
  const cases = [
    '--my-var:red',
    'color:var(--my-color)',
    '--a:red;--b:blue;color:var(--a)',
  ]
  for (const css of cases) {
    it(`forwards custom property style="${css}"`, () => {
      assertFwdStyle(css)
    })
  }
})

describe('style string with clip-path', () => {
  const cases = [
    'clip-path:circle(50%)',
    'clip-path:polygon(0 0, 100% 0, 50% 100%)',
  ]
  for (const css of cases) {
    it(`forwards clip-path style="${css}"`, () => {
      assertFwdStyle(css)
    })
  }
})

describe('style string with grid-template', () => {
  const cases = [
    'grid-template-columns:1fr 2fr 1fr',
    'grid-template-areas:\'a a\' \'b c\'',
  ]
  for (const css of cases) {
    it(`forwards grid-template style="${css}"`, () => {
      assertFwdStyle(css)
    })
  }
})

describe('style string with misc properties', () => {
  const cases = [
    'border:1px solid black',
    'box-shadow:0 4px 8px rgba(0,0,0,0.2)',
    'filter:blur(4px) brightness(1.2)',
  ]
  for (const css of cases) {
    it(`forwards misc style="${css}"`, () => {
      assertFwdStyle(css)
    })
  }
})

describe('style string as very long literal', () => {
  it('forwards a very long style string verbatim', () => {
    assertFwdStyle(LONG)
  })
})

describe('style as JSX expression container with a string', () => {
  const cases = [
    'color:red',
    'color:red;font-size:14px',
  ]
  for (const css of cases) {
    it(`extracts the string from style={"${css}"}`, () => {
      assertFwdStyleExpr(css)
    })
  }
})

describe('style string as multi-line literal', () => {
  it('forwards a two-line style string', () => {
    const output = transform(`function Comp(props) { return <div style="color:red;\nfont-size:14px">x</div> }`)
    expect(output).toContain('_mergeStyle("color:red;\\nfont-size:14px')
    expect(output).toContain('props.style')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('style={null}', () => {
  it('forwards style={null} as _mergeStyle(null, ...)', () => {
    const output = transform(`function Comp(props) { return <div style={null}>x</div> }`)
    expect(output).toContain('_mergeStyle(null')
    expect(output).not.toContain('_mergeStyle("null')
    expect(output).toContain('props.style')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('style={undefined}', () => {
  it('forwards style={undefined} as _mergeStyle(undefined, ...)', () => {
    const output = transform(`function Comp(props) { return <div style={undefined}>x</div> }`)
    expect(output).toContain('_mergeStyle(undefined')
    expect(output).not.toContain('_mergeStyle("undefined')
    expect(output).toContain('props.style')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})
