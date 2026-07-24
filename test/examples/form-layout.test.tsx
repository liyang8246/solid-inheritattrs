import { render } from '@solidjs/testing-library'
// @vitest-environment jsdom
import { createSignal } from 'solid-js'
import { describe, expect, it } from 'vitest'

function Input(props: { class?: string, style?: string, placeholder?: string }) {
  return (
    <input class="form-input" style="border: 1px solid #ccc" placeholder={props.placeholder} />
  )
}

function FormField(props: { class?: string, style?: string, label?: string, type?: string }) {
  return props.type === 'textarea'
    ? <textarea class="field-area" style="min-height: 80px" />
    : (
        <div class="field-wrap" style="margin-bottom: 12px">
          <label>{props.label}</label>
          <Input class="field-input" />
        </div>
      )
}

describe('form + Layout: ternary, nesting, reactivity', () => {
  it('forwards class to Input', () => {
    const { container } = render(() => <Input class="custom" placeholder="test" />)
    const input = container.querySelector('input')!
    expect(input.className).toBe('form-input custom')
  })

  it('forwards style to Input', () => {
    const { container } = render(() => <Input style="width: 100%" />)
    const input = container.querySelector('input')!
    expect(input.getAttribute('style')).toContain('border: 1px solid')
    expect(input.getAttribute('style')).toContain('width: 100%')
  })

  it('forwards class through ternary to div branch', () => {
    const { container } = render(() => <FormField class="highlight" label="Name" />)
    const div = container.querySelector('.field-wrap')!
    expect(div.className).toBe('field-wrap highlight')
  })

  it('forwards class through ternary to textarea branch', () => {
    const { container } = render(() => <FormField class="wide" type="textarea" />)
    const ta = container.querySelector('textarea')!
    expect(ta.className).toBe('field-area wide')
  })

  it('nested Input gets its own forwarded class', () => {
    const { container } = render(() => <FormField label="Email" />)
    const input = container.querySelector('input')!
    expect(input.className).toBe('form-input field-input')
  })

  it('reactive class updates DOM when signal changes', () => {
    const [extra, setExtra] = createSignal('')
    const { container } = render(() => <Input class={extra()} />)
    const input = container.querySelector('input')!
    expect(input.className).toBe('form-input')

    setExtra('dynamic')
    expect(input.className).toBe('form-input dynamic')
  })
})
