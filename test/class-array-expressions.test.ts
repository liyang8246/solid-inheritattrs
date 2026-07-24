import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, transform } from './_helpers'

/**
 * Asserts that a component with the given source forwards its `class` attribute
 * to the root DOM element, wrapping the existing class expression in `_mergeClass`.
 * The `fragment` should be a substring that uniquely identifies the preserved
 * array expression inside the wrapped `_mergeClass(<expr>, props.class)` call.
 *
 * NOTE: never reference `props.class` inside the class expression — the plugin
 * treats any `props.class` member access in the existing value as "already
 * forwarded" and skips the attribute, which would break these assertions.
 */
function expectClassForwarded(code: string, fragment: string): void {
  const out = transform(code)
  expect(countMergeClassCalls(out)).toBe(1)
  expect(out).toContain('props.class)')
  expect(out).toContain(fragment)
}

describe('array join expressions', () => {
  it('forwards two-element array join with space', () => {
    expectClassForwarded(
      `const C = (props) => <div class={['a', 'b'].join(' ')}>x</div>`,
      `['a', 'b'].join(' ')`,
    )
  })

  it('forwards three-element array join with space', () => {
    expectClassForwarded(
      `const C = (props) => <div class={['a', 'b', 'c'].join(' ')}>x</div>`,
      `['a', 'b', 'c'].join(' ')`,
    )
  })

  it('forwards array join with dash separator', () => {
    expectClassForwarded(
      `const C = (props) => <div class={['x', 'y'].join('-')}>x</div>`,
      `['x', 'y'].join('-')`,
    )
  })

  it('forwards array join with comma separator', () => {
    expectClassForwarded(
      `const C = (props) => <div class={['x', 'y'].join(',')}>x</div>`,
      `['x', 'y'].join(',')`,
    )
  })

  it('forwards array join with empty separator', () => {
    expectClassForwarded(
      `const C = (props) => <div class={['x', 'y'].join('')}>x</div>`,
      `['x', 'y'].join('')`,
    )
  })
})

describe('filter(Boolean).join expressions', () => {
  it('forwards filter(Boolean).join on identifier', () => {
    expectClassForwarded(
      `const C = (props) => <div class={arr.filter(Boolean).join(' ')}>x</div>`,
      `.filter(Boolean).join(' ')`,
    )
  })

  it('forwards filter(Boolean).join on array literal', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[a, b].filter(Boolean).join(' ')}>x</div>`,
      `[a, b].filter(Boolean)`,
    )
  })

  it('forwards filter(predicate).join', () => {
    expectClassForwarded(
      `const C = (props) => <div class={items.filter(i => i.active).join(' ')}>x</div>`,
      `.filter(i => i.active)`,
    )
  })
})

describe('map().join expressions', () => {
  it('forwards map(member).join', () => {
    expectClassForwarded(
      `const C = (props) => <div class={items.map(i => i.name).join(' ')}>x</div>`,
      `.map(i => i.name)`,
    )
  })

  it('forwards map(member).join with comma', () => {
    expectClassForwarded(
      `const C = (props) => <div class={list.map(x => x.id).join(',')}>x</div>`,
      `.map(x => x.id)`,
    )
  })

  it('forwards map(String).join', () => {
    expectClassForwarded(
      `const C = (props) => <div class={arr.map(String).join(' ')}>x</div>`,
      `.map(String)`,
    )
  })
})

describe('reduce expressions', () => {
  it('forwards reduce with no initial value', () => {
    expectClassForwarded(
      `const C = (props) => <div class={arr.reduce((a, b) => a + ' ' + b)}>x</div>`,
      `.reduce((a, b) =>`,
    )
  })

  it('forwards reduce with dash accumulator', () => {
    expectClassForwarded(
      `const C = (props) => <div class={list.reduce((acc, x) => acc + '-' + x, '')}>x</div>`,
      `.reduce((acc, x) =>`,
    )
  })

  it('forwards reduce with empty-string initial value', () => {
    expectClassForwarded(
      `const C = (props) => <div class={items.reduce((p, c) => p + c, '')}>x</div>`,
      `.reduce((p, c) =>`,
    )
  })
})

describe('array literal expressions', () => {
  it('forwards plain string array literal', () => {
    expectClassForwarded(
      `const C = (props) => <div class={['a', 'b']}>x</div>`,
      `['a', 'b']`,
    )
  })

  it('forwards mixed string and identifier array literal', () => {
    expectClassForwarded(
      `const C = (props) => <div class={['btn', size]}>x</div>`,
      `['btn', size]`,
    )
  })

  it('forwards three-element array literal', () => {
    expectClassForwarded(
      `const C = (props) => <div class={['x', 'y', 'z']}>x</div>`,
      `['x', 'y', 'z']`,
    )
  })

  it('forwards identifier-first array literal', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[variant, 'card']}>x</div>`,
      `[variant, 'card']`,
    )
  })
})

