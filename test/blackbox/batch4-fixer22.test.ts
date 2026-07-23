import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

const RUNTIME = '@liyang8246/solid-attr-forward/runtime'

function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

function countMergeStyleCalls(output: string): number {
  return (output.match(/_mergeStyle\s*\(/g) ?? []).length
}

// Mega real-world form components. Each test feeds a large, realistic form
// component through the transform and asserts:
//   - props.class / props.style are forwarded onto the root DOM element
//   - the original class string/expression is preserved (merged, not replaced)
//   - nested child elements keep their plain class attributes (only the root
//     of each component function is affected)
//   - the runtime helper import is injected exactly once when forwarding occurs
//   - mergeClass / mergeStyle call counts match the number of forwarded roots
//
// Confirmed plugin behavior (blackbox): the plugin visits EVERY function with a
// parameter (top-level OR nested, including map/For render callbacks) and
// forwards using that function's actual param name. Every forwarded root gets
// BOTH a mergeClass and a mergeStyle call, even when no style attr exists
// (mergeStyle(null, <param>.style) is injected). A root carrying a JSX spread
// attribute is skipped entirely.

describe('mega real-world form components', () => {
  it('contact form: forwards class on <form> root, leaves field children untouched', () => {
    const output = transform(`
function ContactForm(props) {
  const [errors, setErrors] = createStore({ name: '', email: '', msg: '' })
  const validate = () => {
    const next = {}
    if (!props.data.name) next.name = 'Name is required'
    if (!props.data.email) next.email = 'Email is required'
    if (!props.data.message) next.msg = 'Message cannot be empty'
    setErrors(next)
  }
  return (
    <form class="contact-form" onSubmit={validate}>
      <h2 class="form-title">Contact Us</h2>
      <div class="form-group">
        <label class="form-label" for="cf-name">Name</label>
        <input class="form-input" id="cf-name" type="text" value={props.data.name} placeholder="Jane Doe" />
      </div>
      <div class="form-group">
        <label class="form-label" for="cf-email">Email</label>
        <input class="form-input" id="cf-email" type="email" value={props.data.email} placeholder="jane@example.com" />
      </div>
      <div class="form-group">
        <label class="form-label" for="cf-phone">Phone</label>
        <input class="form-input" id="cf-phone" type="tel" value={props.data.phone} placeholder="optional" />
      </div>
      <div class="form-group">
        <label class="form-label" for="cf-msg">Message</label>
        <textarea class="form-input" id="cf-msg" rows={4} value={props.data.message} placeholder="How can we help?" />
      </div>
      {errors.name && <p class="error-text">{errors.name}</p>}
      {errors.email && <p class="error-text">{errors.email}</p>}
      {errors.msg && <p class="error-text">{errors.msg}</p>}
      <div class="form-actions">
        <button class="btn btn-primary" type="submit">Send Message</button>
        <button class="btn btn-secondary" type="reset">Clear</button>
      </div>
    </form>
  )
}`)
    // root <form class="contact-form"> is forwarded
    expect(output).toContain('_mergeClass("contact-form"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain(RUNTIME)
    // nested child elements keep their plain class string attributes
    expect(output).toContain('class="form-title"')
    expect(output).toContain('class="form-input"')
    expect(output).toContain('class="error-text"')
    expect(output).toContain('class="btn btn-primary"')
    // exactly one root forwarded (no nested functions returning JSX)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('dynamic form: forwards form root and <For> render-callback root independently', () => {
    const output = transform(`
function DynamicForm(props) {
  const [state, setState] = createStore({ values: {} })
  const update = (name, val) => setState('values', name, val)
  return (
    <form class={\`dynamic-form \${props.mode}\`} onSubmit={props.onSubmit}>
      <h2 class="form-heading">{props.title}</h2>
      <p class="form-subtitle">{props.subtitle}</p>
      <For each={props.fields}>{(field) => <div class="field-row" data-name={field.name}>
        <label class="field-label">{field.label}</label>
        <input class="field-input" type={field.type} value={state.values[field.name]} onInput={(e) => update(field.name, e.currentTarget.value)} />
        {field.hint && <span class="field-hint">{field.hint}</span>}
      </div>}</For>
      <div class="form-footer">
        <button class="btn submit" type="submit">Save Changes</button>
        <button class="btn cancel" type="button" onClick={props.onCancel}>Cancel</button>
      </div>
    </form>
  )
}`)
    // form root forwarded; the template-literal class is preserved inside mergeClass
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('dynamic-form')
    expect(output).toContain('props.mode')
    // <For> render callback is a nested arrow (param field) -> forwarded too
    expect(output).toContain('_mergeClass("field-row"')
    expect(output).toContain('field.class')
    // children inside the callback div and the form stay plain
    expect(output).toContain('class="field-label"')
    expect(output).toContain('class="field-input"')
    expect(output).toContain('class="field-hint"')
    expect(output).toContain('class="btn submit"')
    // two roots forwarded: the <form> + the <For> callback <div>
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  it('conditional form: ternaries in children are not treated as roots', () => {
    const output = transform(`
function ConditionalForm(props) {
  const [form, setForm] = createStore({ type: 'basic', name: '', company: '', taxId: '' })
  const setType = (e) => setForm('type', e.currentTarget.value)
  const setName = (e) => setForm('name', e.currentTarget.value)
  const setCompany = (e) => setForm('company', e.currentTarget.value)
  const setTaxId = (e) => setForm('taxId', e.currentTarget.value)
  return (
    <form class="cond-form" onSubmit={props.onSubmit}>
      <div class="form-row">
        <label class="form-label">Account Type</label>
        <select class="form-select" value={form.type} onChange={setType}>
          <option value="basic">Basic</option>
          <option value="pro">Professional</option>
        </select>
      </div>
      <div class="form-row">
        <label class="form-label">Full Name</label>
        <input class="form-input" type="text" value={form.name} onInput={setName} />
      </div>
      {form.type === 'pro' ? (
        <div class="form-row pro-only">
          <label class="form-label">Company</label>
          <input class="form-input" type="text" value={form.company} onInput={setCompany} />
        </div>
      ) : null}
      {form.type === 'pro' ? (
        <div class="form-row pro-only">
          <label class="form-label">Tax ID</label>
          <input class="form-input" type="text" value={form.taxId} onInput={setTaxId} />
        </div>
      ) : null}
      <button class="btn submit" type="submit">Continue</button>
    </form>
  )
}`)
    // only the <form> root is forwarded
    expect(output).toContain('_mergeClass("cond-form"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
    // ternary branches live inside JSX children, not in return position ->
    // they are NOT roots, so their classes stay plain string attributes
    expect(output).toContain('class="form-row pro-only"')
    expect(output).toContain('class="form-select"')
    expect(output).toContain('class="form-input"')
    expect(output).toContain('class="btn submit"')
    // exactly one root forwarded
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('stepper wizard: forwards <div> wrapper root, leaves step panes untouched', () => {
    const output = transform(`
function Wizard(props) {
  const [state, setState] = createStore({ step: 1, username: '', fullname: '' })
  const next = () => setState('step', (s) => Math.min(s.step + 1, 3))
  const back = () => setState('step', (s) => Math.max(s.step - 1, 1))
  const setField = (k) => (e) => setState(k, e.currentTarget.value)
  return (
    <div class="wizard">
      <div class="wizard-header">
        <h2 class="wizard-title">{props.title}</h2>
        <div class="step-indicator">
          <span class="step-dot active">1</span>
          <span class="step-dot">2</span>
          <span class="step-dot">3</span>
        </div>
      </div>
      <div class="wizard-body">
        {state.step === 1 && (
          <div class="step-pane">
            <h3 class="pane-title">Account</h3>
            <input class="pane-input" type="text" placeholder="Username" value={state.username} onInput={setField('username')} />
          </div>
        )}
        {state.step === 2 && (
          <div class="step-pane">
            <h3 class="pane-title">Profile</h3>
            <input class="pane-input" type="text" placeholder="Full name" value={state.fullname} onInput={setField('fullname')} />
          </div>
        )}
        {state.step === 3 && (
          <div class="step-pane">
            <h3 class="pane-title">Confirm</h3>
            <p class="pane-text">Review your details before finishing.</p>
          </div>
        )}
      </div>
      <div class="wizard-footer">
        <button class="btn btn-back" onClick={back} disabled={state.step === 1}>Back</button>
        <button class="btn btn-next" onClick={next} disabled={state.step === 3}>Next</button>
      </div>
    </div>
  )
}`)
    // root <div class="wizard"> is forwarded
    expect(output).toContain('_mergeClass("wizard"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain(RUNTIME)
    // the &&-expression panes are JSX children, not roots -> classes stay plain
    expect(output).toContain('class="step-pane"')
    expect(output).toContain('class="step-dot active"')
    expect(output).toContain('class="pane-title"')
    expect(output).toContain('class="btn btn-next"')
    // exactly one root forwarded
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('map-callback roots are forwarded alongside the form root', () => {
    const output = transform(`
function FieldForm(props) {
  return (
    <form class="field-form" onSubmit={props.onSubmit}>
      <h2 class="form-title">{props.title}</h2>
      {props.fields.map((f) => <input name={f.name} type={f.type} label={f.label} class="field" />)}
      {props.fields.map((f) => <input name={f.name + '_confirm'} type={f.type} label={f.label + ' Confirm'} class="field confirm" />)}
      <div class="form-actions">
        <button class="btn primary" type="submit">Submit</button>
        <button class="btn ghost" type="reset">Reset</button>
      </div>
    </form>
  )
}`)
    // form root forwarded
    expect(output).toContain('_mergeClass("field-form"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
    // each map callback is a nested arrow (param f) whose <input> root is forwarded
    expect(output).toContain('_mergeClass("field"')
    expect(output).toContain('_mergeClass("field confirm"')
    expect(output).toContain('f.class')
    // non-class props on <input> survive the transform untouched
    expect(output).toContain('name={f.name}')
    expect(output).toContain('type={f.type}')
    // sibling static children keep plain class attributes
    expect(output).toContain('class="form-title"')
    expect(output).toContain('class="form-actions"')
    expect(output).toContain('class="btn primary"')
    // 1 form root + 2 map-callback roots = 3 forwarded roots
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countMergeStyleCalls(output)).toBe(3)
  })

  it('inline validation form: dynamic class expression is wrapped, not replaced', () => {
    const output = transform(`
function ValidationForm(props) {
  const [values, setValues] = createStore({ email: '', pass: '' })
  const errors = createMemo(() => {
    const e = {}
    if (!values.email) e.email = 'Email is required'
    if (!values.pass) e.pass = 'Password is required'
    else if (values.pass.length < 8) e.pass = 'Password too short'
    return e
  })
  const isValid = createMemo(() => !errors().email && !errors().pass)
  const formClass = createMemo(() => \`form \${isValid() ? 'valid' : 'invalid'}\`)
  const update = (k) => (e) => setValues(k, e.currentTarget.value)
  return (
    <form class={formClass()} onSubmit={props.onSubmit}>
      <div class="field">
        <label class="label">Email</label>
        <input class="input" type="email" value={values.email} onInput={update('email')} />
        {errors().email && <p class="error">{errors().email}</p>}
      </div>
      <div class="field">
        <label class="label">Password</label>
        <input class="input" type="password" value={values.pass} onInput={update('pass')} />
        {errors().pass && <p class="error">{errors().pass}</p>}
      </div>
      <button class="btn" type="submit" disabled={!isValid()}>Sign In</button>
    </form>
  )
}`)
    // root <form class={formClass()}> forwarded: the call expression is kept
    // inside mergeClass (merged with props.class), not dropped or replaced
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('formClass()')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
    // children keep their plain class attributes
    expect(output).toContain('class="field"')
    expect(output).toContain('class="input"')
    expect(output).toContain('class="error"')
    expect(output).toContain('class="btn"')
    // exactly one root forwarded (memo/update callbacks return no JSX)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('spread props on root: forwarding is skipped, original class preserved verbatim', () => {
    const output = transform(`
function SpreadForm(props) {
  return (
    <form {...props} class="spread-form">
      <h2 class="form-title">{props.title}</h2>
      <div class="form-group">
        <label class="form-label">Search</label>
        <input class="form-input" type="search" value={props.query} placeholder="Type a query" />
      </div>
      <div class="form-group">
        <label class="form-label">Filters</label>
        <select class="form-select" value={props.filter} onChange={props.onFilter}>
          <option value="all">All</option>
          <option value="active">Active</option>
        </select>
      </div>
      <div class="form-actions">
        <button class="btn primary" type="submit">Search</button>
        <button class="btn ghost" type="button" onClick={props.onClose}>Close</button>
      </div>
    </form>
  )
}`)
    // the root <form> carries a JSX spread attribute -> the plugin skips it
    // entirely (the user is manually managing props), so no helpers are injected
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('_mergeStyle')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain(RUNTIME)
    // the original class survives untouched as a plain string attribute
    expect(output).toContain('class="spread-form"')
    // no crash: output is a non-empty string
    expect(typeof output).toBe('string')
    expect(output.length).toBeGreaterThan(0)
    // zero merge calls
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
  })
})
