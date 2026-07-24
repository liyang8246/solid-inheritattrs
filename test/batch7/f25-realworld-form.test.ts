import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from '../_helpers'

// Real-world Form component forwarding tests. Each test feeds a realistic
// SolidJS form component through the transform and asserts:
//   - props.class / props.style are forwarded onto the root DOM element
//   - the original class string / expression is preserved (merged, not replaced)
//   - nested child elements keep their plain class attributes (only the root
//     of each visited function is affected)
//   - the runtime helper import is injected when forwarding occurs
//   - mergeClass / mergeStyle call counts match the number of forwarded roots
//
// Confirmed plugin behavior (blackbox): the plugin visits EVERY function with a
// parameter (top-level OR nested, including <For>/.map() render callbacks) and
// forwards using that function's own param name. Only the *root* JSX element(s)
// of each visited function are forwarded; JSX children (ternaries and logical-&&
// branches nested inside a returned element) are NOT roots and stay plain. A
// root carrying a JSX spread attribute is skipped entirely. When an existing
// class value already references props.class, class forwarding is skipped but
// style is still injected.

describe('real-world form components', () => {
  // ────────────────────────── 1. input with label ──────────────────────────

  it('labeledInput: forwards root <div> string class, leaves label and input untouched', () => {
    const output = transform(`
function LabeledInput(props) {
  return (
    <div class="labeled-input">
      <label class="labeled-input__label" for={props.id}>{props.label}</label>
      <input class="labeled-input__field" id={props.id} type={props.type ?? 'text'} value={props.value ?? ''} onInput={props.onInput} placeholder={props.placeholder} />
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("labeled-input"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="labeled-input__label"')
    expect(output).toContain('class="labeled-input__field"')
    expect(output).not.toContain('_mergeClass("labeled-input__label"')
    expect(output).not.toContain('_mergeClass("labeled-input__field"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('floatingLabelInput: forwards root <div> template-literal class, preserves the expression', () => {
    const output = transform(`
function FloatingLabelInput(props) {
  const [focused, setFocused] = createSignal(false)
  const active = () => focused() || props.value
  return (
    <div class={\`float-input \${active() ? 'float-input--active' : ''}\`}>
      <input class="float-input__field" type="text" value={props.value ?? ''} onInput={props.onInput} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} />
      <label class="float-input__label">{props.label}</label>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('float-input')
    expect(output).toContain('float-input--active')
    expect(output).toContain('active()')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="float-input__field"')
    expect(output).toContain('class="float-input__label"')
    expect(output).not.toContain('_mergeClass("float-input__field"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // ──────────────────── 2. textarea with character count ───────────────────

  it('charCountTextarea: forwards root <div>, the onInput arrow is not a root', () => {
    const output = transform(`
function CharCountTextarea(props) {
  const [value, setValue] = createSignal(props.value ?? '')
  const remaining = createMemo(() => (props.max ?? 280) - value().length)
  return (
    <div class="char-textarea">
      <textarea class="char-textarea__field" rows={props.rows ?? 4} value={value()} onInput={(e) => setValue(e.currentTarget.value)} placeholder={props.placeholder} />
      <span class="char-textarea__count">{remaining()}</span>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("char-textarea"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="char-textarea__field"')
    expect(output).toContain('class="char-textarea__count"')
    expect(output).not.toContain('_mergeClass("char-textarea__field"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('richTextarea: forwards root <div> with style object, the toolbar buttons stay plain', () => {
    const output = transform(`
function RichTextarea(props) {
  const [value, setValue] = createSignal('')
  return (
    <div class="rich-textarea" style={{ display: 'flex', flexDirection: 'column' }}>
      <div class="rich-textarea__toolbar">
        <button class="rich-textarea__btn" type="button">B</button>
        <button class="rich-textarea__btn" type="button">I</button>
      </div>
      <textarea class="rich-textarea__field" rows={6} value={value()} onInput={(e) => setValue(e.currentTarget.value)} />
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("rich-textarea"')
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('display')
    expect(output).toContain('flexDirection')
    expect(output).toContain('props.style')
    expect(output).toContain('class="rich-textarea__toolbar"')
    expect(output).toContain('class="rich-textarea__btn"')
    expect(output).toContain('class="rich-textarea__field"')
    expect(output).not.toContain('_mergeClass("rich-textarea__btn"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // ───────────────────── 3. select with options ───────────────────────────

  it('selectField: forwards root <div>, static <option> children stay plain', () => {
    const output = transform(`
function SelectField(props) {
  return (
    <div class="select-field">
      <label class="select-field__label">{props.label}</label>
      <select class="select-field__control" value={props.value} onChange={props.onChange}>
        <option value="">Choose...</option>
        <option value="a">Option A</option>
        <option value="b">Option B</option>
      </select>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("select-field"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="select-field__label"')
    expect(output).toContain('class="select-field__control"')
    expect(output).toContain('<option value="">Choose...</option>')
    expect(output).not.toContain('_mergeClass("select-field__control"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('dynamicSelect: forwards root <div> and <For> callback <option> independently', () => {
    const output = transform(`
function DynamicSelect(props) {
  return (
    <div class="dyn-select">
      <label class="dyn-select__label">{props.label}</label>
      <select class="dyn-select__control" value={props.value} onChange={props.onChange}>
        <option value="">All</option>
        <For each={props.options ?? []}>{(option) => <option class="dyn-select__option" value={option.value}>{option.label}</option>}</For>
      </select>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("dyn-select"')
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass("dyn-select__option"')
    expect(output).toContain('option.class')
    expect(output).toContain('option.style')
    expect(output).toContain('class="dyn-select__label"')
    expect(output).toContain('class="dyn-select__control"')
    expect(output).not.toContain('_mergeClass("dyn-select__control"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // ─────────────────────── 4. checkbox group ──────────────────────────────

  it('checkboxGroup: forwards root <fieldset> and map callback <label> (2 merges)', () => {
    const output = transform(`
function CheckboxGroup(props) {
  const [selected, setSelected] = createSignal(new Set(props.value ?? []))
  const toggle = (val) => {
    const next = new Set(selected())
    next.has(val) ? next.delete(val) : next.add(val)
    setSelected(next)
    props.onChange?.([...next])
  }
  return (
    <fieldset class="checkbox-group">
      <legend class="checkbox-group__legend">{props.label}</legend>
      {props.options.map((option) => (
        <label class="checkbox-group__item">
          <input class="checkbox-group__input" type="checkbox" checked={selected().has(option.value)} onChange={() => toggle(option.value)} />
          <span class="checkbox-group__label">{option.label}</span>
        </label>
      ))}
    </fieldset>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("checkbox-group"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('_mergeClass("checkbox-group__item"')
    expect(output).toContain('option.class')
    expect(output).toContain('option.style')
    expect(output).toContain('class="checkbox-group__legend"')
    expect(output).toContain('class="checkbox-group__input"')
    expect(output).toContain('class="checkbox-group__label"')
    expect(output).not.toContain('_mergeClass("checkbox-group__legend"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  it('checkboxGroup: the toggle(val) block-body arrow yields no forwarded root', () => {
    const output = transform(`
function CheckboxGroup(props) {
  const [selected, setSelected] = createSignal(new Set(props.value ?? []))
  const toggle = (val) => {
    const next = new Set(selected())
    next.has(val) ? next.delete(val) : next.add(val)
    setSelected(next)
    props.onChange?.([...next])
  }
  return (
    <fieldset class="checkbox-group">
      <legend class="checkbox-group__legend">{props.label}</legend>
      {props.options.map((option) => (
        <label class="checkbox-group__item">
          <input class="checkbox-group__input" type="checkbox" checked={selected().has(option.value)} onChange={() => toggle(option.value)} />
          <span class="checkbox-group__label">{option.label}</span>
        </label>
      ))}
    </fieldset>
  )
}`)
    // toggle returns a block body with no return statement -> not forwarded
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    // the toggle body survives unwrapped
    expect(output).toContain('next.has(val) ? next.delete(val) : next.add(val)')
    expect(output).not.toContain('_mergeClass("checkbox-group__input"')
  })

  // ─────────────────────── 5. radio group ──────────────────────────────────

  it('radioGroup: forwards root <fieldset> and <For> callback <label> (2 merges)', () => {
    const output = transform(`
function RadioGroup(props) {
  return (
    <fieldset class="radio-group">
      <legend class="radio-group__legend">{props.label}</legend>
      <For each={props.options ?? []}>
        {(option) => (
          <label class="radio-group__item">
            <input class="radio-group__input" type="radio" name={props.name} value={option.value} checked={props.value === option.value} onChange={() => props.onChange?.(option.value)} />
            <span class="radio-group__label">{option.label}</span>
          </label>
        )}
      </For>
    </fieldset>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("radio-group"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('_mergeClass("radio-group__item"')
    expect(output).toContain('option.class')
    expect(output).toContain('option.style')
    expect(output).toContain('class="radio-group__legend"')
    expect(output).toContain('class="radio-group__input"')
    expect(output).toContain('class="radio-group__label"')
    expect(output).not.toContain('_mergeClass("radio-group__legend"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  it('segmentedControl: forwards root <div> and map callback <button>, both template literals', () => {
    const output = transform(`
function SegmentedControl(props) {
  return (
    <div class={\`segmented \${props.fullWidth ? 'segmented--full' : ''}\`}>
      {props.options.map((option) => (
        <button class={\`segmented__btn \${props.value === option.value ? 'segmented__btn--active' : ''}\`} type="button" onClick={() => props.onChange?.(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('segmented')
    expect(output).toContain('segmented--full')
    expect(output).toContain('segmented__btn')
    expect(output).toContain('segmented__btn--active')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('option.class')
    expect(output).toContain('option.style')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // ───────────────── 6. form with validation classes ──────────────────────

  it('validatedForm: forwards root <form> with call-expression class, preserves formClass()', () => {
    const output = transform(`
function ValidatedForm(props) {
  const [touched, setTouched] = createSignal(false)
  const valid = () => props.value && props.value.length > 0
  const formClass = () => \`form \${touched() ? (valid() ? 'form--valid' : 'form--invalid') : ''}\`
  return (
    <form class={formClass()} onSubmit={props.onSubmit}>
      <input class="form__input" type="text" value={props.value ?? ''} onInput={props.onInput} onBlur={() => setTouched(true)} />
      <button class="form__submit" type="submit">Save</button>
    </form>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('formClass()')
    expect(output).toContain('form--valid')
    expect(output).toContain('form--invalid')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="form__input"')
    expect(output).toContain('class="form__submit"')
    expect(output).not.toContain('_mergeClass("form__input"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('inlineValidation: forwards root <form> with style object, error ternary in children stays plain', () => {
    const output = transform(`
function InlineValidation(props) {
  const errors = () => props.errors ?? {}
  return (
    <form class="vform" style={{ position: 'relative' }} onSubmit={props.onSubmit}>
      <div class="vform__field">
        <label class="vform__label">Email</label>
        <input class="vform__input" type="email" value={props.email} onInput={props.onEmailChange} />
        {errors().email ? <p class="vform__error">{errors().email}</p> : null}
      </div>
      <button class="vform__submit" type="submit">Submit</button>
    </form>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("vform"')
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('position')
    expect(output).toContain('props.style')
    expect(output).toContain('class="vform__field"')
    expect(output).toContain('class="vform__input"')
    expect(output).toContain('class="vform__error"')
    expect(output).toContain('class="vform__submit"')
    expect(output).not.toContain('_mergeClass("vform__error"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // ─────────────── 7. form field with error message ────────────────────────

  it('formField: forwards root <div> template-literal class, error/hint ternary stays plain', () => {
    const output = transform(`
function FormField(props) {
  return (
    <div class={\`ff \${props.error ? 'ff--error' : ''}\`}>
      <label class="ff__label" for={props.id}>{props.label}</label>
      <input class="ff__input" id={props.id} type={props.type ?? 'text'} value={props.value ?? ''} onInput={props.onInput} />
      {props.error ? <p class="ff__error">{props.error}</p> : props.hint ? <p class="ff__hint">{props.hint}</p> : null}
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('ff')
    expect(output).toContain('ff--error')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="ff__label"')
    expect(output).toContain('class="ff__input"')
    expect(output).toContain('class="ff__error"')
    expect(output).toContain('class="ff__hint"')
    expect(output).not.toContain('_mergeClass("ff__input"')
    expect(output).not.toContain('_mergeClass("ff__error"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('fieldWithError: forwards root <div> with no class attr and a style object', () => {
    const output = transform(`
function FieldWithError(props) {
  return (
    <div style={{ marginBottom: '8px' }}>
      <label class="fe__label">{props.label}</label>
      <input class="fe__input" type="text" value={props.value} onInput={props.onInput} />
      {props.error && <p class="fe__error">{props.error}</p>}
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    // no existing class attr -> _mergeClass(null, props.class) is injected
    expect(output).toContain('_mergeClass(null, props.class)')
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('marginBottom')
    expect(output).toContain('props.style')
    expect(output).toContain('class="fe__label"')
    expect(output).toContain('class="fe__input"')
    // the && branch lives in JSX children -> <p> stays plain (not a root)
    expect(output).toContain('class="fe__error"')
    expect(output).not.toContain('_mergeClass("fe__input"')
    expect(output).not.toContain('_mergeClass("fe__error"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // ───────────────── 8. form with submit button ────────────────────────────

  it('submitForm: forwards root <form>, submit handler and onInput arrow are not roots', () => {
    const output = transform(`
function SubmitForm(props) {
  const [email, setEmail] = createSignal('')
  const submit = (e) => {
    e.preventDefault()
    props.onSubmit?.({ email: email() })
  }
  return (
    <form class="submit-form" onSubmit={submit}>
      <input class="submit-form__input" type="email" value={email()} onInput={(e) => setEmail(e.currentTarget.value)} placeholder="Email" />
      <button class="submit-form__btn" type="submit">Subscribe</button>
    </form>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("submit-form"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="submit-form__input"')
    expect(output).toContain('class="submit-form__btn"')
    expect(output).not.toContain('_mergeClass("submit-form__input"')
    // the submit(e) block-body arrow yields no forwarded root
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // ─────────────────── 9. form with disabled state ─────────────────────────

  it('disabledForm: forwards root <form> template-literal class, disabled attrs survive', () => {
    const output = transform(`
function DisabledForm(props) {
  return (
    <form class={\`dform \${props.disabled ? 'dform--disabled' : ''}\`} onSubmit={props.onSubmit}>
      <fieldset class="dform__fieldset" disabled={props.disabled}>
        <input class="dform__input" type="text" value={props.value} onInput={props.onInput} disabled={props.disabled} />
        <button class="dform__btn" type="submit" disabled={props.disabled}>Save</button>
      </fieldset>
    </form>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('dform')
    expect(output).toContain('dform--disabled')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="dform__fieldset"')
    expect(output).toContain('class="dform__input"')
    expect(output).toContain('class="dform__btn"')
    expect(output).toContain('disabled={props.disabled}')
    expect(output).not.toContain('_mergeClass("dform__fieldset"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('lockableForm: existing class={props.class} skips class but still injects style', () => {
    const output = transform(`
function LockableForm(props) {
  return (
    <form class={props.class} style={{ opacity: props.locked ? '0.6' : '1' }} onSubmit={props.onSubmit}>
      <input class="lock__input" type="password" value={props.value} onInput={props.onInput} disabled={props.locked} />
      <button class="lock__btn" type="submit" disabled={props.locked}>Unlock</button>
    </form>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    // class already references props.class -> class call is skipped (the
    // import line still mentions mergeClass, but no _mergeClass( CALL exists)
    expect(output).toContain('class={props.class}')
    expect(output).not.toContain('_mergeClass(')
    // style object is still forwarded (no props.style member access present)
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('opacity')
    expect(output).toContain('props.locked')
    expect(output).toContain('props.style')
    expect(output).toContain('class="lock__input"')
    expect(output).toContain('class="lock__btn"')
    // exactly: 0 mergeClass + 1 mergeStyle
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // ────────────────── 10. form with loading spinner ────────────────────────

  it('loadingForm: forwards root <form>, spinner and disabled button stay plain', () => {
    const output = transform(`
function LoadingForm(props) {
  return (
    <form class="loading-form" onSubmit={props.onSubmit}>
      <div class="loading-form__spinner" />
      <input class="loading-form__input" type="text" value={props.value} onInput={props.onInput} disabled={props.loading} />
      <button class="loading-form__btn" type="submit" disabled={props.loading}>{props.loading ? 'Loading...' : 'Submit'}</button>
    </form>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("loading-form"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="loading-form__spinner"')
    expect(output).toContain('class="loading-form__input"')
    expect(output).toContain('class="loading-form__btn"')
    expect(output).not.toContain('_mergeClass("loading-form__spinner"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('spinnerOverlay: forwards root <div> with style object, spinner/text stay plain', () => {
    const output = transform(`
function SpinnerOverlay(props) {
  return (
    <div class="overlay" style={{ position: 'fixed', inset: '0', background: 'rgba(0,0,0,0.5)' }}>
      <div class="overlay__spinner" />
      <p class="overlay__text">{props.message ?? 'Loading...'}</p>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("overlay"')
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('position')
    expect(output).toContain('background')
    expect(output).toContain('props.style')
    expect(output).toContain('class="overlay__spinner"')
    expect(output).toContain('class="overlay__text"')
    expect(output).not.toContain('_mergeClass("overlay__spinner"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // ─────────────────── 11. search input with icon ─────────────────────────

  it('searchInput: forwards root <div> string class, icon and input stay plain', () => {
    const output = transform(`
function SearchInput(props) {
  return (
    <div class="search-input">
      <input class="search-input__field" type="search" value={props.value} onInput={props.onInput} placeholder={props.placeholder ?? 'Search...'} />
      <span class="search-input__icon" onClick={props.onClear}>&#128269;</span>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("search-input"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="search-input__field"')
    expect(output).toContain('class="search-input__icon"')
    expect(output).not.toContain('_mergeClass("search-input__field"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('searchWithResults: forwards root <div> and <For> callback <li> (2 merges)', () => {
    const output = transform(`
function SearchWithResults(props) {
  return (
    <div class="search-comp">
      <div class="search-comp__bar">
        <input class="search-comp__input" type="search" value={props.query} onInput={props.onQuery} />
        <button class="search-comp__btn" type="button" onClick={props.onSearch}>Go</button>
      </div>
      <ul class="search-comp__results">
        <For each={props.results ?? []}>{(result) => <li class="search-comp__result" onClick={() => props.onSelect?.(result)}>{result.label}</li>}</For>
      </ul>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("search-comp"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('_mergeClass("search-comp__result"')
    expect(output).toContain('result.class')
    expect(output).toContain('result.style')
    expect(output).toContain('class="search-comp__bar"')
    expect(output).toContain('class="search-comp__input"')
    expect(output).toContain('class="search-comp__btn"')
    expect(output).toContain('class="search-comp__results"')
    expect(output).not.toContain('_mergeClass("search-comp__input"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // ───────────────── 12. password input with toggle ────────────────────────

  it('passwordInput: forwards root <div> template-literal class, toggle arrow not a root', () => {
    const output = transform(`
function PasswordInput(props) {
  const [visible, setVisible] = createSignal(false)
  return (
    <div class={\`pwd \${visible() ? 'pwd--visible' : ''}\`}>
      <input class="pwd__field" type={visible() ? 'text' : 'password'} value={props.value} onInput={props.onInput} placeholder={props.placeholder} />
      <button class="pwd__toggle" type="button" onClick={() => setVisible((v) => !v)}>{visible() ? 'Hide' : 'Show'}</button>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('pwd')
    expect(output).toContain('pwd--visible')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="pwd__field"')
    expect(output).toContain('class="pwd__toggle"')
    expect(output).toContain('setVisible(v => !v)')
    expect(output).not.toContain('_mergeClass("pwd__field"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('passwordStrength: forwards root <div> with style object, strength memo not a root', () => {
    const output = transform(`
function PasswordStrength(props) {
  const strength = createMemo(() => {
    const v = props.value ?? ''
    return v.length >= 12 ? 3 : v.length >= 8 ? 2 : v.length >= 4 ? 1 : 0
  })
  return (
    <div class="pwd-strength" style={{ marginBottom: '12px' }}>
      <input class="pwd-strength__field" type="password" value={props.value} onInput={props.onInput} />
      <div class="pwd-strength__bar" data-level={strength()} />
      <p class="pwd-strength__hint">{['Too short', 'Weak', 'Good', 'Strong'][strength()]}</p>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("pwd-strength"')
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('marginBottom')
    expect(output).toContain('props.style')
    expect(output).toContain('class="pwd-strength__field"')
    expect(output).toContain('class="pwd-strength__bar"')
    expect(output).toContain('class="pwd-strength__hint"')
    expect(output).not.toContain('_mergeClass("pwd-strength__field"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // ──────────────────── 13. date picker input ────────────────────────────

  it('dateInput: forwards root <div> string class, field and icon stay plain', () => {
    const output = transform(`
function DateInput(props) {
  return (
    <div class="date-input">
      <input class="date-input__field" type="date" value={props.value} onChange={props.onChange} min={props.min} max={props.max} />
      <button class="date-input__icon" type="button" onClick={props.onToggle}>&#128197;</button>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("date-input"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="date-input__field"')
    expect(output).toContain('class="date-input__icon"')
    expect(output).not.toContain('_mergeClass("date-input__field"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('datePicker: forwards root <div> and both <For> callback roots (3 merges)', () => {
    const output = transform(`
function DatePicker(props) {
  const [view, setView] = createSignal(new Date())
  const weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
  const days = createMemo(() => {
    return Array.from({ length: 35 }, (_, i) => i + 1)
  })
  const select = (day) => { props.onChange?.(day); setView(new Date()) }
  return (
    <div class="datepicker">
      <div class="datepicker__header">
        <button class="datepicker__nav" type="button" onClick={() => setView(new Date(view().getFullYear(), view().getMonth() - 1, 1))}>&#8249;</button>
        <span class="datepicker__title">{view().toLocaleDateString()}</span>
        <button class="datepicker__nav" type="button" onClick={() => setView(new Date(view().getFullYear(), view().getMonth() + 1, 1))}>&#8250;</button>
      </div>
      <div class="datepicker__weekdays">
        <For each={weekdays}>{(day) => <span class="datepicker__weekday">{day}</span>}</For>
      </div>
      <div class="datepicker__days">
        <For each={days()}>{(day) => <button class="datepicker__day" type="button" onClick={() => select(day)}>{day}</button>}</For>
      </div>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("datepicker"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('_mergeClass("datepicker__weekday"')
    expect(output).toContain('_mergeClass("datepicker__day"')
    expect(output).toContain('day.class')
    expect(output).toContain('day.style')
    expect(output).toContain('class="datepicker__header"')
    expect(output).toContain('class="datepicker__nav"')
    expect(output).toContain('class="datepicker__title"')
    expect(output).toContain('class="datepicker__weekdays"')
    expect(output).not.toContain('_mergeClass("datepicker__header"')
    // the days() Array.from callback (_, i) => i + 1 returns a number, not JSX
    expect(output).toContain('(_, i) => i + 1')
    // the select(day) block-body arrow returns no JSX -> not forwarded
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countMergeStyleCalls(output)).toBe(3)
  })

  // ──────────────────────── 14. file upload ───────────────────────────────

  it('fileUpload: forwards root <div> and <For> callback <li> (2 merges)', () => {
    const output = transform(`
function FileUpload(props) {
  const [files, setFiles] = createSignal([])
  const add = (list) => { setFiles([...files(), ...list]); props.onChange?.([...files(), ...list]) }
  return (
    <div class="file-upload">
      <div class="file-upload__dropzone">
        <p class="file-upload__hint">Drag files or click</p>
        <input class="file-upload__input" type="file" multiple onChange={(e) => add(Array.from(e.target.files))} />
      </div>
      <ul class="file-upload__list">
        <For each={files()}>{(file, index) => <li class="file-upload__item"><span class="file-upload__name">{file.name}</span><button class="file-upload__remove" type="button" onClick={() => setFiles((prev) => prev.filter((_, i) => i !== index()))}>x</button></li>}</For>
      </ul>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("file-upload"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('_mergeClass("file-upload__item"')
    expect(output).toContain('file.class')
    expect(output).toContain('file.style')
    expect(output).toContain('class="file-upload__dropzone"')
    expect(output).toContain('class="file-upload__hint"')
    expect(output).toContain('class="file-upload__input"')
    expect(output).toContain('class="file-upload__name"')
    expect(output).toContain('class="file-upload__remove"')
    expect(output).not.toContain('_mergeClass("file-upload__dropzone"')
    // the add(list) block arrow and the filter (_, i) callback return no JSX
    expect(output).toContain('prev.filter((_, i) => i !== index())')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // ─────────────────────── 15. range slider ───────────────────────────────

  it('rangeSlider: forwards root <div> with style object, input and value stay plain', () => {
    const output = transform(`
function RangeSlider(props) {
  return (
    <div class="range" style={{ padding: '8px 0' }}>
      <input class="range__input" type="range" min={props.min ?? 0} max={props.max ?? 100} step={props.step ?? 1} value={props.value} onInput={props.onInput} />
      <span class="range__value">{props.value}</span>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("range"')
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('padding')
    expect(output).toContain('props.style')
    expect(output).toContain('class="range__input"')
    expect(output).toContain('class="range__value"')
    expect(output).not.toContain('_mergeClass("range__input"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('dualRangeSlider: forwards root <div> template-literal class, both inputs stay plain', () => {
    const output = transform(`
function DualRangeSlider(props) {
  return (
    <div class={\`dual-range \${props.disabled ? 'dual-range--disabled' : ''}\`}>
      <input class="dual-range__input" type="range" min={props.min} max={props.max} value={props.minValue} onInput={props.onMinChange} disabled={props.disabled} />
      <input class="dual-range__input" type="range" min={props.min} max={props.max} value={props.maxValue} onInput={props.onMaxChange} disabled={props.disabled} />
      <div class="dual-range__track" />
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('dual-range')
    expect(output).toContain('dual-range--disabled')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="dual-range__input"')
    expect(output).toContain('class="dual-range__track"')
    expect(output).toContain('disabled={props.disabled}')
    expect(output).not.toContain('_mergeClass("dual-range__input"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // ────────────────────── 16. switch toggle ───────────────────────────────

  it('switchToggle: forwards root <button> template-literal class, track/thumb stay plain', () => {
    const output = transform(`
function SwitchToggle(props) {
  return (
    <button class={\`switch \${props.checked ? 'switch--on' : 'switch--off'}\`} type="button" role="switch" aria-checked={props.checked} onClick={props.onChange} disabled={props.disabled}>
      <span class="switch__track"><span class="switch__thumb" /></span>
      <span class="switch__label">{props.checked ? (props.onLabel ?? 'On') : (props.offLabel ?? 'Off')}</span>
    </button>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('switch')
    expect(output).toContain('switch--on')
    expect(output).toContain('switch--off')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="switch__track"')
    expect(output).toContain('class="switch__thumb"')
    expect(output).toContain('class="switch__label"')
    expect(output).not.toContain('_mergeClass("switch__track"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('switchGroup: forwards root <div> and map callback <label> (2 merges)', () => {
    const output = transform(`
function SwitchGroup(props) {
  return (
    <div class="switch-group">
      <h3 class="switch-group__title">{props.title}</h3>
      {props.items.map((item) => (
        <label class={\`switch-group__item \${item.checked ? 'switch-group__item--on' : ''}\`}>
          <input class="switch-group__input" type="checkbox" checked={item.checked} onChange={() => props.onToggle?.(item.id)} />
          <span class="switch-group__label">{item.label}</span>
        </label>
      ))}
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("switch-group"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('switch-group__item')
    expect(output).toContain('switch-group__item--on')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    expect(output).toContain('class="switch-group__title"')
    expect(output).toContain('class="switch-group__input"')
    expect(output).toContain('class="switch-group__label"')
    expect(output).not.toContain('_mergeClass("switch-group__input"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // ────────────────────── 17. stepper input ────────────────────────────────

  it('stepperInput: forwards root <div> with style object, inc/dec arrows not roots', () => {
    const output = transform(`
function StepperInput(props) {
  const [value, setValue] = createSignal(props.value ?? 0)
  const inc = () => setValue((v) => v + (props.step ?? 1))
  const dec = () => setValue((v) => v - (props.step ?? 1))
  return (
    <div class="stepper" style={{ display: 'inline-flex' }}>
      <button class="stepper__btn" type="button" onClick={dec} disabled={value() <= (props.min ?? 0)}>-</button>
      <input class="stepper__field" type="number" value={value()} min={props.min} max={props.max} onInput={(e) => setValue(Number(e.currentTarget.value))} />
      <button class="stepper__btn" type="button" onClick={inc} disabled={value() >= (props.max ?? 100)}>+</button>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("stepper"')
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('display')
    expect(output).toContain('props.style')
    expect(output).toContain('class="stepper__btn"')
    expect(output).toContain('class="stepper__field"')
    expect(output).not.toContain('_mergeClass("stepper__btn"')
    // inc/dec are no-param arrows returning call expressions -> not forwarded;
    // babel strips single-param arrow parens, so assert on the body text
    expect(output).toContain('v => v + (props.step ?? 1)')
    expect(output).toContain('v => v - (props.step ?? 1)')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('stepperField: forwards root <div> template-literal class, control buttons stay plain', () => {
    const output = transform(`
function StepperField(props) {
  const [val, setVal] = createSignal(props.value ?? 0)
  return (
    <div class={\`stepper-field \${props.disabled ? 'stepper-field--disabled' : ''}\`}>
      <label class="stepper-field__label">{props.label}</label>
      <div class="stepper-field__control">
        <button class="stepper-field__btn" type="button" onClick={() => setVal((v) => v - 1)} disabled={props.disabled}>-</button>
        <input class="stepper-field__input" type="number" value={val()} disabled={props.disabled} />
        <button class="stepper-field__btn" type="button" onClick={() => setVal((v) => v + 1)} disabled={props.disabled}>+</button>
      </div>
      <span class="stepper-field__value">{val()}</span>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('stepper-field')
    expect(output).toContain('stepper-field--disabled')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="stepper-field__label"')
    expect(output).toContain('class="stepper-field__control"')
    expect(output).toContain('class="stepper-field__btn"')
    expect(output).toContain('class="stepper-field__input"')
    expect(output).toContain('class="stepper-field__value"')
    expect(output).not.toContain('_mergeClass("stepper-field__btn"')
    // the v => v - 1 / v => v + 1 inner arrows return numbers, not JSX
    // (babel strips single-param arrow parens, so assert on the body text)
    expect(output).toContain('v => v - 1')
    expect(output).toContain('v => v + 1')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})
