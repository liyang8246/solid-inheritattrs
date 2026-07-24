import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from './_helpers'

describe('button', () => {
  it('forwards class from props to root button element', () => {
    const output = transform(`const Button = (props) => <button class="inline-flex items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700" onClick={props.onClick} disabled={props.disabled}>Click me</button>`)
    expect(output).toContain('_mergeClass("inline-flex items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root button element', () => {
    const output = transform(`const Button = (props) => <button class="btn" style={{ background: "#2563eb", borderRadius: "6px", padding: "8px 16px" }} onClick={props.onClick}>Save</button>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('#2563eb')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('input', () => {
  it('forwards class from props to root input element', () => {
    const output = transform(`const Input = (props) => <input class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500" type="text" value={props.value} onInput={props.onInput} placeholder={props.placeholder} />`)
    expect(output).toContain('_mergeClass("w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root input element', () => {
    const output = transform(`const Input = (props) => <input class="input" style={{ borderColor: "#d1d5db", borderRadius: "4px" }} type="text" onInput={props.onInput} />`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('#d1d5db')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('card', () => {
  it('forwards class to root div without touching nested children', () => {
    const output = transform(`const Card = (props) => <div class="rounded-lg border border-gray-200 bg-white shadow-sm"><div class="p-6">{props.children}</div></div>`)
    expect(output).toContain('_mergeClass("rounded-lg border border-gray-200 bg-white shadow-sm')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style to root div and preserves nested children', () => {
    const output = transform(`const Card = (props) => <div class="card" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.1)" }}><div class="p-6">{props.children}</div></div>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('rgba(0,0,0,0.1)')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('avatar', () => {
  it('forwards class from props to root span element', () => {
    const output = transform(`const Avatar = (props) => <span class="inline-flex h-10 w-10 items-center justify-center rounded-full bg-gray-500 font-medium text-white">{props.initials}</span>`)
    expect(output).toContain('_mergeClass("inline-flex h-10 w-10 items-center justify-center rounded-full bg-gray-500 font-medium text-white')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root span element', () => {
    const output = transform(`const Avatar = (props) => <span class="avatar" style={{ width: "40px", height: "40px" }}><img src={props.src} alt={props.alt} /></span>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('40px')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('badge', () => {
  it('forwards class from props to root span element', () => {
    const output = transform(`const Badge = (props) => <span class="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">{props.label}</span>`)
    expect(output).toContain('_mergeClass("inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root span element', () => {
    const output = transform(`const Badge = (props) => <span class="badge" style={{ backgroundColor: "#dbeafe", color: "#1e40af" }}>{props.label}</span>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('#dbeafe')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('chip', () => {
  it('forwards class to root div and leaves nested button class untouched', () => {
    const output = transform(`const Chip = (props) => <div class="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-700"><span>{props.label}</span><button onClick={props.onRemove} class="text-gray-400 hover:text-gray-600">×</button></div>`)
    expect(output).toContain('_mergeClass("inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-700')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root div element', () => {
    const output = transform(`const Chip = (props) => <div class="chip" style={{ backgroundColor: "#f3f4f6" }}><span>{props.label}</span><button onClick={props.onRemove}>×</button></div>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('#f3f4f6')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('tooltip', () => {
  it('forwards class from props to root div element', () => {
    const output = transform(`const Tooltip = (props) => <div class="absolute z-50 max-w-xs rounded bg-gray-900 px-2 py-1 text-xs text-white shadow-lg">{props.content}</div>`)
    expect(output).toContain('_mergeClass("absolute z-50 max-w-xs rounded bg-gray-900 px-2 py-1 text-xs text-white shadow-lg')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root div element', () => {
    const output = transform(`const Tooltip = (props) => <div class="tooltip" style={{ zIndex: "50" }}>{props.content}</div>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('zIndex')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('popover', () => {
  it('forwards class from props to root div element', () => {
    const output = transform(`const Popover = (props) => <div class="absolute z-40 w-72 rounded-lg border border-gray-200 bg-white p-4 shadow-lg"><div class="text-sm text-gray-700">{props.children}</div></div>`)
    expect(output).toContain('_mergeClass("absolute z-40 w-72 rounded-lg border border-gray-200 bg-white p-4 shadow-lg')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root div element', () => {
    const output = transform(`const Popover = (props) => <div class="popover" style={{ width: "288px" }}><div>{props.children}</div></div>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('288px')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('dropdown', () => {
  it('forwards class from props to root div element', () => {
    const output = transform(`const Dropdown = (props) => <div class="relative inline-block"><div class="absolute right-0 mt-2 w-56 rounded-md bg-white shadow-lg">{props.children}</div></div>`)
    expect(output).toContain('_mergeClass("relative inline-block')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root div element', () => {
    const output = transform(`const Dropdown = (props) => <div class="dropdown" style={{ position: "relative" }}><div class="menu">{props.children}</div></div>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('position')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('modal', () => {
  it('forwards class from props to root overlay div', () => {
    const output = transform(`const Modal = (props) => <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50"><div class="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">{props.children}</div></div>`)
    expect(output).toContain('_mergeClass("fixed inset-0 z-50 flex items-center justify-center bg-black/50')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root overlay div', () => {
    const output = transform(`const Modal = (props) => <div class="modal" style={{ zIndex: "50" }}><div class="panel">{props.children}</div></div>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('zIndex')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('drawer', () => {
  it('forwards class from props to root aside element', () => {
    const output = transform(`const Drawer = (props) => <aside class="fixed inset-y-0 right-0 z-50 w-80 bg-white shadow-xl"><div class="p-4">{props.children}</div></aside>`)
    expect(output).toContain('_mergeClass("fixed inset-y-0 right-0 z-50 w-80 bg-white shadow-xl')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root aside element', () => {
    const output = transform(`const Drawer = (props) => <aside class="drawer" style={{ width: "320px" }}><div>{props.children}</div></aside>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('320px')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('accordion', () => {
  it('forwards class to root div and leaves nested button class untouched', () => {
    const output = transform(`const Accordion = (props) => <div class="rounded-md border border-gray-200"><button onClick={props.onToggle} class="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium text-gray-700">{props.title}<span class="text-gray-400">▾</span></button></div>`)
    expect(output).toContain('_mergeClass("rounded-md border border-gray-200')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root div element', () => {
    const output = transform(`const Accordion = (props) => <div class="accordion" style={{ borderColor: "#e5e7eb" }}><button onClick={props.onToggle}>{props.title}</button></div>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('#e5e7eb')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('tab', () => {
  it('forwards class from props to root button element', () => {
    const output = transform(`const Tab = (props) => <button onClick={props.onClick} class="border-b-2 border-transparent px-4 py-2 text-sm font-medium text-gray-600 hover:text-blue-600">{props.label}</button>`)
    expect(output).toContain('_mergeClass("border-b-2 border-transparent px-4 py-2 text-sm font-medium text-gray-600 hover:text-blue-600')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root button element', () => {
    const output = transform(`const Tab = (props) => <button class="tab" style={{ borderBottom: "2px solid transparent" }} onClick={props.onClick}>{props.label}</button>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('borderBottom')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('tabs', () => {
  it('forwards class from props to root div element', () => {
    const output = transform(`const Tabs = (props) => <div class="border-b border-gray-200"><nav class="flex space-x-4">{props.children}</nav></div>`)
    expect(output).toContain('_mergeClass("border-b border-gray-200')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root div element', () => {
    const output = transform(`const Tabs = (props) => <div class="tabs" style={{ borderBottom: "1px solid #e5e7eb" }}><nav>{props.children}</nav></div>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('borderBottom')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('breadcrumb', () => {
  it('forwards class from props to root nav element', () => {
    const output = transform(`const Breadcrumb = (props) => <nav class="flex items-center text-sm text-gray-500"><ol class="flex items-center space-x-2">{props.children}</ol></nav>`)
    expect(output).toContain('_mergeClass("flex items-center text-sm text-gray-500')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root nav element', () => {
    const output = transform(`const Breadcrumb = (props) => <nav class="breadcrumb" style={{ color: "#6b7280" }}><ol>{props.children}</ol></nav>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('#6b7280')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('pagination', () => {
  it('forwards class to root nav without touching nested buttons', () => {
    const output = transform(`const Pagination = (props) => <nav class="flex items-center gap-1"><button onClick={props.onPrev} class="rounded px-3 py-1 text-sm text-gray-600 hover:bg-gray-100">Previous</button><span class="px-3 py-1 text-sm font-medium text-gray-700">{props.page}</span><button onClick={props.onNext} class="rounded px-3 py-1 text-sm text-gray-600 hover:bg-gray-100">Next</button></nav>`)
    expect(output).toContain('_mergeClass("flex items-center gap-1')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root nav element', () => {
    const output = transform(`const Pagination = (props) => <nav class="pagination" style={{ gap: "4px" }}><button onClick={props.onPrev}>Previous</button><button onClick={props.onNext}>Next</button></nav>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('gap')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('stepper', () => {
  it('forwards class from props to root ol element', () => {
    const output = transform(`const Stepper = (props) => <ol class="flex items-center gap-2">{props.steps}</ol>`)
    expect(output).toContain('_mergeClass("flex items-center gap-2')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root ol element', () => {
    const output = transform(`const Stepper = (props) => <ol class="stepper" style={{ gap: "8px" }}>{props.steps}</ol>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('gap')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('wizard', () => {
  it('forwards class from props to root div element', () => {
    const output = transform(`const Wizard = (props) => <div class="rounded-lg border border-gray-200 bg-white p-6 shadow-sm"><div class="mb-4 text-lg font-semibold text-gray-800">{props.title}</div><div class="text-sm text-gray-600">{props.children}</div></div>`)
    expect(output).toContain('_mergeClass("rounded-lg border border-gray-200 bg-white p-6 shadow-sm')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root div element', () => {
    const output = transform(`const Wizard = (props) => <div class="wizard" style={{ border: "1px solid #e5e7eb" }}><div>{props.title}</div></div>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('border')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('calendar', () => {
  it('forwards class to root div without touching nested grid', () => {
    const output = transform(`const Calendar = (props) => <div class="w-72 rounded-lg border border-gray-200 bg-white p-4 shadow-sm"><div class="mb-2 flex items-center justify-between"><span class="text-sm font-medium text-gray-700">{props.month}</span></div><div class="grid grid-cols-7 gap-1">{props.days}</div></div>`)
    expect(output).toContain('_mergeClass("w-72 rounded-lg border border-gray-200 bg-white p-4 shadow-sm')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root div element', () => {
    const output = transform(`const Calendar = (props) => <div class="calendar" style={{ width: "288px" }}><div>{props.month}</div></div>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('288px')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('datePicker', () => {
  it('forwards class from props to root wrapper div', () => {
    const output = transform(`const DatePicker = (props) => <div class="relative inline-block"><input type="text" class="w-full rounded border border-gray-300 px-3 py-2 text-sm" value={props.value} onClick={props.onOpen} placeholder="Select date" /></div>`)
    expect(output).toContain('_mergeClass("relative inline-block')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root wrapper div', () => {
    const output = transform(`const DatePicker = (props) => <div class="datepicker" style={{ position: "relative" }}><input type="text" onClick={props.onOpen} /></div>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('position')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('timePicker', () => {
  it('forwards class to root div without touching nested inputs', () => {
    const output = transform(`const TimePicker = (props) => <div class="inline-flex items-center gap-1 rounded border border-gray-300 px-2 py-1"><input type="number" class="w-12 text-center text-sm" value={props.hour} /><span class="text-gray-500">:</span><input type="number" class="w-12 text-center text-sm" value={props.minute} /></div>`)
    expect(output).toContain('_mergeClass("inline-flex items-center gap-1 rounded border border-gray-300 px-2 py-1')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root div element', () => {
    const output = transform(`const TimePicker = (props) => <div class="timepicker" style={{ border: "1px solid #d1d5db" }}><input type="number" value={props.hour} /></div>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('#d1d5db')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('colorPicker', () => {
  it('forwards class from props to root div element', () => {
    const output = transform(`const ColorPicker = (props) => <div class="inline-flex items-center gap-2"><input type="color" class="h-8 w-12 cursor-pointer rounded border border-gray-300" value={props.color} onChange={props.onChange} /><span class="text-xs text-gray-600">{props.color}</span></div>`)
    expect(output).toContain('_mergeClass("inline-flex items-center gap-2')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root div element', () => {
    const output = transform(`const ColorPicker = (props) => <div class="colorpicker" style={{ gap: "8px" }}><input type="color" value={props.color} onChange={props.onChange} /></div>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('gap')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('rating', () => {
  it('forwards class from props to root div element', () => {
    const output = transform(`const Rating = (props) => <div class="inline-flex items-center gap-0.5">{props.stars}</div>`)
    expect(output).toContain('_mergeClass("inline-flex items-center gap-0.5')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root div element', () => {
    const output = transform(`const Rating = (props) => <div class="rating" style={{ gap: "2px" }}>{props.stars}</div>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('gap')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('progress', () => {
  it('forwards class to root track without touching nested bar style', () => {
    const output = transform(`const Progress = (props) => <div class="h-2 w-full overflow-hidden rounded-full bg-gray-200"><div class="h-full bg-blue-600 transition-all" style={{ width: props.percent }} /></div>`)
    expect(output).toContain('_mergeClass("h-2 w-full overflow-hidden rounded-full bg-gray-200')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style to root track and preserves nested bar style', () => {
    const output = transform(`const Progress = (props) => <div class="progress" style={{ height: "8px" }}><div style={{ width: props.percent }} /></div>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('height')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('spinner', () => {
  it('forwards class from props to root div element', () => {
    const output = transform(`const Spinner = (props) => <div class="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />`)
    expect(output).toContain('_mergeClass("h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root div element', () => {
    const output = transform(`const Spinner = (props) => <div class="spinner" style={{ width: "32px", height: "32px" }} />`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('32px')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('skeleton', () => {
  it('forwards class from props to root div element', () => {
    const output = transform(`const Skeleton = (props) => <div class="h-4 w-64 animate-pulse rounded bg-gray-200" />`)
    expect(output).toContain('_mergeClass("h-4 w-64 animate-pulse rounded bg-gray-200')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root div element', () => {
    const output = transform(`const Skeleton = (props) => <div class="skeleton" style={{ height: "16px", width: "256px" }} />`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('256px')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('toast', () => {
  it('forwards class to root div without touching nested button class', () => {
    const output = transform(`const Toast = (props) => <div class="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-3 text-white shadow-lg"><span class="text-sm">{props.message}</span><button onClick={props.onClose} class="text-gray-300 hover:text-white">×</button></div>`)
    expect(output).toContain('_mergeClass("fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-3 text-white shadow-lg')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root div element', () => {
    const output = transform(`const Toast = (props) => <div class="toast" style={{ backgroundColor: "#111827" }}><span>{props.message}</span><button onClick={props.onClose}>×</button></div>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('#111827')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('alert', () => {
  it('forwards class from props to root div element', () => {
    const output = transform(`const Alert = (props) => <div class="flex items-start gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4"><div class="text-sm text-blue-700">{props.children}</div></div>`)
    expect(output).toContain('_mergeClass("flex items-start gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root div element', () => {
    const output = transform(`const Alert = (props) => <div class="alert" style={{ backgroundColor: "#eff6ff" }}><div>{props.children}</div></div>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('#eff6ff')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('banner', () => {
  it('forwards class to root div without touching nested button class', () => {
    const output = transform(`const Banner = (props) => <div class="flex items-center justify-between bg-indigo-600 px-4 py-3 text-white"><span class="text-sm font-medium">{props.message}</span><button onClick={props.onDismiss} class="text-indigo-200 hover:text-white">Dismiss</button></div>`)
    expect(output).toContain('_mergeClass("flex items-center justify-between bg-indigo-600 px-4 py-3 text-white')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root div element', () => {
    const output = transform(`const Banner = (props) => <div class="banner" style={{ backgroundColor: "#4f46e5" }}><span>{props.message}</span><button onClick={props.onDismiss}>×</button></div>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('#4f46e5')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('tag', () => {
  it('forwards class from props to root span element', () => {
    const output = transform(`const Tag = (props) => <span class="inline-flex items-center rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-700">{props.label}</span>`)
    expect(output).toContain('_mergeClass("inline-flex items-center rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-700')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root span element', () => {
    const output = transform(`const Tag = (props) => <span class="tag" style={{ backgroundColor: "#f3f4f6" }}>{props.label}</span>`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('#f3f4f6')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('divider', () => {
  it('forwards class from props to root hr element', () => {
    const output = transform(`const Divider = (props) => <hr class="my-4 border-0 border-t border-gray-200" />`)
    expect(output).toContain('_mergeClass("my-4 border-0 border-t border-gray-200')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style string from props to root hr element', () => {
    const output = transform(`const Divider = (props) => <hr class="divider" style="border-top: 1px solid #e5e7eb" />`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('border-top: 1px solid #e5e7eb')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('skeleton (avatar)', () => {
  it('forwards class from props to root span element', () => {
    const output = transform(`const Skeleton = (props) => <span class="block h-3 w-32 animate-pulse rounded bg-gray-300" />`)
    expect(output).toContain('_mergeClass("block h-3 w-32 animate-pulse rounded bg-gray-300')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style from props to root span element', () => {
    const output = transform(`const Skeleton = (props) => <span class="skeleton-block" style={{ display: "block", height: "12px" }} />`)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('display')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})