describe('array spread expressions', () => {
  it('forwards array with spread in the middle', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[a, ...rest, c]}>x</div>`,
      `[a, ...rest, c]`,
    )
  })

  it('forwards array with trailing spread', () => {
    expectClassForwarded(
      `const C = (props) => <div class={['base', ...mods]}>x</div>`,
      `['base', ...mods]`,
    )
  })

  it('forwards array with leading spread', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[...base, 'extra']}>x</div>`,
      `[...base, 'extra']`,
    )
  })

  it('forwards array with two spreads', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[...first, ...second]}>x</div>`,
      `[...first, ...second]`,
    )
  })
})

describe('array concat expressions', () => {
  it('forwards identifier.concat(identifier).join', () => {
    expectClassForwarded(
      `const C = (props) => <div class={base.concat(extra).join(' ')}>x</div>`,
      `.concat(extra)`,
    )
  })

  it('forwards literal.concat(identifier).join', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[a].concat(b).join(' ')}>x</div>`,
      `[a].concat(b)`,
    )
  })

  it('forwards concat with array literal argument', () => {
    expectClassForwarded(
      `const C = (props) => <div class={arr.concat(['tail']).join(' ')}>x</div>`,
      `concat(['tail'])`,
    )
  })
})

describe('array with ternary elements', () => {
  it('forwards single ternary element array', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[cond ? 'x' : 'y'].join(' ')}>x</div>`,
      `[cond ? 'x' : 'y']`,
    )
  })

  it('forwards ternary as second element', () => {
    expectClassForwarded(
      `const C = (props) => <div class={['base', active ? 'on' : 'off'].join(' ')}>x</div>`,
      `active ? 'on' : 'off'`,
    )
  })

  it('forwards ternary as first element', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[show ? 'visible' : 'hidden', 'base'].join(' ')}>x</div>`,
      `show ? 'visible' : 'hidden'`,
    )
  })

  it('forwards single-element ternary array', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[a ? 'A' : 'B'].join(' ')}>x</div>`,
      `[a ? 'A' : 'B']`,
    )
  })
})

describe('array with signal and call elements', () => {
  it('forwards array of single signal call', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[signal()].join(' ')}>x</div>`,
      `[signal()]`,
    )
  })

  it('forwards string then signal call', () => {
    expectClassForwarded(
      `const C = (props) => <div class={['base', count()].join(' ')}>x</div>`,
      `['base', count()]`,
    )
  })

  it('forwards signal call then string', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[getColor(), 'btn'].join(' ')}>x</div>`,
      `[getColor(), 'btn']`,
    )
  })

  it('forwards two signal calls', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[theme(), mode()].join(' ')}>x</div>`,
      `[theme(), mode()]`,
    )
  })
})

describe('array with member access elements', () => {
  it('forwards two member accesses', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[obj.x, obj.y].join(' ')}>x</div>`,
      `[obj.x, obj.y]`,
    )
  })

  it('forwards string then member access', () => {
    expectClassForwarded(
      `const C = (props) => <div class={['base', config.size].join(' ')}>x</div>`,
      `['base', config.size]`,
    )
  })

  it('forwards member access then string', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[state.value, 'tail'].join(' ')}>x</div>`,
      `[state.value, 'tail']`,
    )
  })

  it('forwards two user member accesses', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[user.name, user.role].join(' ')}>x</div>`,
      `[user.name, user.role]`,
    )
  })
})

describe('nested array and flat expressions', () => {
  it('forwards nested number arrays flat().join', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[[1, 2], [3, 4]].flat().join('-')}>x</div>`,
      `[[1, 2], [3, 4]].flat()`,
    )
  })

  it('forwards nested identifier arrays flat().join', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[[a, b], [c]].flat().join(' ')}>x</div>`,
      `[[a, b], [c]].flat()`,
    )
  })

  it('forwards flat with depth argument', () => {
    expectClassForwarded(
      `const C = (props) => <div class={nested.flat(2).join('-')}>x</div>`,
      `.flat(2)`,
    )
  })

  it('forwards flat with Infinity depth', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[a, [b, [c]]].flat(Infinity).join(' ')}>x</div>`,
      `.flat(Infinity)`,
    )
  })
})

