import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, transform } from './_helpers'

describe('typescript syntax — forwarding works alongside TS type annotations', () => {
  describe('basic type annotations', () => {
    it('1. function Card(props: Props) — type annotation preserved, class forwarded', () => {
      const out = transform('function Card(props: Props) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('props: Props')
      expect(out).toContain('_mergeClass("base", props.class)')
    })

    it('2. function Card(props: { class?: string }) — inline object type preserved', () => {
      const out = transform('function Card(props: { class?: string }) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('props: {')
      expect(out).toContain('class?: string')
    })

    it('3. function Card(props: { class?: string; style?: string }) — multiple optional members preserved', () => {
      const out = transform('function Card(props: { class?: string; style?: string }) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('class?: string')
      expect(out).toContain('style?: string')
    })

    it('4. function Card(props: Props) with existing style — style merged with base value', () => {
      const out = transform('function Card(props: Props) { return <div style="color:red">x</div> }')
      expect(out).toContain('_mergeStyle("color:red", props.style)')
      expect(out).toContain('_mergeClass(null, props.class)')
    })

    it('5. function Card(props: Props) with both class and style — both merged', () => {
      const out = transform('function Card(props: Props) { return <div class="base" style="color:red">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('_mergeClass("base", props.class)')
      expect(out).toContain('_mergeStyle("color:red", props.style)')
    })

    it('6. function Card(props: Props) with no class/style attr — both injected with null base', () => {
      const out = transform('function Card(props: Props) { return <div>x</div> }')
      expect(out).toContain('_mergeClass(null, props.class)')
      expect(out).toContain('_mergeStyle(null, props.style)')
    })

    it('7. function Card(props: { readonly class?: string }) — readonly modifier preserved', () => {
      const out = transform('function Card(props: { readonly class?: string }) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('readonly class?')
    })
  })

  describe('generic type parameters', () => {
    it('8. function Card<T>(props: T) — single generic preserved', () => {
      const out = transform('function Card<T>(props: T) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('Card<T>(props: T)')
    })

    it('9. function Card<T extends Component>(props: T) — generic constraint preserved', () => {
      const out = transform('function Card<T extends Component>(props: T) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('T extends Component')
    })

    it('10. function Card<T = string>(props: T) — default generic preserved', () => {
      const out = transform('function Card<T = string>(props: T) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('T = string')
    })

    it('11. function Card<T, U>(props: T) — multiple generics preserved', () => {
      const out = transform('function Card<T, U>(props: T) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('T, U')
    })

    it('12. function Card<A, B, C>(props: A) — three generics preserved', () => {
      const out = transform('function Card<A, B, C>(props: A) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('A, B, C')
    })

    it('13. function Card<const T>(props: T) — const type parameter preserved', () => {
      const out = transform('function Card<const T>(props: T) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('const T')
    })

    it('14. function Card<T extends { class?: string }>(props: T) — inline constraint preserved', () => {
      const out = transform('function Card<T extends { class?: string }>(props: T) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('T extends')
      expect(out).toContain('class?: string')
    })
  })

  describe('const-typed arrow components', () => {
    it('15. const Card: Component = (props) => — type annotation on declarator preserved', () => {
      const out = transform('const Card: Component = (props) => <div class="base">x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('Card: Component')
      expect(out).toContain('_mergeClass("base", props.class)')
    })

    it('16. const Card: Component<Props> = (props) => — generic type annotation preserved', () => {
      const out = transform('const Card: Component<Props> = (props) => <div class="base">x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('Component<Props>')
    })

    it('17. export const Card: Component = (props) => — exported typed const preserved', () => {
      const out = transform('export const Card: Component = (props) => <div class="base">x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('export const Card: Component')
    })

    it('18. const Card: Component = function (props) — typed const with function expression', () => {
      const out = transform('const Card: Component = function (props) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('Card: Component = function')
    })

    it('19. export default function Card(props: Props) — default export with annotation preserved', () => {
      const out = transform('export default function Card(props: Props) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('export default function Card(props: Props)')
    })
  })

  describe('interface & type alias props', () => {
    it('20. interface Props declared before component — interface preserved', () => {
      const out = transform('interface Props { class?: string }\nfunction Card(props: Props) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('interface Props')
      expect(out).toContain('class?: string')
    })

    it('21. type Props = { class?: string } — type alias preserved', () => {
      const out = transform('type Props = { class?: string }\nfunction Card(props: Props) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('type Props =')
      expect(out).toContain('class?: string')
    })

    it('22. interface with method signature — call signature preserved', () => {
      const out = transform('interface Props { onClick(): void; class?: string }\nfunction Card(props: Props) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('onClick(): void')
    })

    it('23. type alias with nested object — nested shape preserved', () => {
      const out = transform('type Props = { cls: { base: string } }\nfunction Card(props: Props) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('cls: {')
      expect(out).toContain('base: string')
    })
  })

  describe('union & intersection types', () => {
    it('24. function Card(props: A | B) — union type preserved', () => {
      const out = transform('function Card(props: A | B) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('props: A | B')
    })

    it('25. function Card(props: A & B) — intersection type preserved', () => {
      const out = transform('function Card(props: A & B) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('props: A & B')
    })

    it('26. function Card(props: A | B | C) — union of three preserved', () => {
      const out = transform('function Card(props: A | B | C) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('A | B | C')
    })

    it('27. function Card(props: { x: "a" | "b" }) — literal union preserved', () => {
      const out = transform('function Card(props: { x: "a" | "b" }) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('"a" | "b"')
    })
  })

  describe('utility types', () => {
    it('28. function Card(props: Partial<Props>) — Partial preserved', () => {
      const out = transform('function Card(props: Partial<Props>) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('Partial<Props>')
    })

    it('29. function Card(props: Pick<Props, "class">) — Pick preserved', () => {
      const out = transform('function Card(props: Pick<Props, "class">) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('Pick<Props, "class">')
    })

    it('30. function Card(props: Omit<Props, "style">) — Omit preserved', () => {
      const out = transform('function Card(props: Omit<Props, "style">) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('Omit<Props, "style">')
    })

    it('31. function Card(props: Record<string, any>) — Record preserved', () => {
      const out = transform('function Card(props: Record<string, any>) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('Record<string, any>')
    })

    it('32. function Card(props: ReturnType<typeof fn>) — ReturnType with typeof preserved', () => {
      const out = transform('function Card(props: ReturnType<typeof fn>) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('ReturnType<typeof fn>')
    })
  })

  describe('enums', () => {
    it('33. enum Color { Red } used in props — enum declaration preserved', () => {
      const out = transform('enum Color { Red }\nfunction Card(props: { c: Color }) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('enum Color')
      expect(out).toContain('Red')
    })

    it('34. const enum E { A } used in props — const enum preserved', () => {
      const out = transform('const enum E { A }\nfunction Card(props: { e: E }) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('const enum E')
    })
  })

  describe('type assertions & non-null', () => {
    it('35. type assertion in JSX handler (e as MouseEvent) preserved', () => {
      const out = transform('function Card(props) { return <div class="base" onClick={e => (e as MouseEvent).preventDefault()}>x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('e as MouseEvent')
    })

    it('36. non-null assertion as class base value preserved', () => {
      const out = transform('function Card(props) { return <div class={props.cls!}>x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('_mergeClass(props.cls!, props.class)')
    })

    it('37. standalone "as const" expression preserved alongside forwarding', () => {
      const out = transform('const x = "a" as const\nfunction Card(props) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('as const')
    })

    it('38. "as const" inside class attribute preserved within merge', () => {
      const out = transform('function Card(props) { return <div class={"base" as const}>x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('_mergeClass("base" as const, props.class)')
    })

    it('39. type assertion in component body (as string[]) preserved', () => {
      const out = transform('function Card(props) { const arr = props.items as string[]; return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('as string[]')
    })

    it('40. non-null assertion in unrelated JSX attribute preserved', () => {
      const out = transform('function Card(props) { return <div class="base" data-id={props.id!}>x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('props.id!')
    })
  })

  describe('satisfies operator', () => {
    it('41. satisfies on object literal preserved alongside forwarding', () => {
      const out = transform('const config = { class: "x" } satisfies Props\nfunction Card(props: Props) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('satisfies Props')
    })

    it('42. satisfies inside JSX class attribute preserved within merge', () => {
      const out = transform('function Card(props) { return <div class={{ color: "red" } satisfies Style}>x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('satisfies Style')
    })

    it('43. satisfies on arrow function expression preserved alongside forwarding', () => {
      const out = transform('const fn = (() => {}) satisfies Fn\nfunction Card(props) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('satisfies Fn')
    })
  })

  describe('template literal types', () => {
    /* eslint-disable no-template-curly-in-string -- these strings intentionally embed TS template-literal-type syntax */
    it('44. template literal type `class-${string}` preserved', () => {
      const out = transform('type T = `class-${string}`\nfunction Card(props: { c: T }) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('`class-${string}`')
    })

    it('45. template literal type with prefix and suffix preserved', () => {
      const out = transform('type T = `pre-${string}-post`\nfunction Card(props: { c: T }) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('`pre-${string}-post`')
    })
    /* eslint-enable no-template-curly-in-string */
  })

  describe('mapped & conditional types', () => {
    it('46. mapped type { [K in keyof Props]?: string } preserved', () => {
      const out = transform('type M = { [K in keyof Props]?: string }\nfunction Card(props: M) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('in keyof Props')
    })

    it('47. conditional type Props extends X ? true : false preserved', () => {
      const out = transform('type C = Props extends { class: string } ? true : false\nfunction Card(props: C) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('? true : false')
    })

    it('48. infer type preserved alongside forwarding', () => {
      const out = transform('type T = infer U\nfunction Card(props: { c: T }) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('infer U')
    })

    it('49. keyof type query preserved alongside forwarding', () => {
      const out = transform('type K = keyof Props\nfunction Card(props: { c: K }) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('keyof Props')
    })
  })

  describe('index signatures', () => {
    it('50. string index signature { [k: string]: number } preserved', () => {
      const out = transform('type S = { [k: string]: number }\nfunction Card(props: S) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('[k: string]')
    })

    it('51. number index signature { [k: number]: string } preserved', () => {
      const out = transform('type S = { [k: number]: string }\nfunction Card(props: S) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('[k: number]')
    })

    it('52. unique symbol index signature preserved', () => {
      const out = transform('function Card(props: { [k: unique symbol]: string }) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('unique symbol')
    })
  })

  describe('optional chaining in TS', () => {
    it('53. single optional chain props?.name preserved alongside forwarding', () => {
      const out = transform('function Card(props) { return <div class="base">{props?.name}</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('props?.name')
    })

    it('54. chained optional access props?.obj?.val preserved', () => {
      const out = transform('function Card(props) { return <div class="base">{props?.obj?.val}</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('props?.obj?.val')
    })

    it('55. optional element access props?.items?.[0] preserved', () => {
      const out = transform('function Card(props) { return <div class="base">{props?.items?.[0]}</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('props?.items?.[')
    })
  })

  describe('namespaces & modules', () => {
    it('56. namespace with exported component function — inner function forwarded', () => {
      const out = transform('namespace NS { export function Card(props) { return <div class="base">x</div> } }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('namespace NS')
      expect(out).toContain('_mergeClass("base", props.class)')
    })

    it('57. declare module with function signature — no transform, no runtime import', () => {
      const out = transform('declare module "x" { function Card(props: Props): void }')
      expect(countMergeClassCalls(out)).toBe(0)
      expect(out).not.toContain('solid-inheritattrs/runtime')
      expect(out).toContain('declare module')
    })

    it('58. function merged with namespace — component forwarded, namespace preserved', () => {
      const out = transform('function Card(props) { return <div class="base">x</div> }\nnamespace Card { export const x = 1 }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('namespace Card')
      expect(out).toContain('_mergeClass("base", props.class)')
    })

    it('59. module augmentation with no component — no transform, no runtime import', () => {
      const out = transform('declare module "solid-js" { interface X {} }')
      expect(countMergeClassCalls(out)).toBe(0)
      expect(out).not.toContain('solid-inheritattrs/runtime')
      expect(out).toContain('declare module')
    })
  })

  describe('type-only imports/exports', () => {
    it('60. import type { Props } then used as annotation — import type preserved', () => {
      const out = transform('import type { Props } from "./p"\nfunction Card(props: Props) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('import type { Props }')
    })

    it('61. import type default then used as annotation — default type import preserved', () => {
      const out = transform('import type P from "./p"\nfunction Card(props: P) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('import type P')
    })

    it('62. type alias with export type re-export — export type preserved alongside forwarding', () => {
      const out = transform('type Props = { class?: string }\nexport type { Props }\nfunction Card(props: Props) { return <div class="base">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain('export type { Props }')
    })
  })

  describe('parser boundary — unsupported TS syntax', () => {
    it('63. decorators are not enabled — transform throws a parse error', () => {
      expect(() => transform('@Component\nclass C { render(props) { return <div class="base">x</div> } }')).toThrow()
    })

    it('64. angle-bracket type assertion is ambiguous in TSX — transform throws a parse error', () => {
      expect(() => transform('function Card(props) { const x = <Props>{}; return <div class="base">x</div> }')).toThrow()
    })
  })
})
