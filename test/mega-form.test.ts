import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, RUNTIME, transform } from './_helpers'

// Count the injected mergeClass / mergeStyle helper invocations in transformed
// output. Each forwarded root DOM element yields exactly one _mergeClass( and
// one _mergeStyle( call, so the totals pin the exact number of forwarded roots.
function countMC(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

function countMS(output: string): number {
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

// Mega real-world form-system stress tests. Each constant below is a large
// (30-50 line) SolidJS form component exercising signals, stores, <For>
// iteration, ternary state branches, dynamic template-literal classes, and
// computed style objects — the patterns you meet in production form libraries.
//
// Confirmed plugin behavior (blackbox):
//   - The plugin visits EVERY function with a parameter (top-level OR nested,
//     including <For>/.map()/Array.from render callbacks) and forwards using
//     that function's own param name.
//   - Only the *root* JSX element(s) of each visited function are forwarded.
//     JSX children (including ternaries and logical-&& branches nested inside
//     a returned element) are NOT roots and stay plain.
//   - A return-position ternary `cond ? <A/> : <B/>` forwards BOTH branches.
//   - Every forwarded root gets BOTH mergeClass and mergeStyle injected, even
//     when no style attribute exists (mergeStyle(null, <param>.style)).
//   - Top-level functions whose root is a non-DOM element (component, Fragment)
//     throw a compile-time error naming the component and offending tag.

// 1. LoginForm — <form> root, createSignal for email/password, validation +
// submit handler. Only the <form> is a forwarded root; signal handlers and
// inline onInput arrows return call expressions (no JSX) -> not forwarded.
const LOGIN_FORM = `function LoginForm(props) {
  const [email, setEmail] = createSignal('')
  const [password, setPassword] = createSignal('')
  const [error, setError] = createSignal('')
  const [loading, setLoading] = createSignal(false)

  const validate = () => {
    if (!email()) return setError('Email is required')
    if (!password()) return setError('Password is required')
    if (password().length < 8) return setError('Password too short')
    setError('')
  }

  const submit = (e) => {
    e.preventDefault()
    validate()
    if (error()) return
    setLoading(true)
    props.onSubmit?.({ email: email(), password: password() })
    setLoading(false)
  }

  return (
    <form class="login-form" onSubmit={submit}>
      <h2 class="login-form__title">Sign In</h2>
      <div class="login-form__field">
        <label class="login-form__label" for="lf-email">Email</label>
        <input class="login-form__input" id="lf-email" type="email" value={email()} onInput={(e) => setEmail(e.currentTarget.value)} placeholder="you@example.com" />
      </div>
      <div class="login-form__field">
        <label class="login-form__label" for="lf-pass">Password</label>
        <input class="login-form__input" id="lf-pass" type="password" value={password()} onInput={(e) => setPassword(e.currentTarget.value)} placeholder="********" />
      </div>
      {error() && <p class="login-form__error">{error()}</p>}
      <button class="login-form__submit" type="submit" disabled={loading()}>
        {loading() ? 'Signing in...' : 'Sign In'}
      </button>
    </form>
  )
}`

// 2. RegistrationForm — <form> root + one <For> callback returning a <div>.
// The curried update(field) returns an inner arrow (not JSX) -> not forwarded.
// Total = 2 forwarded roots (form + For callback div, param `field`).
const REGISTRATION_FORM = `function RegistrationForm(props) {
  const [form, setForm] = createStore({
    username: '',
    email: '',
    password: '',
    confirm: '',
    agree: false,
  })
  const [errors, setErrors] = createStore({})

  const update = (field) => (e) => setForm(field, e.currentTarget.value)
  const toggleAgree = () => setForm('agree', (a) => !a)

  const validate = () => {
    const next = {}
    if (!form.username) next.username = 'Required'
    if (!form.email.includes('@')) next.email = 'Invalid email'
    if (form.password.length < 8) next.password = 'Too short'
    if (form.password !== form.confirm) next.confirm = 'Does not match'
    if (!form.agree) next.agree = 'You must agree'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const submit = (e) => {
    e.preventDefault()
    if (validate()) props.onComplete?.(form)
  }

  return (
    <form class="reg-form" onSubmit={submit}>
      <h2 class="reg-form__heading">{props.title ?? 'Create Account'}</h2>
      <For each={props.fields ?? []}>
        {(field) => (
          <div class="reg-form__row" data-field={field.name}>
            <label class="reg-form__label">{field.label}</label>
            <input class="reg-form__input" type={field.type} value={form[field.name]} onInput={update(field.name)} />
            {errors[field.name] && <span class="reg-form__error">{errors[field.name]}</span>}
          </div>
        )}
      </For>
      <div class="reg-form__row">
        <label class="reg-form__checkbox-label">
          <input class="reg-form__checkbox" type="checkbox" checked={form.agree} onChange={toggleAgree} />
          I agree to the terms
        </label>
      </div>
      <button class="reg-form__submit" type="submit" disabled={!form.agree}>Register</button>
    </form>
  )
}`

// 3. ContactForm — <form> root. The success/error ternary lives in JSX
// children (a {expr} slot), NOT in return position -> its branches are not
// roots and stay plain. Total = 1 forwarded root.
const CONTACT_FORM = `function ContactForm(props) {
  const [form, setForm] = createStore({ name: '', email: '', message: '' })
  const [status, setStatus] = createSignal('idle')

  const update = (field) => (e) => setForm(field, e.currentTarget.value)

  const submit = (e) => {
    e.preventDefault()
    setStatus('submitting')
    props.onSubmit?.(form, (ok) => setStatus(ok ? 'success' : 'error'))
  }

  return (
    <form class="contact-form" onSubmit={submit}>
      <div class="contact-form__row">
        <label class="contact-form__label" for="cf-name">Name</label>
        <input class="contact-form__input" id="cf-name" value={form.name} onInput={update('name')} />
      </div>
      <div class="contact-form__row">
        <label class="contact-form__label" for="cf-email">Email</label>
        <input class="contact-form__input" id="cf-email" type="email" value={form.email} onInput={update('email')} />
      </div>
      <div class="contact-form__row">
        <label class="contact-form__label" for="cf-msg">Message</label>
        <textarea class="contact-form__textarea" id="cf-msg" rows={5} value={form.message} onInput={update('message')} />
      </div>
      <button class="contact-form__submit" type="submit" disabled={status() === 'submitting'}>
        {status() === 'submitting' ? 'Sending...' : 'Send'}
      </button>
      {status() === 'success'
        ? <div class="contact-form__success">Thanks! We will be in touch.</div>
        : status() === 'error'
          ? <div class="contact-form__error">Something went wrong. Try again.</div>
          : null}
    </form>
  )
}`

// 4. SearchBar — <div> root. <Show> lives in JSX children (not a root) so it
// does NOT throw. The <For> callback (item) => <li> is a nested function whose
// root <li> IS forwarded against `item`. Total = 2 (div + For li).
const SEARCH_BAR = `function SearchBar(props) {
  const [query, setQuery] = createSignal('')
  const [focused, setFocused] = createSignal(false)

  const results = createMemo(() => {
    const q = query().trim().toLowerCase()
    if (!q) return []
    return (props.items ?? []).filter((item) => item.label.toLowerCase().includes(q))
  })

  const select = (item) => {
    setQuery('')
    props.onSelect?.(item)
  }

  return (
    <div class="search-bar">
      <div class="search-bar__input-wrap">
        <input class="search-bar__input" type="search" value={query()} onInput={(e) => setQuery(e.currentTarget.value)} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} placeholder={props.placeholder ?? 'Search...'} />
        <button class="search-bar__btn" type="button" onClick={() => select(results()[0])}>&#128269;</button>
      </div>
      <Show when={focused() && results().length > 0} fallback={<div class="search-bar__hint">No matches</div>}>
        <ul class="search-bar__results">
          <For each={results()}>
            {(item) => (
              <li class="search-bar__result" data-id={item.id} onClick={() => select(item)}>
                <span class="search-bar__result-label">{item.label}</span>
                <span class="search-bar__result-meta">{item.category}</span>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </div>
  )
}`

// 5. SettingsForm — <div> root + NESTED <For> callbacks. The outer For callback
// (section) returns a <section> root; the inner For callback (field) returns a
// <div> root. Both are forwarded. Total = 3 (root + outer For + inner For).
const SETTINGS_FORM = `function SettingsForm(props) {
  const [settings, setSettings] = createStore(props.initial ?? {})
  const [dirty, setDirty] = createSignal(false)

  const update = (section, key) => (e) => {
    setSettings(section, key, e.currentTarget.value)
    setDirty(true)
  }

  const save = (e) => {
    e.preventDefault()
    props.onSave?.(settings)
    setDirty(false)
  }

  return (
    <div class="settings-form">
      <header class="settings-form__header">
        <h2 class="settings-form__title">{props.title ?? 'Settings'}</h2>
        <button class="settings-form__save" type="button" onClick={save} disabled={!dirty()}>Save</button>
      </header>
      <For each={props.sections ?? []}>
        {(section) => (
          <section class="settings-form__section" data-section={section.id}>
            <h3 class="settings-form__section-title">{section.title}</h3>
            <For each={section.fields ?? []}>
              {(field) => (
                <div class="settings-form__field" data-field={field.name}>
                  <label class="settings-form__label">{field.label}</label>
                  <input class="settings-form__input" type={field.type ?? 'text'} value={settings[section.id]?.[field.name] ?? ''} onInput={update(section.id, field.name)} />
                  {field.help && <p class="settings-form__help">{field.help}</p>}
                </div>
              )}
            </For>
          </section>
        )}
      </For>
    </div>
  )
}`

// 6. FileUpload — <div> root + one <For> callback (file) => <div>. Drag/hover
// handlers and the remove() block-body arrow return no JSX -> not forwarded.
// Total = 2 (root + For callback div, param `file`).
const FILE_UPLOAD = `function FileUpload(props) {
  const [files, setFiles] = createSignal([])
  const [dragging, setDragging] = createSignal(false)
  const [error, setError] = createSignal('')

  const addFiles = (list) => {
    const next = [...files(), ...list].slice(0, props.maxFiles ?? 5)
    setFiles(next)
    props.onChange?.(next)
  }

  const onDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    const list = Array.from(e.dataTransfer.files)
    if (list.length > (props.maxFiles ?? 5)) return setError('Too many files')
    addFiles(list)
  }

  const remove = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index))
  }

  return (
    <div class="file-upload" onDragOver={(e) => { e.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={onDrop}>
      <div class="file-upload__dropzone" classList={{ 'file-upload__dropzone--active': dragging() }}>
        <p class="file-upload__hint">{dragging() ? 'Drop files here' : 'Drag files or click to browse'}</p>
        <input class="file-upload__input" type="file" multiple onChange={(e) => addFiles(Array.from(e.target.files))} />
      </div>
      {error() && <p class="file-upload__error">{error()}</p>}
      <For each={files()}>
        {(file, index) => (
          <div class="file-upload__item" data-index={index()}>
            <span class="file-upload__item-name">{file.name}</span>
            <span class="file-upload__item-size">{(file.size / 1024).toFixed(1)} KB</span>
            <button class="file-upload__item-remove" type="button" onClick={() => remove(index())}>&#10005;</button>
          </div>
        )}
      </For>
    </div>
  )
}`

// 7. MultiStepForm — return-position chained ternary with 3 DOM branches.
// collectJSXFromNode recurses both consequent + alternate of a ternary, so all
// three <div> branches are collected as roots and forwarded against `props`.
// Total = 3 (one per ternary branch).
const MULTI_STEP_FORM = `function MultiStepForm(props) {
  const [step, setStep] = createSignal(1)
  const [data, setData] = createStore({})

  const next = () => setStep((s) => Math.min(s + 1, 3))
  const back = () => setStep((s) => Math.max(s - 1, 1))
  const set = (key) => (e) => { setData(key, e.currentTarget.value) }

  return (
    step() === 1
      ? <div class="step step--account">
          <h2 class="step__title">Account</h2>
          <div class="step__field">
            <label class="step__label">Email</label>
            <input class="step__input" type="email" value={data.email ?? ''} onInput={set('email')} />
          </div>
          <div class="step__field">
            <label class="step__label">Password</label>
            <input class="step__input" type="password" value={data.password ?? ''} onInput={set('password')} />
          </div>
          <button class="step__nav step__nav--next" type="button" onClick={next}>Continue</button>
        </div>
      : step() === 2
        ? <div class="step step--profile">
            <h2 class="step__title">Profile</h2>
            <div class="step__field">
              <label class="step__label">Full Name</label>
              <input class="step__input" type="text" value={data.name ?? ''} onInput={set('name')} />
            </div>
            <div class="step__field">
              <label class="step__label">Bio</label>
              <textarea class="step__input" rows={3} value={data.bio ?? ''} onInput={set('bio')} />
            </div>
            <div class="step__nav-row">
              <button class="step__nav step__nav--back" type="button" onClick={back}>Back</button>
              <button class="step__nav step__nav--next" type="button" onClick={next}>Continue</button>
            </div>
          </div>
        : <div class="step step--confirm">
            <h2 class="step__title">Confirm</h2>
            <dl class="step__summary">
              <dt class="step__summary-key">Email</dt>
              <dd class="step__summary-value">{data.email}</dd>
              <dt class="step__summary-key">Name</dt>
              <dd class="step__summary-value">{data.name}</dd>
            </dl>
            <div class="step__nav-row">
              <button class="step__nav step__nav--back" type="button" onClick={back}>Back</button>
              <button class="step__nav step__nav--submit" type="button" onClick={() => props.onSubmit?.(data)}>Submit</button>
            </div>
          </div>
  )
}`

// 8. FilterPanel — <div> root + two nested <For> callbacks. The outer For
// callback (group) returns a <div>; the inner For callback (option) returns a
// <button>. The {expanded() && <div>...} is JSX children (not a return) ->
// not a root. Total = 3 (root + outer For div + inner For button).
const FILTER_PANEL = `function FilterPanel(props) {
  const [active, setActive] = createSignal(props.initial ?? {})
  const [expanded, setExpanded] = createSignal(true)

  const toggle = (group, value) => {
    setActive((prev) => ({ ...prev, [group]: prev[group] === value ? null : value }))
  }

  const clear = () => {
    setActive({})
    props.onChange?.({})
  }

  return (
    <div class="filter-panel">
      <header class="filter-panel__header">
        <h2 class="filter-panel__title">{props.title ?? 'Filters'}</h2>
        <button class="filter-panel__toggle" type="button" onClick={() => setExpanded((e) => !e)}>{expanded() ? '-' : '+'}</button>
        <button class="filter-panel__clear" type="button" onClick={clear} disabled={!Object.keys(active()).length}>Clear</button>
      </header>
      {expanded() && (
        <div class="filter-panel__body">
          <For each={props.groups ?? []}>
            {(group) => (
              <div class="filter-panel__group" data-group={group.id}>
                <h3 class="filter-panel__group-title">{group.label}</h3>
                <For each={group.options ?? []}>
                  {(option) => (
                    <button class={\`filter-panel__option \${active()[group.id] === option.value ? 'filter-panel__option--active' : ''}\`} type="button" onClick={() => toggle(group.id, option.value)}>
                      {option.label}
                    </button>
                  )}
                </For>
              </div>
            )}
          </For>
        </div>
      )}
    </div>
  )
}`

// 9. RatingWidget — <div> root + one <For> callback (star) => <button>. The
// stars() memo builds an array via Array.from with a callback (_, i) => i + 1
// that returns a number (not JSX) -> not forwarded. Total = 2.
const RATING_WIDGET = `function RatingWidget(props) {
  const [rating, setRating] = createSignal(props.value ?? 0)
  const [hover, setHover] = createSignal(0)

  const select = (value) => {
    setRating(value)
    props.onChange?.(value)
  }

  const stars = () => Array.from({ length: props.max ?? 5 }, (_, i) => i + 1)

  return (
    <div class="rating-widget">
      <div class="rating-widget__stars">
        <For each={stars()}>
          {(star) => (
            <button
              class={\`rating-widget__star \${hover() >= star || rating() >= star ? 'rating-widget__star--active' : ''}\`}
              type="button"
              onMouseEnter={() => setHover(star)}
              onMouseLeave={() => setHover(0)}
              onClick={() => select(star)}
              aria-label={\`\${star} star\${star > 1 ? 's' : ''}\`}
            >
              &#9733;
            </button>
          )}
        </For>
      </div>
      <span class="rating-widget__value">{rating()} / {props.max ?? 5}</span>
    </div>
  )
}`

// 10. ToggleSwitch — <button> root with a dynamic template-literal class. No
// nested functions return JSX. Total = 1 forwarded root.
const TOGGLE_SWITCH = `function ToggleSwitch(props) {
  const [on, setOn] = createSignal(props.checked ?? false)

  const toggle = () => {
    const next = !on()
    setOn(next)
    props.onChange?.(next)
  }

  return (
    <button
      class={\`toggle-switch \${on() ? 'toggle-switch--on' : 'toggle-switch--off'}\`}
      type="button"
      role="switch"
      aria-checked={on()}
      onClick={toggle}
      disabled={props.disabled ?? false}
    >
      <span class="toggle-switch__track">
        <span class="toggle-switch__thumb" />
      </span>
      <span class="toggle-switch__label">{on() ? (props.onLabel ?? 'On') : (props.offLabel ?? 'Off')}</span>
    </button>
  )
}`

// 11. FormField — <div> wrapper root with a dynamic template-literal class.
// The error/hint ternary lives in JSX children -> branches not forwarded.
// Total = 1 forwarded root.
const FORM_FIELD = `function FormField(props) {
  const [touched, setTouched] = createSignal(false)

  const showError = () => touched() && props.error

  return (
    <div class={\`form-field \${showError() ? 'form-field--error' : ''}\`}>
      <label class="form-field__label" for={props.id}>
        {props.label}
        {props.required && <span class="form-field__required">*</span>}
      </label>
      <input
        class="form-field__input"
        id={props.id}
        type={props.type ?? 'text'}
        value={props.value ?? ''}
        onInput={props.onInput}
        onFocus={() => setTouched(true)}
        placeholder={props.placeholder}
        disabled={props.disabled ?? false}
      />
      {showError()
        ? <p class="form-field__error-text">{props.error}</p>
        : props.hint
          ? <p class="form-field__hint">{props.hint}</p>
          : null}
    </div>
  )
}`

// 12. DatePicker — <div> root + two <For> callbacks (both param `day`). The
// first For (weekdays) callback returns a <span>; the second (days) returns a
// <button>. The days() memo's Array.from callback (_, i) returns a ternary of
// null/number (no JSX) -> not forwarded. Total = 3 (root + 2 For callbacks).
const DATE_PICKER = `function DatePicker(props) {
  const [view, setView] = createSignal(props.value ? new Date(props.value) : new Date())
  const [open, setOpen] = createSignal(false)

  const weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
  const days = createMemo(() => {
    const d = new Date(view().getFullYear(), view().getMonth(), 1)
    const start = d.getDay()
    const daysInMonth = new Date(view().getFullYear(), view().getMonth() + 1, 0).getDate()
    return Array.from({ length: 42 }, (_, i) => {
      const day = i - start + 1
      return day < 1 || day > daysInMonth ? null : day
    })
  })

  const select = (day) => {
    const next = new Date(view().getFullYear(), view().getMonth(), day)
    props.onChange?.(next)
    setOpen(false)
  }

  return (
    <div class="datepicker">
      <div class="datepicker__header">
        <button class="datepicker__nav" type="button" onClick={() => setView(new Date(view().getFullYear(), view().getMonth() - 1, 1))}>&#8249;</button>
        <span class="datepicker__month">{view().toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</span>
        <button class="datepicker__nav" type="button" onClick={() => setView(new Date(view().getFullYear(), view().getMonth() + 1, 1))}>&#8250;</button>
      </div>
      <div class="datepicker__weekdays">
        <For each={weekdays}>
          {(day) => <span class="datepicker__weekday">{day}</span>}
        </For>
      </div>
      <div class="datepicker__days">
        <For each={days()}>
          {(day) => (
            <button class={\`datepicker__day \${day ? '' : 'datepicker__day--empty'}\`} type="button" disabled={!day} onClick={() => day && select(day)}>
              {day ?? ''}
            </button>
          )}
        </For>
      </div>
    </div>
  )
}`

describe('mega real-world form system', () => {
  it('loginForm: forwards the root <form>, leaves field children untouched (1 merge)', () => {
    const output = transform(LOGIN_FORM)
    // runtime import injected exactly once
    expect(output).toContain(RUNTIME)
    expect((output.match(new RegExp(RUNTIME.replace(/[.*+?^${}()|[\]\\]/g, '\\\\$&'), 'g')) ?? []).length).toBe(1)
    // root <form class="login-form"> wrapped in _mergeClass, props.class referenced
    expect(output).toContain('_mergeClass("login-form"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // nested child classes stay plain string literals (not wrapped)
    expect(output).toContain('class="login-form__title"')
    expect(output).toContain('class="login-form__field"')
    expect(output).toContain('class="login-form__input"')
    expect(output).toContain('class="login-form__error"')
    expect(output).toContain('class="login-form__submit"')
    expect(output).not.toContain('_mergeClass("login-form__input"')
    // exactly one forwarded root -> 1 mergeClass + 1 mergeStyle
    expect(countMC(output)).toBe(1)
    expect(countMS(output)).toBe(1)
  })

  it('registrationForm: forwards root <form> and <For> callback root independently (2 merges)', () => {
    const output = transform(REGISTRATION_FORM)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // root form forwarded against `props`
    expect(output).toContain('_mergeClass("reg-form"')
    // <For> callback root <div class="reg-form__row"> forwarded against `field`
    expect(output).toContain('_mergeClass("reg-form__row"')
    expect(output).toContain('field.class')
    expect(output).toContain('field.style')
    // nested children inside the callback div stay plain
    expect(output).toContain('class="reg-form__label"')
    expect(output).toContain('class="reg-form__input"')
    expect(output).toContain('class="reg-form__error"')
    expect(output).toContain('class="reg-form__checkbox"')
    expect(output).not.toContain('_mergeClass("reg-form__label"')
    expect(countMC(output)).toBe(2)
    expect(countMS(output)).toBe(2)
  })

  it('registrationForm: the curried update(field) arrow does not produce a forwarded root', () => {
    const output = transform(REGISTRATION_FORM)
    // update returns an inner arrow (not JSX) -> no _mergeClass beyond the 2 roots
    expect(countMC(output)).toBe(2)
    // the inner arrow body is a plain call, not wrapped
    expect(output).toContain('setForm(field, e.currentTarget.value)')
    // checkbox + submit are plain children
    expect(output).toContain('class="reg-form__checkbox-label"')
    expect(output).toContain('class="reg-form__submit"')
    expect(output).not.toContain('_mergeClass("reg-form__submit"')
  })

  it('contactForm: forwards root <form>, ternary in JSX children is NOT a root (1 merge)', () => {
    const output = transform(CONTACT_FORM)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // root form forwarded
    expect(output).toContain('_mergeClass("contact-form"')
    // the success/error ternary branches live in JSX children -> classes stay plain
    expect(output).toContain('class="contact-form__success"')
    expect(output).toContain('class="contact-form__error"')
    expect(output).not.toContain('_mergeClass("contact-form__success"')
    // other nested children stay plain
    expect(output).toContain('class="contact-form__row"')
    expect(output).toContain('class="contact-form__textarea"')
    expect(output).toContain('class="contact-form__submit"')
    // exactly one forwarded root
    expect(countMC(output)).toBe(1)
    expect(countMS(output)).toBe(1)
  })

  it('searchBar: forwards root <div> and <For> callback <li>; <Show> in children does not throw (2 merges)', () => {
    const output = transform(SEARCH_BAR)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // root div forwarded against props
    expect(output).toContain('_mergeClass("search-bar"')
    // <For> callback <li> forwarded against `item`
    expect(output).toContain('_mergeClass("search-bar__result"')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    // <Show> + nested <ul> are children, not roots -> stay plain, no throw
    expect(output).toContain('class="search-bar__results"')
    expect(output).toContain('class="search-bar__hint"')
    expect(output).toContain('class="search-bar__result-label"')
    expect(output).not.toContain('_mergeClass("search-bar__results"')
    expect(countMC(output)).toBe(2)
    expect(countMS(output)).toBe(2)
  })

  it('settingsForm: forwards root <div>, outer <For> <section>, and inner <For> <div> (3 merges)', () => {
    const output = transform(SETTINGS_FORM)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // root div forwarded against props
    expect(output).toContain('_mergeClass("settings-form"')
    // outer For callback root <section> forwarded against `section`
    expect(output).toContain('_mergeClass("settings-form__section"')
    expect(output).toContain('section.class')
    expect(output).toContain('section.style')
    // inner For callback root <div> forwarded against `field`
    expect(output).toContain('_mergeClass("settings-form__field"')
    expect(output).toContain('field.class')
    expect(output).toContain('field.style')
    // nested children stay plain
    expect(output).toContain('class="settings-form__header"')
    expect(output).toContain('class="settings-form__label"')
    expect(output).toContain('class="settings-form__help"')
    expect(output).not.toContain('_mergeClass("settings-form__header"')
    expect(countMC(output)).toBe(3)
    expect(countMS(output)).toBe(3)
  })

  it('settingsForm: the curried update(section, key) arrow yields no forwarded root', () => {
    const output = transform(SETTINGS_FORM)
    // update body is an inner arrow returning a block (no JSX) -> only 3 roots
    expect(countMC(output)).toBe(3)
    // the inner arrow body survives unwrapped
    expect(output).toContain('setSettings(section, key, e.currentTarget.value)')
    // save button is a plain child
    expect(output).toContain('class="settings-form__save"')
    expect(output).not.toContain('_mergeClass("settings-form__save"')
  })

  it('fileUpload: forwards root <div> and <For> callback <div> (2 merges)', () => {
    const output = transform(FILE_UPLOAD)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // root div forwarded against props
    expect(output).toContain('_mergeClass("file-upload"')
    // <For> callback root <div> forwarded against `file`
    expect(output).toContain('_mergeClass("file-upload__item"')
    expect(output).toContain('file.class')
    expect(output).toContain('file.style')
    // nested children stay plain
    expect(output).toContain('class="file-upload__dropzone"')
    expect(output).toContain('class="file-upload__hint"')
    expect(output).toContain('class="file-upload__item-name"')
    expect(output).toContain('class="file-upload__item-remove"')
    expect(output).not.toContain('_mergeClass("file-upload__dropzone"')
    expect(countMC(output)).toBe(2)
    expect(countMS(output)).toBe(2)
  })

  it('fileUpload: drag/blur handlers and remove() return no JSX -> not forwarded', () => {
    const output = transform(FILE_UPLOAD)
    // only 2 forwarded roots despite many inline arrow handlers
    expect(countMC(output)).toBe(2)
    // the remove arrow filter callback (_, i) returns a boolean, not JSX
    expect(output).toContain('prev.filter((_, i) => i !== index)')
    // error paragraph is a child, not a root
    expect(output).toContain('class="file-upload__error"')
    expect(output).not.toContain('_mergeClass("file-upload__error"')
  })

  it('multiStepForm: all three ternary branch <div> roots are forwarded against props (3 merges)', () => {
    const output = transform(MULTI_STEP_FORM)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // each branch's root class is wrapped in _mergeClass
    expect(output).toContain('_mergeClass("step step--account"')
    expect(output).toContain('_mergeClass("step step--profile"')
    expect(output).toContain('_mergeClass("step step--confirm"')
    // all three branches reference props.class (the component's own param)
    expect((output.match(/props\.class/g) ?? []).length).toBe(3)
    expect((output.match(/props\.style/g) ?? []).length).toBe(3)
    // nested children inside each branch stay plain
    expect(output).toContain('class="step__title"')
    expect(output).toContain('class="step__field"')
    expect(output).toContain('class="step__nav step__nav--next"')
    expect(output).toContain('class="step__summary-key"')
    expect(output).not.toContain('_mergeClass("step__title"')
    expect(countMC(output)).toBe(3)
    expect(countMS(output)).toBe(3)
  })

  it('multiStepForm: the curried set(key) arrow produces no forwarded root', () => {
    const output = transform(MULTI_STEP_FORM)
    // set(key) => (e) => {...} returns an inner block-body arrow (no JSX)
    expect(countMC(output)).toBe(3)
    expect(output).toContain('setData(key, e.currentTarget.value)')
    // next/back are no-param arrows whose bodies are call expressions
    // (babel reformats single-param arrows, so assert on the body text)
    expect(output).toContain('Math.min(s + 1, 3)')
    expect(output).toContain('Math.max(s - 1, 1)')
  })

  it('filterPanel: forwards root <div>, outer <For> <div>, and inner <For> <button> (3 merges)', () => {
    const output = transform(FILTER_PANEL)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // root div forwarded against props
    expect(output).toContain('_mergeClass("filter-panel"')
    // outer For callback <div> forwarded against `group`
    expect(output).toContain('_mergeClass("filter-panel__group"')
    expect(output).toContain('group.class')
    expect(output).toContain('group.style')
    // inner For callback <button> forwarded against `option`
    expect(output).toContain('filter-panel__option')
    expect(output).toContain('option.class')
    expect(output).toContain('option.style')
    // the {expanded() && <div>} body is JSX children, not a return -> stays plain
    expect(output).toContain('class="filter-panel__body"')
    expect(output).not.toContain('_mergeClass("filter-panel__body"')
    // other nested children stay plain
    expect(output).toContain('class="filter-panel__header"')
    expect(output).toContain('class="filter-panel__group-title"')
    expect(countMC(output)).toBe(3)
    expect(countMS(output)).toBe(3)
  })

  it('filterPanel: toggle(group, value) block-body arrow yields no forwarded root', () => {
    const output = transform(FILTER_PANEL)
    // toggle returns an object literal (not JSX) -> only 3 roots
    expect(countMC(output)).toBe(3)
    // the clear button is a plain child
    expect(output).toContain('class="filter-panel__clear"')
    expect(output).not.toContain('_mergeClass("filter-panel__clear"')
    // the toggle arrow body survives unwrapped
    expect(output).toContain('prev[group] === value ? null : value')
  })

  it('ratingWidget: forwards root <div> and <For> callback <button> (2 merges)', () => {
    const output = transform(RATING_WIDGET)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // root div forwarded against props
    expect(output).toContain('_mergeClass("rating-widget"')
    // <For> callback <button> forwarded against `star`
    expect(output).toContain('rating-widget__star')
    expect(output).toContain('star.class')
    expect(output).toContain('star.style')
    // the stars() Array.from callback (_, i) => i + 1 returns a number, not JSX
    expect(output).toContain('(_, i) => i + 1')
    // nested children stay plain
    expect(output).toContain('class="rating-widget__stars"')
    expect(output).toContain('class="rating-widget__value"')
    expect(output).not.toContain('_mergeClass("rating-widget__stars"')
    expect(countMC(output)).toBe(2)
    expect(countMS(output)).toBe(2)
  })

  it('toggleSwitch: forwards the root <button> with dynamic template-literal class (1 merge)', () => {
    const output = transform(TOGGLE_SWITCH)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // root button class is a template literal -> wrapped in _mergeClass
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('toggle-switch')
    expect(output).toContain('toggle-switch--on')
    expect(output).toContain('toggle-switch--off')
    // nested track/thumb/label spans stay plain
    expect(output).toContain('class="toggle-switch__track"')
    expect(output).toContain('class="toggle-switch__thumb"')
    expect(output).toContain('class="toggle-switch__label"')
    expect(output).not.toContain('_mergeClass("toggle-switch__track"')
    // exactly one forwarded root
    expect(countMC(output)).toBe(1)
    expect(countMS(output)).toBe(1)
  })

  it('formField: forwards root <div> with dynamic class; error/hint ternary is not a root (1 merge)', () => {
    const output = transform(FORM_FIELD)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // root div class is a template literal -> wrapped in _mergeClass
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('form-field')
    expect(output).toContain('form-field--error')
    // nested children stay plain
    expect(output).toContain('class="form-field__label"')
    expect(output).toContain('class="form-field__input"')
    expect(output).toContain('class="form-field__required"')
    // the error/hint ternary is in JSX children -> branches stay plain
    expect(output).toContain('class="form-field__error-text"')
    expect(output).toContain('class="form-field__hint"')
    expect(output).not.toContain('_mergeClass("form-field__error-text"')
    expect(countMC(output)).toBe(1)
    expect(countMS(output)).toBe(1)
  })

  it('datePicker: forwards root <div> and both <For> callback roots (3 merges)', () => {
    const output = transform(DATE_PICKER)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // root div forwarded against props
    expect(output).toContain('_mergeClass("datepicker"')
    // both For callbacks use param `day`; both roots forwarded against `day`
    expect(output).toContain('_mergeClass("datepicker__weekday"')
    expect(output).toContain('datepicker__day')
    expect(output).toContain('day.class')
    expect(output).toContain('day.style')
    // the days() memo Array.from callback (_, i) returns null/number -> not forwarded
    expect(output).toContain('day < 1 || day > daysInMonth ? null : day')
    // nested children stay plain
    expect(output).toContain('class="datepicker__header"')
    expect(output).toContain('class="datepicker__month"')
    expect(output).toContain('class="datepicker__nav"')
    expect(output).toContain('class="datepicker__weekdays"')
    expect(output).not.toContain('_mergeClass("datepicker__header"')
    expect(countMC(output)).toBe(3)
    expect(countMS(output)).toBe(3)
  })

  it('throws when a form component returns <Show> as root (non-DOM)', () => {
    const code = `function FormWizard(props) {
  return (
    <Show when={props.step === 'login'} fallback={<div class="form-fallback">Switch to login</div>}>
      <form class="form-wizard" onSubmit={props.onSubmit}>
        <input type="text" />
      </form>
    </Show>
  )
}`
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/Show/)
    expect(() => transform(code)).toThrow(/FormWizard/)
  })

  it('throws when a field-group component returns a Fragment as root', () => {
    const code = `function FieldGroup(props) {
  return (
    <>
      <label class="field-group__label">{props.label}</label>
      <input class="field-group__input" type="text" value={props.value} onInput={props.onInput} />
      {props.error && <p class="field-group__error">{props.error}</p>}
    </>
  )
}`
    expect(() => transform(code)).toThrow(/Fragment/)
    expect(() => transform(code)).toThrow(/FieldGroup/)
  })

  it('throws when a form component returns a user component <Card> as root', () => {
    const code = `function FormCard(props) {
  return (
    <Card class="form-card" title={props.title}>
      <form onSubmit={props.onSubmit}>
        <input type="text" />
        <button type="submit">Submit</button>
      </form>
    </Card>
  )
}`
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/Card/)
    expect(() => transform(code)).toThrow(/FormCard/)
  })
})
