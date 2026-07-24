import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

function countMergeStyleCalls(output: string): number {
  return (output.match(/_mergeStyle\s*\(/g) ?? []).length
}

// Mega real-world stress tests: large (35-60 line) e-commerce components.
// Each component is a realistic SolidJS widget exercising signals, stores,
// <For> iteration, ternary state branches, dynamic template-literal classes,
// and computed style objects. The plugin transforms the root DOM element and
// every <For> callback root (using the callback's own param name). Nested
// child elements keep their class/style as plain string literals.
//
// Each test pins the exact merge-call count (= number of forwarded roots,
// one mergeClass + one mergeStyle per root) and confirms that non-root
// child elements keep their class/style as plain string literals.

const PRODUCT_CARD = `function ProductCard(props) {
  const inStock = () => props.stock > 0
  const discount = () => props.originalPrice ? Math.round((1 - props.price / props.originalPrice) * 100) : 0
  return (
    <article class={\`product-card \${inStock() ? 'product-card--available' : 'product-card--soldout'}\`} style={{ display: 'flex', flexDirection: 'column' }}>
      <div class="product-card__media">
        <img class="product-card__image" src={props.image} alt={props.name} loading="lazy" />
        {discount() > 0 && <span class="product-card__badge">{discount()}% OFF</span>}
      </div>
      <div class="product-card__body">
        <h3 class="product-card__title">{props.name}</h3>
        <p class="product-card__description">{props.description}</p>
        <div class="product-card__rating">
          {Array.from({ length: 5 }, (_, i) => <span class={i < (props.rating ?? 0) ? 'star star--filled' : 'star star--empty'}>&#9733;</span>)}
        </div>
      </div>
      <div class="product-card__footer">
        <span class="product-card__price">{props.price}</span>
        {props.originalPrice && <span class="product-card__original-price">{props.originalPrice}</span>}
        <button class="product-card__add" disabled={!inStock()} onClick={() => props.onAdd?.(props.id)}>
          {inStock() ? 'Add to Cart' : 'Sold Out'}
        </button>
      </div>
    </article>
  )
}`

const CART_ITEM = `function CartItem(props) {
  const [qty, setQty] = createSignal(props.quantity ?? 1)
  const lineTotal = () => qty() * props.price
  const isSelected = () => props.selected ?? false
  return (
    <div class={\`cart-item \${isSelected() ? 'cart-item--selected' : ''}\`} style={{ padding: '12px', borderBottom: '1px solid #eee' }}>
      <img class="cart-item__image" src={props.image} alt={props.name} />
      <div class="cart-item__details">
        <h4 class="cart-item__name">{props.name}</h4>
        <span class="cart-item__price">{props.price}</span>
      </div>
      <div class="cart-item__qty">
        <button class="cart-item__qty-btn" onClick={() => setQty(q => Math.max(1, q - 1))}>&#8722;</button>
        <span class="cart-item__qty-value">{qty()}</span>
        <button class="cart-item__qty-btn" onClick={() => setQty(q => q + 1)}>+</button>
      </div>
      <div class="cart-item__actions">
        <span class="cart-item__total">{lineTotal()}</span>
        <button class="cart-item__remove" onClick={() => props.onRemove?.(props.id)}>&#10005;</button>
      </div>
    </div>
  )
}`

const PRICE_TAG = `function PriceTag(props) {
  const hasDiscount = () => props.originalPrice && props.originalPrice > props.price
  const discountPercent = () => hasDiscount() ? Math.round((1 - props.price / props.originalPrice) * 100) : 0
  const color = () => hasDiscount() ? 'red' : 'inherit'
  return (
    <span class={\`price-tag \${hasDiscount() ? 'price-tag--sale' : 'price-tag--normal'}\`} style={{ color: color(), fontWeight: hasDiscount() ? 700 : 400 }}>
      <span class="price-tag__current">{props.currency ?? '$'}{props.price}</span>
      {hasDiscount() && (
        <span class="price-tag__original" style={{ textDecoration: 'line-through' }}>
          {props.currency ?? '$'}{props.originalPrice}
        </span>
      )}
      {hasDiscount() && <span class="price-tag__badge">-{discountPercent()}%</span>}
    </span>
  )
}`

const REVIEW_LIST = `function ReviewList(props) {
  const reviews = () => props.reviews ?? []
  const avgRating = createMemo(() => {
    const list = reviews()
    if (list.length === 0) return 0
    return list.reduce((sum, r) => sum + r.rating, 0) / list.length
  })
  const formatDate = (d) => new Date(d).toLocaleDateString()
  return (
    <div class="review-list" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div class="review-list__summary">
        <span class="review-list__avg">{avgRating().toFixed(1)}</span>
        <div class="review-list__stars">
          {Array.from({ length: 5 }, (_, i) => (
            <span class={i < Math.round(avgRating()) ? 'star star--filled' : 'star star--empty'}>&#9733;</span>
          ))}
        </div>
        <span class="review-list__count">{reviews().length} reviews</span>
      </div>
      <For each={reviews()}>
        {(review) => (
          <div class="review-list__item" data-review-id={review.id}>
            <div class="review-list__header">
              <span class="review-list__author">{review.author}</span>
              <span class="review-list__date">{formatDate(review.date)}</span>
            </div>
            <div class="review-list__stars">
              {Array.from({ length: 5 }, (_, i) => (
                <span class={i < review.rating ? 'star star--filled' : 'star star--empty'}>&#9733;</span>
              ))}
            </div>
            <p class="review-list__text">{review.text}</p>
          </div>
        )}
      </For>
    </div>
  )
}`

const PRODUCT_GALLERY = `function ProductGallery(props) {
  const [selected, setSelected] = createSignal(0)
  const images = () => props.images ?? []
  const currentImage = () => images()[selected()] ?? images()[0] ?? ''
  return (
    <div class="product-gallery" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div class="product-gallery__main" style={{ position: 'relative' }}>
        <img class="product-gallery__main-image" src={currentImage()} alt={props.name ?? 'Product'} />
        {images().length > 1 && (
          <>
            <button class="product-gallery__nav product-gallery__nav--prev" onClick={() => setSelected(i => (i - 1 + images().length) % images().length)}>&#8249;</button>
            <button class="product-gallery__nav product-gallery__nav--next" onClick={() => setSelected(i => (i + 1) % images().length)}>&#8250;</button>
          </>
        )}
      </div>
      <For each={images()}>
        {(image, index) => (
          <button class={\`product-gallery__thumb \${index() === selected() ? 'product-gallery__thumb--active' : ''}\`} onClick={() => setSelected(index())}>
            <img class="product-gallery__thumb-image" src={image} alt={\`Thumbnail \${index() + 1}\`} />
          </button>
        )}
      </For>
    </div>
  )
}`

const CHECKOUT_SUMMARY = `function CheckoutSummary(props) {
  const items = () => props.items ?? []
  const subtotal = createMemo(() => items().reduce((sum, item) => sum + item.price * item.quantity, 0))
  const shipping = () => props.shipping ?? (subtotal() > 100 ? 0 : 10)
  const tax = () => Math.round(subtotal() * (props.taxRate ?? 0.08) * 100) / 100
  const total = () => subtotal() + shipping() + tax()
  return (
    <div class="checkout-summary" style={{ background: '#f9fafb', padding: '24px', borderRadius: '8px' }}>
      <h2 class="checkout-summary__title">Order Summary</h2>
      <For each={items()}>
        {(item) => (
          <div class="checkout-summary__item" data-item-id={item.id}>
            <span class="checkout-summary__item-name">{item.name}</span>
            <span class="checkout-summary__item-qty">x{item.quantity}</span>
            <span class="checkout-summary__item-price">{(item.price * item.quantity).toFixed(2)}</span>
          </div>
        )}
      </For>
      <div class="checkout-summary__divider" />
      <div class="checkout-summary__row">
        <span class="checkout-summary__label">Subtotal</span>
        <span class="checkout-summary__value">{subtotal().toFixed(2)}</span>
      </div>
      <div class="checkout-summary__row">
        <span class="checkout-summary__label">Shipping</span>
        <span class="checkout-summary__value">{shipping() === 0 ? 'Free' : shipping().toFixed(2)}</span>
      </div>
      <div class="checkout-summary__row">
        <span class="checkout-summary__label">Tax</span>
        <span class="checkout-summary__value">{tax().toFixed(2)}</span>
      </div>
      <div class="checkout-summary__total-row" style={{ borderTop: '2px solid #e5e7eb', marginTop: '12px', paddingTop: '12px' }}>
        <span class="checkout-summary__total-label">Total</span>
        <span class="checkout-summary__total-value" style={{ fontSize: '20px', fontWeight: 700 }}>{total().toFixed(2)}</span>
      </div>
    </div>
  )
}`

const CATEGORY_FILTER = `function CategoryFilter(props) {
  const [active, setActive] = createSignal(props.initialCategory ?? 'all')
  const categories = () => props.categories ?? []
  const filtered = createMemo(() => {
    const cat = active()
    if (cat === 'all') return props.products ?? []
    return (props.products ?? []).filter(p => p.category === cat)
  })
  return (
    <div class="category-filter" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div class="category-filter__tabs">
        <button
          class={\`category-filter__tab \${active() === 'all' ? 'category-filter__tab--active' : ''}\`}
          onClick={() => setActive('all')}
        >
          All
        </button>
        <For each={categories()}>
          {(category) => (
            <button
              class={\`category-filter__tab \${active() === category ? 'category-filter__tab--active' : ''}\`}
              onClick={() => setActive(category)}
            >
              {category}
            </button>
          )}
        </For>
      </div>
      <div class="category-filter__grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
        <For each={filtered()}>
          {(product) => (
            <div class="category-filter__product" data-product-id={product.id}>
              <img class="category-filter__product-image" src={product.image} alt={product.name} />
              <span class="category-filter__product-name">{product.name}</span>
              <span class="category-filter__product-price">{product.price}</span>
            </div>
          )}
        </For>
      </div>
    </div>
  )
}`

describe('mega real-world component — e-commerce', () => {
  // Root: <article> with a dynamic template-literal class. The Array.from
  // callback (_, i) => <span> has first param _ (Identifier) → its <span>
  // root is also forwarded against _.class. Total = 2 (root + Array.from callback).
  it('product card forwards the root article and the Array.from callback span (2 merges)', () => {
    const output = transform(PRODUCT_CARD)
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('product-card')
    expect(output).toContain('product-card--available')
    // the Array.from callback root is forwarded against _
    expect(output).toContain('_.class')
    expect(output).toContain('_.style')
    // nested media/body/footer classes stay plain
    expect(output).toContain('class="product-card__media"')
    expect(output).toContain('class="product-card__body"')
    expect(output).toContain('class="product-card__footer"')
    expect(output).toContain('class="product-card__price"')
    expect(output).not.toContain('_mergeClass("product-card__media"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // Root: <div> with dynamic template-literal class. No <For> loops —
  // qty handlers are block-body arrows (not forwarded). Total = 1.
  it('cart item forwards the root div with dynamic selected class (1 merge)', () => {
    const output = transform(CART_ITEM)
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('cart-item')
    expect(output).toContain('cart-item--selected')
    // nested element classes stay plain
    expect(output).toContain('class="cart-item__image"')
    expect(output).toContain('class="cart-item__name"')
    expect(output).toContain('class="cart-item__qty-btn"')
    expect(output).not.toContain('_mergeClass("cart-item__image"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // Root: <span> with dynamic template-literal class + computed style object.
  // Nested spans are children (not roots). Total = 1.
  it('price tag forwards the root span with dynamic class and computed style (1 merge)', () => {
    const output = transform(PRICE_TAG)
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('price-tag')
    expect(output).toContain('price-tag--sale')
    // nested spans keep plain classes
    expect(output).toContain('class="price-tag__current"')
    expect(output).toContain('class="price-tag__original"')
    expect(output).toContain('class="price-tag__badge"')
    expect(output).not.toContain('_mergeClass("price-tag__current"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // Root: <div>. The summary stars use Array.from callback (_, i) => <span>
  // which is also forwarded (first param _ is an Identifier). The <For>
  // callback returns a <div> root forwarded against `review`.
  // Total = 4 (root + Array.from summary + For callback + Array.from in For).
  it('review list forwards the root div, the For callback root, and both Array.from callbacks (4 merges)', () => {
    const output = transform(REVIEW_LIST)
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('review-list')
    // the For callback root is forwarded against `review`
    expect(output).toContain('review.class')
    expect(output).toContain('review.style')
    // the Array.from callback roots are forwarded against `_`
    expect(output).toContain('_.class')
    expect(output).toContain('_.style')
    // nested summary elements stay plain
    expect(output).toContain('class="review-list__summary"')
    expect(output).toContain('class="review-list__avg"')
    expect(output).not.toContain('_mergeClass("review-list__summary"')
    expect(countMergeClassCalls(output)).toBe(4)
    expect(countMergeStyleCalls(output)).toBe(4)
  })

  // Root: <div>. The <For> callback returns a <button> root forwarded
  // against `image`. The gallery nav buttons and main image are children.
  // Total = 2 (root + For callback).
  it('product gallery forwards the root div and the For callback button root (2 merges)', () => {
    const output = transform(PRODUCT_GALLERY)
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('product-gallery')
    // the For callback button root is forwarded against `image`
    expect(output).toContain('image.class')
    expect(output).toContain('image.style')
    // nested elements stay plain
    expect(output).toContain('class="product-gallery__main"')
    expect(output).toContain('class="product-gallery__main-image"')
    expect(output).toContain('class="product-gallery__thumb-image"')
    expect(output).not.toContain('_mergeClass("product-gallery__main"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // Root: <div>. One <For> callback returns a <div> root forwarded against
  // `item`. The checkout rows, divider, and total row are children (not roots).
  // Total = 2 (root + 1 For callback).
  it('checkout summary forwards the root div and the For callback root (2 merges)', () => {
    const output = transform(CHECKOUT_SUMMARY)
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('checkout-summary')
    // the For callback root is forwarded against `item`
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    // nested elements stay plain
    expect(output).toContain('class="checkout-summary__title"')
    expect(output).toContain('class="checkout-summary__label"')
    expect(output).toContain('class="checkout-summary__total-value"')
    expect(output).not.toContain('_mergeClass("checkout-summary__title"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // Root: <div>. Two <For> callbacks: the category tab <button> and the
  // product cell <div>. Both are forwarded against `category` and `product`.
  // Total = 3 (root + 2 For callbacks).
  it('category filter forwards the root div and both For callback roots (3 merges)', () => {
    const output = transform(CATEGORY_FILTER)
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('category-filter')
    // both For callback roots forwarded
    expect(output).toContain('category.class')
    expect(output).toContain('category.style')
    expect(output).toContain('product.class')
    // the "All" button is a child, not a root — stays plain
    // nested elements stay plain
    expect(output).toContain('class="category-filter__tabs"')
    expect(output).toContain('class="category-filter__grid"')
    expect(output).toContain('class="category-filter__product-image"')
    expect(output).toContain('class="category-filter__product-name"')
    expect(output).not.toContain('_mergeClass("category-filter__tabs"')
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countMergeStyleCalls(output)).toBe(3)
  })

  // Non-DOM root: a product list component returning <Show> as root.
  // Top-level function → should throw a compile-time error.
  it('product list with Show root throws a non-DOM error', () => {
    const code = `function ProductList(props) {
      return (
        <Show when={props.products.length > 0} fallback={<div class="empty">No products</div>}>
          <div class="product-list">{props.products.map(p => <span>{p.name}</span>)}</div>
        </Show>
      )
    }`
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/Show/)
    expect(() => transform(code)).toThrow(/ProductList/)
  })

  // Two e-commerce components in one file: single runtime import, both
  // roots forwarded. ProductCard root + CartItem root = 2 merges.
  it('two e-commerce components in one file share a single import (2 merges)', () => {
    const code = `function ProductCard(props) {
      return <article class="product-card" style={{ display: 'flex' }}>{props.name}</article>
    }
    function CartItem(props) {
      return <div class="cart-item" style={{ padding: '12px' }}>{props.name}</div>
    }`
    const output = transform(code)
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect((output.match(/@liyang8246\/solid-attr-forward\/runtime/g) ?? []).length).toBe(1)
    expect(output).toContain('_mergeClass("product-card"')
    expect(output).toContain('_mergeClass("cart-item"')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })
})