describe('array with template literal elements', () => {
  it('forwards single template literal element', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[\`btn-\${size}\`].join(' ')}>x</div>`,
      `\`btn-\${size}\``,
    )
  })

  it('forwards template literal with trailing word', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[\`card-\${variant} card\`].join(' ')}>x</div>`,
      `\`card-\${variant} card\``,
    )
  })

  it('forwards two template literal elements', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[\`a-\${x}\`, \`b-\${y}\`].join(' ')}>x</div>`,
      `\`b-\${y}\``,
    )
  })

  it('forwards template literal with leading interpolation', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[\`\${prefix}-item\`].join(' ')}>x</div>`,
      `\`\${prefix}-item\``,
    )
  })
})

describe('array with function call elements', () => {
  it('forwards two getClass calls', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[getClass('a'), getClass('b')].join(' ')}>x</div>`,
      `getClass('b')`,
    )
  })

  it('forwards two pad calls', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[pad('x'), pad('y')].join(' ')}>x</div>`,
      `pad('y')`,
    )
  })

  it('forwards array of getClasses flattened', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[getClasses()].flat().join(' ')}>x</div>`,
      `[getClasses()].flat()`,
    )
  })

  it('forwards two wrap calls', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[wrap('base'), wrap('ext')].join(' ')}>x</div>`,
      `wrap('ext')`,
    )
  })
})

describe('array length and index access', () => {
  it('forwards last element via length', () => {
    expectClassForwarded(
      `const C = (props) => <div class={arr[arr.length - 1]}>x</div>`,
      `arr.length - 1`,
    )
  })

  it('forwards first element index', () => {
    expectClassForwarded(
      `const C = (props) => <div class={list[0]}>x</div>`,
      `list[0]`,
    )
  })

  it('forwards dynamic index access', () => {
    expectClassForwarded(
      `const C = (props) => <div class={items[index]}>x</div>`,
      `items[index]`,
    )
  })
})

describe('set spread expressions', () => {
  it('forwards spread of new Set from identifier', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[...new Set(arr)].join(' ')}>x</div>`,
      `[...new Set(arr)]`,
    )
  })

  it('forwards spread of new Set with dash join', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[...new Set(list)].join('-')}>x</div>`,
      `[...new Set(list)]`,
    )
  })

  it('forwards spread of existing set', () => {
    expectClassForwarded(
      `const C = (props) => <div class={[...set].join(' ')}>x</div>`,
      `[...set]`,
    )
  })
})

describe('object keys join expressions', () => {
  it('forwards Object.keys(obj).join with space', () => {
    expectClassForwarded(
      `const C = (props) => <div class={Object.keys(obj).join(' ')}>x</div>`,
      `Object.keys(obj)`,
    )
  })

  it('forwards Object.keys(style).join with semicolon', () => {
    expectClassForwarded(
      `const C = (props) => <div class={Object.keys(style).join(';')}>x</div>`,
      `Object.keys(style)`,
    )
  })
})

describe('array from join expressions', () => {
  it('forwards Array.from(set).join with space', () => {
    expectClassForwarded(
      `const C = (props) => <div class={Array.from(set).join(' ')}>x</div>`,
      `Array.from(set)`,
    )
  })

  it('forwards Array.from(arr).join with comma', () => {
    expectClassForwarded(
      `const C = (props) => <div class={Array.from(arr).join(',')}>x</div>`,
      `Array.from(arr)`,
    )
  })
})

describe('sort and slice expressions', () => {
  it('forwards arr.sort().join', () => {
    expectClassForwarded(
      `const C = (props) => <div class={arr.sort().join(' ')}>x</div>`,
      `arr.sort()`,
    )
  })

  it('forwards list.slice(1).join', () => {
    expectClassForwarded(
      `const C = (props) => <div class={list.slice(1).join(' ')}>x</div>`,
      `list.slice(1)`,
    )
  })
})

describe('flatMap expressions', () => {
  it('forwards arr.flatMap(predicate).join', () => {
    expectClassForwarded(
      `const C = (props) => <div class={arr.flatMap(x => [x]).join(' ')}>x</div>`,
      `.flatMap(x => [x])`,
    )
  })
})

describe('find with fallback expressions', () => {
  it('forwards find() || fallback', () => {
    expectClassForwarded(
      `const C = (props) => <div class={arr.find(x => x) || 'default'}>x</div>`,
      `|| 'default'`,
    )
  })
})

describe('includes ternary expressions', () => {
  it('forwards includes() ternary', () => {
    expectClassForwarded(
      `const C = (props) => <div class={arr.includes('x') ? 'has' : 'none'}>x</div>`,
      `? 'has' : 'none'`,
    )
  })
})
