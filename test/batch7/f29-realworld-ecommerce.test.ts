import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from '../_helpers'

// Real-world e-commerce component forwarding tests. Each test feeds a realistic
// SolidJS storefront component through the transform and asserts:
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

describe('real-world e-commerce components', () => {
  // ────────────────────────── 1. product card ──────────────────────────

  it('productCard: forwards root <article> string class, image and button stay plain', () => {
    const output = transform(`
function ProductCard(props) {
  return (
    <article class="product-card">
      <img class="product-card__image" src={props.image} alt={props.title} />
      <h3 class="product-card__title">{props.title}</h3>
      <p class="product-card__price">{props.price}</p>
      <button class="product-card__btn" type="button" onClick={props.onAddToCart}>Add to Cart</button>
    </article>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("product-card"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="product-card__image"')
    expect(output).toContain('class="product-card__title"')
    expect(output).toContain('class="product-card__price"')
    expect(output).toContain('class="product-card__btn"')
    expect(output).not.toContain('_mergeClass("product-card__image"')
    expect(output).not.toContain('_mergeClass("product-card__btn"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('productCardCompact: forwards root <article> template-literal class with sale flag', () => {
    const output = transform(`
function ProductCardCompact(props) {
  return (
    <article class={\`product-card product-card--compact \${props.onSale ? 'product-card--sale' : ''}\`}>
      <img class="product-card__image" src={props.image} alt={props.title} />
      <div class="product-card__body">
        <h3 class="product-card__title">{props.title}</h3>
        <p class="product-card__price">{props.price}</p>
      </div>
    </article>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('product-card--compact')
    expect(output).toContain('product-card--sale')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="product-card__image"')
    expect(output).toContain('class="product-card__body"')
    expect(output).toContain('class="product-card__title"')
    expect(output).not.toContain('_mergeClass("product-card__image"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // ────────────────────────── 2. product grid ──────────────────────────

  it('productGrid: forwards root <div> and <For> callback <article> (2 merges)', () => {
    const output = transform(`
function ProductGrid(props) {
  return (
    <div class="product-grid">
      <For each={props.products ?? []}>{(product) => (
        <article class="product-grid__item">
          <img class="product-grid__image" src={product.image} alt={product.title} />
          <h3 class="product-grid__title">{product.title}</h3>
          <p class="product-grid__price">{product.price}</p>
        </article>
      )}</For>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("product-grid"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('_mergeClass("product-grid__item"')
    expect(output).toContain('product.class')
    expect(output).toContain('product.style')
    expect(output).toContain('class="product-grid__image"')
    expect(output).toContain('class="product-grid__title"')
    expect(output).toContain('class="product-grid__price"')
    expect(output).not.toContain('_mergeClass("product-grid__image"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  it('productGridResponsive: forwards root <div> with style object, For callback article forwarded', () => {
    const output = transform(`
function ProductGridResponsive(props) {
  return (
    <div class="grid-responsive" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px' }}>
      <For each={props.products ?? []}>{(product) => (
        <article class="grid-responsive__item">
          <img class="grid-responsive__img" src={product.image} alt={product.title} />
          <span class="grid-responsive__price">{product.price}</span>
        </article>
      )}</For>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("grid-responsive"')
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('gridTemplateColumns')
    expect(output).toContain('props.style')
    expect(output).toContain('_mergeClass("grid-responsive__item"')
    expect(output).toContain('product.class')
    expect(output).toContain('product.style')
    expect(output).toContain('class="grid-responsive__img"')
    expect(output).toContain('class="grid-responsive__price"')
    expect(output).not.toContain('_mergeClass("grid-responsive__img"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // ─────────────────────── 3. shopping cart item ───────────────────────

  it('cartItem: forwards root <div> template-literal class, controls stay plain', () => {
    const output = transform(`
function CartItem(props) {
  return (
    <div class={\`cart-item \${props.removed ? 'cart-item--removed' : ''}\`}>
      <img class="cart-item__image" src={props.image} alt={props.title} />
      <div class="cart-item__details">
        <h4 class="cart-item__title">{props.title}</h4>
        <span class="cart-item__price">{props.price}</span>
      </div>
      <button class="cart-item__remove" type="button" onClick={props.onRemove}>Remove</button>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('cart-item')
    expect(output).toContain('cart-item--removed')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="cart-item__image"')
    expect(output).toContain('class="cart-item__details"')
    expect(output).toContain('class="cart-item__title"')
    expect(output).toContain('class="cart-item__price"')
    expect(output).toContain('class="cart-item__remove"')
    expect(output).not.toContain('_mergeClass("cart-item__image"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('cartItemEditable: forwards root <div> with style object, quantity input stays plain', () => {
    const output = transform(`
function CartItemEditable(props) {
  return (
    <div class="cart-item-edit" style={{ borderBottom: '1px solid #eee' }}>
      <img class="cart-item-edit__thumb" src={props.image} alt={props.title} />
      <div class="cart-item-edit__info">
        <span class="cart-item-edit__name">{props.title}</span>
        <input class="cart-item-edit__qty" type="number" min="1" value={props.quantity} onInput={props.onQtyChange} />
      </div>
      <span class="cart-item-edit__subtotal">{props.subtotal}</span>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("cart-item-edit"')
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('borderBottom')
    expect(output).toContain('props.style')
    expect(output).toContain('class="cart-item-edit__thumb"')
    expect(output).toContain('class="cart-item-edit__info"')
    expect(output).toContain('class="cart-item-edit__name"')
    expect(output).toContain('class="cart-item-edit__qty"')
    expect(output).toContain('class="cart-item-edit__subtotal"')
    expect(output).not.toContain('_mergeClass("cart-item-edit__qty"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // ────────────────────────── 4. price tag ─────────────────────────────

  it('priceTag: forwards root <span> string class, currency symbol stays plain', () => {
    const output = transform(`
function PriceTag(props) {
  return (
    <span class="price-tag">
      <span class="price-tag__currency">{props.currency ?? '$'}</span>
      <span class="price-tag__amount">{props.amount.toFixed(2)}</span>
    </span>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("price-tag"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="price-tag__currency"')
    expect(output).toContain('class="price-tag__amount"')
    expect(output).not.toContain('_mergeClass("price-tag__currency"')
    expect(output).not.toContain('_mergeClass("price-tag__amount"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('priceTagStrike: forwards root <span> template-literal class with on-sale modifier', () => {
    const output = transform(`
function PriceTagStrike(props) {
  return (
    <span class={\`price-tag \${props.onSale ? 'price-tag--strike' : ''}\`}>
      <span class="price-tag__original">{props.original?.toFixed(2)}</span>
      <span class="price-tag__sale">{props.sale?.toFixed(2)}</span>
    </span>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('price-tag--strike')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="price-tag__original"')
    expect(output).toContain('class="price-tag__sale"')
    expect(output).not.toContain('_mergeClass("price-tag__original"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // ──────────────────────── 5. discount badge ──────────────────────────

  it('discountBadge: forwards root <span> string class, percentage text survives', () => {
    const output = transform(`
function DiscountBadge(props) {
  return (
    <span class="discount-badge">
      -{props.percent}%
    </span>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("discount-badge"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('props.percent')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('discountBadgeFlashing: forwards root <span> with style object and template-literal class', () => {
    const output = transform(`
function DiscountBadgeFlashing(props) {
  return (
    <span class={\`badge-flash \${props.urgent ? 'badge-flash--urgent' : ''}\`} style={{ animation: 'pulse 1s infinite' }}>
      {props.label ?? 'Sale'}
    </span>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('badge-flash--urgent')
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('animation')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // ─────────────────────── 6. rating stars ─────────────────────────────

  it('ratingStars: forwards root <div> and map callback <span> (2 merges)', () => {
    const output = transform(`
function RatingStars(props) {
  const stars = [1, 2, 3, 4, 5]
  return (
    <div class="rating-stars">
      {stars.map((s) => (
        <span class={\`rating-stars__star \${s <= props.value ? 'rating-stars__star--filled' : ''}\`}>{'★'}</span>
      ))}
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("rating-stars"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('rating-stars__star')
    expect(output).toContain('rating-stars__star--filled')
    expect(output).toContain('s.class')
    expect(output).toContain('s.style')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  it('ratingStarsCompact: forwards root <div> with style object, For callback star forwarded', () => {
    const output = transform(`
function RatingStarsCompact(props) {
  return (
    <div class="rating-compact" style={{ display: 'inline-flex', gap: '2px' }}>
      <For each={[1, 2, 3, 4, 5]}>{(star) => (
        <span class={\`rating-compact__dot \${star <= props.value ? 'rating-compact__dot--on' : ''}\`} />
      )}</For>
      <span class="rating-compact__count">{props.value}/5</span>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("rating-compact"')
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('display')
    expect(output).toContain('props.style')
    expect(output).toContain('rating-compact__dot')
    expect(output).toContain('rating-compact__dot--on')
    expect(output).toContain('star.class')
    expect(output).toContain('star.style')
    expect(output).toContain('class="rating-compact__count"')
    expect(output).not.toContain('_mergeClass("rating-compact__count"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // ────────────────────── 7. quantity selector ─────────────────────────

  it('quantitySelector: forwards root <div> template-literal class, inc/dec buttons stay plain', () => {
    const output = transform(`
function QuantitySelector(props) {
  const [qty, setQty] = createSignal(props.value ?? 1)
  return (
    <div class={\`qty-selector \${props.disabled ? 'qty-selector--disabled' : ''}\`}>
      <button class="qty-selector__btn" type="button" onClick={() => setQty((v) => Math.max(1, v - 1))} disabled={props.disabled}>-</button>
      <input class="qty-selector__input" type="number" min="1" value={qty()} onInput={(e) => setQty(Number(e.currentTarget.value))} disabled={props.disabled} />
      <button class="qty-selector__btn" type="button" onClick={() => setQty((v) => v + 1)} disabled={props.disabled}>+</button>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('qty-selector--disabled')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="qty-selector__btn"')
    expect(output).toContain('class="qty-selector__input"')
    expect(output).toContain('disabled={props.disabled}')
    expect(output).not.toContain('_mergeClass("qty-selector__btn"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('quantitySelectorBordered: forwards root <div> with style object, max guard arrow not a root', () => {
    const output = transform(`
function QuantitySelectorBordered(props) {
  const [qty, setQty] = createSignal(props.value ?? 1)
  const inc = () => { if (qty() < (props.max ?? 99)) setQty(qty() + 1) }
  return (
    <div class="qty-bordered" style={{ border: '1px solid #ccc', borderRadius: '4px' }}>
      <button class="qty-bordered__btn" type="button" onClick={() => setQty((v) => Math.max(1, v - 1))}>-</button>
      <span class="qty-bordered__value">{qty()}</span>
      <button class="qty-bordered__btn" type="button" onClick={inc}>+</button>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("qty-bordered"')
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('borderRadius')
    expect(output).toContain('props.style')
    expect(output).toContain('class="qty-bordered__btn"')
    expect(output).toContain('class="qty-bordered__value"')
    expect(output).not.toContain('_mergeClass("qty-bordered__btn"')
    // inc block-body arrow returns no JSX -> not forwarded
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // ───────────────────── 8. add to cart button ─────────────────────────

  it('addToCartButton: forwards root <button> string class, loading text survives', () => {
    const output = transform(`
function AddToCartButton(props) {
  return (
    <button class="add-to-cart" type="button" onClick={props.onClick} disabled={props.loading}>
      {props.loading ? 'Adding...' : 'Add to Cart'}
    </button>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("add-to-cart"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('Add to Cart')
    expect(output).toContain('Adding...')
    expect(output).toContain('disabled={props.loading}')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('addToCartButtonIcon: forwards root <button> template-literal class with sold-out flag', () => {
    const output = transform(`
function AddToCartButtonIcon(props) {
  return (
    <button class={\`cart-btn \${props.soldOut ? 'cart-btn--soldout' : 'cart-btn--available'}\`} type="button" onClick={props.onClick} disabled={props.soldOut}>
      <svg class="cart-btn__icon" viewBox="0 0 24 24" />
      <span class="cart-btn__label">{props.soldOut ? 'Sold Out' : 'Add to Cart'}</span>
    </button>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('cart-btn--soldout')
    expect(output).toContain('cart-btn--available')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="cart-btn__icon"')
    expect(output).toContain('class="cart-btn__label"')
    expect(output).toContain('Sold Out')
    expect(output).not.toContain('_mergeClass("cart-btn__icon"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // ──────────────────────── 9. checkout form ───────────────────────────

  it('checkoutForm: forwards root <form> string class, inputs and labels stay plain', () => {
    const output = transform(`
function CheckoutForm(props) {
  return (
    <form class="checkout-form" onSubmit={props.onSubmit}>
      <div class="checkout-form__field">
        <label class="checkout-form__label" for="name">Full Name</label>
        <input class="checkout-form__input" id="name" type="text" value={props.name ?? ''} onInput={props.onNameChange} />
      </div>
      <div class="checkout-form__field">
        <label class="checkout-form__label" for="addr">Address</label>
        <input class="checkout-form__input" id="addr" type="text" value={props.address ?? ''} onInput={props.onAddressChange} />
      </div>
      <button class="checkout-form__submit" type="submit">Place Order</button>
    </form>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("checkout-form"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="checkout-form__field"')
    expect(output).toContain('class="checkout-form__label"')
    expect(output).toContain('class="checkout-form__input"')
    expect(output).toContain('class="checkout-form__submit"')
    expect(output).toContain('Place Order')
    expect(output).not.toContain('_mergeClass("checkout-form__input"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('checkoutFormStyled: forwards root <form> with style object, submit arrow not a root', () => {
    const output = transform(`
function CheckoutFormStyled(props) {
  const submit = (e) => {
    e.preventDefault()
    props.onSubmit?.({ email: props.email, card: props.card })
  }
  return (
    <form class="checkout-styled" style={{ maxWidth: '480px', margin: '0 auto' }} onSubmit={submit}>
      <input class="checkout-styled__email" type="email" value={props.email ?? ''} onInput={props.onEmailChange} placeholder="Email" />
      <input class="checkout-styled__card" type="text" value={props.card ?? ''} onInput={props.onCardChange} placeholder="Card Number" />
      <button class="checkout-styled__btn" type="submit">Pay Now</button>
    </form>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("checkout-styled"')
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('maxWidth')
    expect(output).toContain('props.style')
    expect(output).toContain('class="checkout-styled__email"')
    expect(output).toContain('class="checkout-styled__card"')
    expect(output).toContain('class="checkout-styled__btn"')
    expect(output).not.toContain('_mergeClass("checkout-styled__email"')
    // submit(e) block-body arrow returns no JSX -> not forwarded
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // ─────────────────────── 10. order summary ───────────────────────────

  it('orderSummary: forwards root <div> string class, line items stay plain', () => {
    const output = transform(`
function OrderSummary(props) {
  return (
    <div class="order-summary">
      <h3 class="order-summary__title">Order Summary</h3>
      <div class="order-summary__row">
        <span class="order-summary__label">Subtotal</span>
        <span class="order-summary__value">{props.subtotal}</span>
      </div>
      <div class="order-summary__row">
        <span class="order-summary__label">Shipping</span>
        <span class="order-summary__value">{props.shipping}</span>
      </div>
      <div class="order-summary__row order-summary__row--total">
        <span class="order-summary__label">Total</span>
        <span class="order-summary__value">{props.total}</span>
      </div>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("order-summary"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="order-summary__title"')
    expect(output).toContain('class="order-summary__row"')
    expect(output).toContain('class="order-summary__label"')
    expect(output).toContain('class="order-summary__value"')
    expect(output).not.toContain('_mergeClass("order-summary__title"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('orderSummaryItems: forwards root <div> and For callback line-item <div> (2 merges)', () => {
    const output = transform(`
function OrderSummaryItems(props) {
  return (
    <div class="order-items">
      <h3 class="order-items__heading">Your Items</h3>
      <For each={props.items ?? []}>{(item) => (
        <div class="order-items__row">
          <span class="order-items__name">{item.name}</span>
          <span class="order-items__qty">x{item.quantity}</span>
          <span class="order-items__price">{item.price}</span>
        </div>
      )}</For>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("order-items"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('_mergeClass("order-items__row"')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    expect(output).toContain('class="order-items__heading"')
    expect(output).toContain('class="order-items__name"')
    expect(output).toContain('class="order-items__qty"')
    expect(output).toContain('class="order-items__price"')
    expect(output).not.toContain('_mergeClass("order-items__heading"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // ──────────────────── 11. shipping calculator ────────────────────────

  it('shippingCalculator: forwards root <div> template-literal class, options stay plain', () => {
    const output = transform(`
function ShippingCalculator(props) {
  return (
    <div class={\`shipping-calc \${props.express ? 'shipping-calc--express' : ''}\`}>
      <h3 class="shipping-calc__title">Shipping Options</h3>
      <label class="shipping-calc__option">
        <input class="shipping-calc__radio" type="radio" name="shipping" value="standard" checked={props.method === 'standard'} onChange={props.onMethodChange} />
        <span class="shipping-calc__label">Standard (3-5 days)</span>
      </label>
      <label class="shipping-calc__option">
        <input class="shipping-calc__radio" type="radio" name="shipping" value="express" checked={props.method === 'express'} onChange={props.onMethodChange} />
        <span class="shipping-calc__label">Express (1-2 days)</span>
      </label>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('shipping-calc--express')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="shipping-calc__title"')
    expect(output).toContain('class="shipping-calc__option"')
    expect(output).toContain('class="shipping-calc__radio"')
    expect(output).toContain('class="shipping-calc__label"')
    expect(output).not.toContain('_mergeClass("shipping-calc__option"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('shippingCalculatorEstimate: forwards root <div> with style object, estimate memo not a root', () => {
    const output = transform(`
function ShippingCalculatorEstimate(props) {
  const estimate = createMemo(() => props.weight * (props.rate ?? 0.5) + (props.express ? 10 : 0))
  return (
    <div class="shipping-est" style={{ background: '#f9f9f9', padding: '12px' }}>
      <input class="shipping-est__weight" type="number" value={props.weight ?? 0} onInput={props.onWeightChange} placeholder="Weight (lbs)" />
      <span class="shipping-est__cost">Estimated: {estimate().toFixed(2)}</span>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("shipping-est"')
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('background')
    expect(output).toContain('padding')
    expect(output).toContain('props.style')
    expect(output).toContain('class="shipping-est__weight"')
    expect(output).toContain('class="shipping-est__cost"')
    expect(output).not.toContain('_mergeClass("shipping-est__weight"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // ─────────────────────── 12. coupon input ────────────────────────────

  it('couponInput: forwards root <div> string class, input and button stay plain', () => {
    const output = transform(`
function CouponInput(props) {
  return (
    <div class="coupon-input">
      <input class="coupon-input__field" type="text" value={props.code ?? ''} onInput={props.onCodeChange} placeholder="Enter coupon code" />
      <button class="coupon-input__btn" type="button" onClick={props.onApply} disabled={!props.code}>Apply</button>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("coupon-input"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="coupon-input__field"')
    expect(output).toContain('class="coupon-input__btn"')
    expect(output).toContain('Enter coupon code')
    expect(output).not.toContain('_mergeClass("coupon-input__field"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('couponInputApplied: forwards root <div> template-literal class with applied flag', () => {
    const output = transform(`
function CouponInputApplied(props) {
  return (
    <div class={\`coupon-applied \${props.applied ? 'coupon-applied--success' : ''}\`}>
      <input class="coupon-applied__field" type="text" value={props.code ?? ''} onInput={props.onCodeChange} placeholder="Coupon code" />
      {props.applied
        ? <span class="coupon-applied__status">Applied!</span>
        : <button class="coupon-applied__btn" type="button" onClick={props.onApply}>Apply</button>}
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('coupon-applied--success')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="coupon-applied__field"')
    expect(output).toContain('class="coupon-applied__status"')
    expect(output).toContain('class="coupon-applied__btn"')
    expect(output).toContain('Applied!')
    // ternary branches live inside JSX children -> not roots, stay plain
    expect(output).not.toContain('_mergeClass("coupon-applied__field"')
    expect(output).not.toContain('_mergeClass("coupon-applied__status"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // ────────────────────── 13. wishlist button ──────────────────────────

  it('wishlistButton: forwards root <button> template-literal class, heart icon survives', () => {
    const output = transform(`
function WishlistButton(props) {
  return (
    <button class={\`wishlist-btn \${props.active ? 'wishlist-btn--active' : ''}\`} type="button" onClick={props.onToggle} aria-pressed={props.active}>
      <svg class="wishlist-btn__icon" viewBox="0 0 24 24">{props.active ? '♥' : '♡'}</svg>
    </button>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('wishlist-btn--active')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="wishlist-btn__icon"')
    expect(output).toContain('aria-pressed={props.active}')
    expect(output).not.toContain('_mergeClass("wishlist-btn__icon"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('wishlistButtonLabeled: forwards root <button> with style object, count stays plain', () => {
    const output = transform(`
function WishlistButtonLabeled(props) {
  return (
    <button class="wishlist-lbl" style={{ display: 'flex', alignItems: 'center', gap: '6px' }} type="button" onClick={props.onClick}>
      <span class="wishlist-lbl__heart">{props.active ? '♥' : '♡'}</span>
      <span class="wishlist-lbl__text">{props.active ? 'Wishlisted' : 'Add to Wishlist'}</span>
      <span class="wishlist-lbl__count">{props.count ?? 0}</span>
    </button>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("wishlist-lbl"')
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('alignItems')
    expect(output).toContain('props.style')
    expect(output).toContain('class="wishlist-lbl__heart"')
    expect(output).toContain('class="wishlist-lbl__text"')
    expect(output).toContain('class="wishlist-lbl__count"')
    expect(output).toContain('Add to Wishlist')
    expect(output).not.toContain('_mergeClass("wishlist-lbl__heart"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // ────────────────────── 14. product gallery ──────────────────────────

  it('productGallery: forwards root <div> and For callback thumbnail <button> (2 merges)', () => {
    const output = transform(`
function ProductGallery(props) {
  return (
    <div class="product-gallery">
      <img class="product-gallery__main" src={props.images?.[props.active ?? 0]} alt={props.title} />
      <div class="product-gallery__thumbs">
        <For each={props.images ?? []}>{(image, index) => (
          <button class={\`product-gallery__thumb \${index() === (props.active ?? 0) ? 'product-gallery__thumb--active' : ''}\`} type="button" onClick={() => props.onSelect?.(index())}>
            <img class="product-gallery__thumb-img" src={image} alt="" />
          </button>
        )}</For>
      </div>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("product-gallery"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('product-gallery__thumb')
    expect(output).toContain('product-gallery__thumb--active')
    expect(output).toContain('image.class')
    expect(output).toContain('image.style')
    expect(output).toContain('class="product-gallery__main"')
    expect(output).toContain('class="product-gallery__thumbs"')
    expect(output).toContain('class="product-gallery__thumb-img"')
    expect(output).not.toContain('_mergeClass("product-gallery__main"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  it('productGalleryCompact: forwards root <div> with style object, map callback img forwarded', () => {
    const output = transform(`
function ProductGalleryCompact(props) {
  return (
    <div class="gallery-compact" style={{ display: 'flex', overflowX: 'auto' }}>
      {props.images.map((image) => (
        <img class="gallery-compact__img" src={image} alt={props.title} onClick={() => props.onZoom?.(image)} />
      ))}
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("gallery-compact"')
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('overflowX')
    expect(output).toContain('props.style')
    expect(output).toContain('_mergeClass("gallery-compact__img"')
    expect(output).toContain('image.class')
    expect(output).toContain('image.style')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // ───────────────── 15. product variant selector ──────────────────────

  it('variantSelector: forwards root <div> and map callback <button> (2 merges)', () => {
    const output = transform(`
function VariantSelector(props) {
  return (
    <div class="variant-selector">
      <span class="variant-selector__label">{props.label ?? 'Select'}</span>
      <div class="variant-selector__options">
        {props.options.map((option) => (
          <button class={\`variant-selector__option \${option.value === props.selected ? 'variant-selector__option--selected' : ''}\`} type="button" onClick={() => props.onSelect?.(option.value)} disabled={option.disabled}>
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("variant-selector"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('variant-selector__option')
    expect(output).toContain('variant-selector__option--selected')
    expect(output).toContain('option.class')
    expect(output).toContain('option.style')
    expect(output).toContain('class="variant-selector__label"')
    expect(output).toContain('class="variant-selector__options"')
    expect(output).not.toContain('_mergeClass("variant-selector__label"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  it('variantSelectorColor: forwards root <div> with style object, For callback swatch forwarded', () => {
    const output = transform(`
function VariantSelectorColor(props) {
  return (
    <div class="variant-color" style={{ display: 'flex', gap: '8px' }}>
      <For each={props.colors ?? []}>{(color) => (
        <button class={\`variant-color__swatch \${color.value === props.selected ? 'variant-color__swatch--active' : ''}\`} type="button" style={{ background: color.hex }} onClick={() => props.onSelect?.(color.value)} aria-label={color.name} />
      )}</For>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("variant-color"')
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('gap')
    expect(output).toContain('props.style')
    expect(output).toContain('variant-color__swatch')
    expect(output).toContain('variant-color__swatch--active')
    expect(output).toContain('color.class')
    expect(output).toContain('color.style')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // ─────────────────────── 16. product reviews ─────────────────────────

  it('productReviews: forwards root <div> and For callback review <article> (2 merges)', () => {
    const output = transform(`
function ProductReviews(props) {
  return (
    <div class="product-reviews">
      <h3 class="product-reviews__heading">Customer Reviews</h3>
      <For each={props.reviews ?? []}>{(review) => (
        <article class="product-reviews__item">
          <div class="product-reviews__header">
            <span class="product-reviews__author">{review.author}</span>
            <span class="product-reviews__rating">{review.rating}/5</span>
          </div>
          <p class="product-reviews__text">{review.text}</p>
        </article>
      )}</For>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("product-reviews"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('_mergeClass("product-reviews__item"')
    expect(output).toContain('review.class')
    expect(output).toContain('review.style')
    expect(output).toContain('class="product-reviews__heading"')
    expect(output).toContain('class="product-reviews__header"')
    expect(output).toContain('class="product-reviews__author"')
    expect(output).toContain('class="product-reviews__rating"')
    expect(output).toContain('class="product-reviews__text"')
    expect(output).not.toContain('_mergeClass("product-reviews__heading"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  it('productReviewsSummary: forwards root <div> template-literal class with average rating', () => {
    const output = transform(`
function ProductReviewsSummary(props) {
  const avg = createMemo(() => {
    const reviews = props.reviews ?? []
    return reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0
  })
  return (
    <div class={\`reviews-summary \${avg() >= 4 ? 'reviews-summary--high' : ''}\`}>
      <span class="reviews-summary__score">{avg().toFixed(1)}</span>
      <span class="reviews-summary__count">{(props.reviews ?? []).length} reviews</span>
    </div>
  )
}`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('reviews-summary--high')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('class="reviews-summary__score"')
    expect(output).toContain('class="reviews-summary__count"')
    expect(output).toContain('reviews')
    expect(output).not.toContain('_mergeClass("reviews-summary__score"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})
