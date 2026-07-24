// @vitest-environment jsdom
import type { JSX } from 'solid-js'
import { render } from '@solidjs/testing-library'
import { describe, expect, it } from 'vitest'

function Button(props: { class?: string, style?: string, children?: JSX.Element }) {
  return (
    <button class="btn-base" style="font-weight: bold">
      {props.children}
    </button>
  )
}

function Card(props: { class?: string, style?: string, children?: JSX.Element }) {
  return (
    <div class="card-base" style="padding: 16px">
      {props.children}
    </div>
  )
}

describe('button + Card: basic class/style forwarding', () => {
  it('forwards class to Button root', () => {
    const { getByText } = render(() => <Button class="extra">Click me</Button>)
    expect(getByText('Click me').className).toBe('btn-base extra')
  })

  it('forwards style to Button root', () => {
    const { getByText } = render(() => <Button style="color: red">Click me</Button>)
    const style = getByText('Click me').getAttribute('style')!
    expect(style).toContain('font-weight: bold')
    expect(style).toContain('color: red')
  })

  it('forwards both class and style to Card', () => {
    const { container } = render(() => (
      <Card class="shadow" style="border-radius: 8px">Content</Card>
    ))
    const div = container.firstChild as HTMLElement
    expect(div.className).toBe('card-base shadow')
    expect(div.getAttribute('style')).toContain('padding: 16px')
    expect(div.getAttribute('style')).toContain('border-radius: 8px')
  })

  it('works without forwarded attrs', () => {
    const { getByText } = render(() => <Button>Plain</Button>)
    expect(getByText('Plain').className).toBe('btn-base')
  })

  it('handles undefined forwarded class', () => {
    const { getByText } = render(() => <Button class={undefined}>No Extra</Button>)
    expect(getByText('No Extra').className).toBe('btn-base')
  })
})
