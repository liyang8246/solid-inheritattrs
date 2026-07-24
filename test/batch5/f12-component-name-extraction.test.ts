import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

describe('getComponentName via non-DOM root errors', () => {
  it('extracts name from named function declaration', () => {
    const code = `function MyCard(props) { return <Show /> }`
    expect(() => transform(code)).toThrow(/MyCard/)
  })

  it('extracts name from arrow function assigned to const', () => {
    const code = `const MyCard = (props) => <Show />`
    expect(() => transform(code)).toThrow(/MyCard/)
  })

  it('extracts name from function expression assigned to const', () => {
    const code = `const MyCard = function(props) { return <Show /> }`
    expect(() => transform(code)).toThrow(/MyCard/)
  })

  it('extracts name from default-exported named function', () => {
    const code = `export default function MyCard(props) { return <Show /> }`
    expect(() => transform(code)).toThrow(/MyCard/)
  })

  it('reports "default export" for default-exported anonymous function', () => {
    const code = `export default function(props) { return <Show /> }`
    expect(() => transform(code)).toThrow(/default export/)
  })

  it('reports "default export" for default-exported arrow function', () => {
    const code = `export default (props) => <Show />`
    expect(() => transform(code)).toThrow(/default export/)
  })

  it('extracts name from named export function', () => {
    const code = `export function MyComp(props) { return <Show /> }`
    expect(() => transform(code)).toThrow(/MyComp/)
  })

  it('extracts name from exported const arrow', () => {
    const code = `export const MyComp = (props) => <Show />`
    expect(() => transform(code)).toThrow(/MyComp/)
  })

  it('extracts name from hoisted function referenced by export specifier', () => {
    const code = `function MyComp(props) { return <Show /> }; export { MyComp }`
    expect(() => transform(code)).toThrow(/MyComp/)
  })

  it('handles dollar-sign in component name', () => {
    const code = `function $Card(props) { return <Show /> }`
    expect(() => transform(code)).toThrow(/\$Card/)
  })

  it('handles underscore in component name', () => {
    const code = `function _Card(props) { return <Show /> }`
    expect(() => transform(code)).toThrow(/_Card/)
  })

  it('handles number-suffixed component name', () => {
    const code = `function Card2(props) { return <Show /> }`
    expect(() => transform(code)).toThrow(/Card2/)
  })
})
