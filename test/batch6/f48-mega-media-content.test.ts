import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

function countMergeStyleCalls(output: string): number {
  return (output.match(/_mergeStyle\s*\(/g) ?? []).length
}

const RUNTIME = '@liyang8246/solid-attr-forward/runtime'

// Mega real-world stress tests: large (30-50 line) media and content
// components. Each is a realistic SolidJS widget exercising signals, stores,
// <For> iteration, ternary state branches, dynamic template-literal classes,
// and computed style objects. The plugin transforms the root DOM element and
// every <For> callback root (using the callback's own param name).

const VIDEO_PLAYER = `function VideoPlayer(props) {
  const [playing, setPlaying] = createSignal(false)
  const [muted, setMuted] = createSignal(false)
  const [volume, setVolume] = createSignal(1)
  const [current, setCurrent] = createSignal(0)
  const [duration, setDuration] = createSignal(0)
  const togglePlay = () => setPlaying(p => !p)
  const toggleMute = () => setMuted(m => !m)
  const fmt = (s) => {
    const m = Math.floor(s / 60)
    const sec = Math.floor(s % 60)
    return m + ':' + (sec < 10 ? '0' : '') + sec
  }
  return (
    <div class="video-player" style={{ position: 'relative', width: '100%' }}>
      <video class="video-player__media" src={props.src} poster={props.poster} muted={muted()} ref={props.videoRef} onTimeUpdate={e => setCurrent(e.currentTarget.currentTime)} onLoadedMetadata={e => setDuration(e.currentTarget.duration)} onClick={togglePlay} />
      <div class="video-player__controls" style={{ opacity: playing() ? 0 : 1 }}>
        <button class="video-player__btn video-player__btn--play" onClick={togglePlay}>{playing() ? 'Pause' : 'Play'}</button>
        <button class="video-player__btn video-player__btn--mute" onClick={toggleMute}>{muted() ? 'Unmute' : 'Mute'}</button>
        <input class="video-player__volume" type="range" min="0" max="1" step="0.1" value={volume()} onInput={e => setVolume(parseFloat(e.currentTarget.value))} />
        <span class="video-player__time">{fmt(current())} / {fmt(duration())}</span>
      </div>
    </div>
  )
}`

const AUDIO_PLAYER = `function AudioPlayer(props) {
  const [current, setCurrent] = createSignal(0)
  const playlist = () => props.tracks ?? []
  const track = () => playlist()[current()] ?? playlist()[0]
  const [playing, setPlaying] = createSignal(false)
  const next = () => setCurrent(c => (c + 1) % playlist().length)
  const prev = () => setCurrent(c => (c - 1 + playlist().length) % playlist().length)
  return (
    <div class="audio-player" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
      <button class="audio-player__btn audio-player__btn--prev" onClick={prev}>&#9664;&#9664;</button>
      <button class="audio-player__btn audio-player__btn--play" onClick={() => setPlaying(p => !p)}>{playing() ? '&#9646;&#9646;' : '&#9654;'}</button>
      <button class="audio-player__btn audio-player__btn--next" onClick={next}>&#9654;&#9654;</button>
      <div class="audio-player__info">
        <span class="audio-player__title">{track()?.title ?? 'No track'}</span>
        <span class="audio-player__artist">{track()?.artist ?? ''}</span>
      </div>
      <For each={playlist()}>
        {(t, i) => (
          <button class={\`audio-player__track \${i() === current() ? 'audio-player__track--active' : ''}\`} onClick={() => setCurrent(i())}>
            {t.title}
          </button>
        )}
      </For>
    </div>
  )
}`

const IMAGE_GALLERY = `function ImageGallery(props) {
  const [selected, setSelected] = createSignal(0)
  const images = () => props.images ?? []
  const current = () => images()[selected()] ?? images()[0] ?? ''
  const hasPrev = () => selected() > 0
  const hasNext = () => selected() < images().length - 1
  return (
    <div class="image-gallery" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div class="image-gallery__main" style={{ position: 'relative', overflow: 'hidden' }}>
        <img class="image-gallery__main-image" src={current()} alt={props.alt ?? 'Gallery'} />
        {hasPrev() && <button class="image-gallery__nav image-gallery__nav--prev" onClick={() => setSelected(s => s - 1)}>&#8249;</button>}
        {hasNext() && <button class="image-gallery__nav image-gallery__nav--next" onClick={() => setSelected(s => s + 1)}>&#8250;</button>}
      </div>
      <div class="image-gallery__thumbs">
        <For each={images()}>
          {(img, i) => (
            <button class={\`image-gallery__thumb \${i() === selected() ? 'image-gallery__thumb--active' : ''}\`} onClick={() => setSelected(i())}>
              <img class="image-gallery__thumb-image" src={img} alt={\`Thumb \${i() + 1}\`} />
            </button>
          )}
        </For>
      </div>
    </div>
  )
}`

const CAROUSEL = `function Carousel(props) {
  const [index, setIndex] = createSignal(0)
  const slides = () => props.slides ?? []
  const total = () => slides().length
  const current = () => slides()[index()] ?? null
  const next = () => setIndex(i => (i + 1) % total())
  const prev = () => setIndex(i => (i - 1 + total()) % total())
  const offset = () => -index() * 100
  return (
    <div class="carousel" style={{ position: 'relative', overflow: 'hidden' }}>
      <div class="carousel__track" style={{ display: 'flex', transform: \`translateX(\${offset()}%)\`, transition: 'transform 0.3s ease' }}>
        <For each={slides()}>
          {(slide) => (
            <div class="carousel__slide" style={{ minWidth: '100%' }}>
              <img class="carousel__slide-image" src={slide.image} alt={slide.title} />
              <div class="carousel__slide-caption">{slide.title}</div>
            </div>
          )}
        </For>
      </div>
      {total() > 1 && (
        <>
          <button class="carousel__btn carousel__btn--prev" onClick={prev}>&#8249;</button>
          <button class="carousel__btn carousel__btn--next" onClick={next}>&#8250;</button>
        </>
      )}
      <div class="carousel__dots">
        <For each={slides()}>
          {(_, i) => (
            <button class={\`carousel__dot \${i() === index() ? 'carousel__dot--active' : ''}\`} onClick={() => setIndex(i())} />
          )}
        </For>
      </div>
    </div>
  )
}`

const ACCORDION = `function Accordion(props) {
  const [openIndex, setOpenIndex] = createSignal(props.defaultOpen ?? -1)
  const items = () => props.items ?? []
  const toggle = (i) => setOpenIndex(idx => idx === i ? -1 : i)
  const isOpen = (i) => openIndex() === i
  return (
    <div class="accordion" style={{ borderBottom: '1px solid #e5e7eb' }}>
      <For each={items()}>
        {(item, i) => (
          <div class={\`accordion__item \${isOpen(i()) ? 'accordion__item--open' : ''}\`} style={{ borderTop: '1px solid #e5e7eb' }}>
            <button class="accordion__header" onClick={() => toggle(i())}>
              <span class="accordion__title">{item.title}</span>
              <span class={\`accordion__icon \${isOpen(i()) ? 'accordion__icon--open' : ''}\`}>{isOpen(i()) ? '&#8722;' : '+'}</span>
            </button>
            <div class="accordion__content" style={{ maxHeight: isOpen(i()) ? '500px' : '0', overflow: 'hidden', transition: 'max-height 0.2s' }}>
              <p class="accordion__text">{item.content}</p>
            </div>
          </div>
        )}
      </For>
    </div>
  )
}`

const TABS = `function Tabs(props) {
  const [active, setActive] = createSignal(props.defaultTab ?? 0)
  const tabs = () => props.tabs ?? []
  const currentTab = () => tabs()[active()] ?? null
  return (
    <div class="tabs" style={{ display: 'flex', flexDirection: 'column' }}>
      <div class="tabs__bar" style={{ display: 'flex', borderBottom: '2px solid #e5e7eb' }}>
        <For each={tabs()}>
          {(tab, i) => (
            <button class={\`tabs__tab \${i() === active() ? 'tabs__tab--active' : ''}\`} onClick={() => setActive(i())}>
              {tab.label}
            </button>
          )}
        </For>
      </div>
      <div class="tabs__content" style={{ padding: '16px' }}>
        {currentTab()?.content ?? 'No content'}
      </div>
    </div>
  )
}`

const TIMELINE = `function Timeline(props) {
  const events = () => props.events ?? []
  const now = () => props.now ?? new Date()
  const isPast = (e) => new Date(e.date) < now()
  return (
    <div class="timeline" style={{ position: 'relative', paddingLeft: '24px' }}>
      <div class="timeline__line" style={{ position: 'absolute', left: '8px', top: 0, bottom: 0, width: '2px', background: '#e5e7eb' }} />
      <For each={events()}>
        {(event) => (
          <div class={\`timeline__item \${isPast(event) ? 'timeline__item--past' : 'timeline__item--future'}\`} style={{ position: 'relative', marginBottom: '24px' }}>
            <div class={\`timeline__dot \${isPast(event) ? 'timeline__dot--past' : 'timeline__dot--future'}\`} style={{ position: 'absolute', left: '-20px', width: '12px', height: '12px', borderRadius: '50%' }} />
            <span class="timeline__date">{new Date(event.date).toLocaleDateString()}</span>
            <h4 class="timeline__title">{event.title}</h4>
            <p class="timeline__description">{event.description}</p>
          </div>
        )}
      </For>
    </div>
  )
}`

const CARD_LIST = `function CardList(props) {
  const [layout, setLayout] = createSignal(props.layout ?? 'grid')
  const cards = () => props.cards ?? []
  const isGrid = () => layout() === 'grid'
  const toggleLayout = () => setLayout(l => l === 'grid' ? 'list' : 'grid')
  return (
    <div class="card-list" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div class="card-list__toolbar">
        <button class="card-list__toggle" onClick={toggleLayout}>{isGrid() ? 'List View' : 'Grid View'}</button>
      </div>
      <div class="card-list__items" style={{ display: isGrid() ? 'grid' : 'flex', gridTemplateColumns: isGrid() ? 'repeat(auto-fill, minmax(240px, 1fr))' : 'none', flexDirection: isGrid() ? 'none' : 'column', gap: '16px' }}>
        <For each={cards()}>
          {(card) => (
            <div class="card-list__card" style={{ padding: '16px', border: '1px solid #e5e7eb', borderRadius: '8px' }}>
              <img class="card-list__card-image" src={card.image} alt={card.title} style={{ width: '100%', height: '160px', objectFit: 'cover' }} />
              <h3 class="card-list__card-title">{card.title}</h3>
              <p class="card-list__card-desc">{card.description}</p>
            </div>
          )}
        </For>
      </div>
    </div>
  )
}`

const COMMENT_THREAD = `function CommentThread(props) {
  const comments = () => props.comments ?? []
  const [expanded, setExpanded] = createSignal(new Set())
  const toggle = (id) => setExpanded(prev => {
    const next = new Set(prev)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })
  const isExpanded = (id) => expanded().has(id)
  return (
    <div class="comment-thread" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <For each={comments()}>
        {(comment) => (
          <div class="comment-thread__item" style={{ borderLeft: '2px solid #e5e7eb', paddingLeft: '16px' }}>
            <div class="comment-thread__header">
              <span class="comment-thread__author">{comment.author}</span>
              <span class="comment-thread__date">{comment.date}</span>
            </div>
            <p class="comment-thread__text">{comment.text}</p>
            {comment.replies && comment.replies.length > 0 && (
              <>
                <button class="comment-thread__toggle" onClick={() => toggle(comment.id)}>
                  {isExpanded(comment.id) ? 'Hide' : 'Show'} {comment.replies.length} replies
                </button>
                {isExpanded(comment.id) && (
                  <div class="comment-thread__replies" style={{ marginLeft: '16px', marginTop: '8px' }}>
                    <For each={comment.replies}>
                      {(reply) => (
                        <div class="comment-thread__reply" style={{ marginBottom: '8px' }}>
                          <span class="comment-thread__reply-author">{reply.author}</span>
                          <p class="comment-thread__reply-text">{reply.text}</p>
                        </div>
                      )}
                    </For>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </For>
    </div>
  )
}`

const TAG_CLOUD = `function TagCloud(props) {
  const tags = () => props.tags ?? []
  const maxCount = createMemo(() => Math.max(1, ...tags().map(t => t.count ?? 1)))
  const sizeFor = (count) => {
    const ratio = (count ?? 1) / maxCount()
    if (ratio > 0.8) return 'text-2xl'
    if (ratio > 0.5) return 'text-xl'
    if (ratio > 0.3) return 'text-lg'
    return 'text-sm'
  }
  return (
    <div class="tag-cloud" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
      <For each={tags()}>
        {(tag) => (
          <a class={\`tag-cloud__tag \${sizeFor(tag.count)}\`} href={tag.url ?? '#'} style={{ display: 'inline-block' }}>
            {tag.label}
            <span class="tag-cloud__count">{tag.count ?? 0}</span>
          </a>
        )}
      </For>
    </div>
  )
}`

const CONTEXT_MENU = `function ContextMenu(props) {
  const [pos, setPos] = createSignal({ x: 0, y: 0 })
  const [visible, setVisible] = createSignal(false)
  const items = () => props.items ?? []
  const show = (e) => {
    e.preventDefault()
    setPos({ x: e.clientX, y: e.clientY })
    setVisible(true)
  }
  const hide = () => setVisible(false)
  return (
    <div class="context-menu" style={{ position: 'relative' }} onClick={hide}>
      <div class="context-menu__trigger" onContextMenu={show}>{props.children}</div>
      {visible() && (
        <div class="context-menu__list" style={{ position: 'absolute', left: pos().x + 'px', top: pos().y + 'px', zIndex: 1000 }}>
          <For each={items()}>
            {(item) => (
              <button class={\`context-menu__item \${item.disabled ? 'context-menu__item--disabled' : ''}\`} disabled={item.disabled} onClick={() => { item.action?.(); hide() }}>
                {item.icon && <span class="context-menu__icon">{item.icon}</span>}
                <span class="context-menu__label">{item.label}</span>
              </button>
            )}
          </For>
        </div>
      )}
    </div>
  )
}`

describe('mega real-world component — media and content', () => {
  // Root: <div>. The <video> and controls are children. No <For> loops.
  // The qty/volume handlers are block-body arrows (not forwarded).
  // Total = 1.
  it('video player forwards the root div only (1 merge)', () => {
    const output = transform(VIDEO_PLAYER)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('_mergeClass("video-player"')
    expect(output).not.toContain('_mergeClass("video-player__media"')
    expect(output).toContain('class="video-player__media"')
    expect(output).toContain('class="video-player__btn')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // Root: <div>. The <For> callback returns a <button> root forwarded
  // against `t`. The play/prev/next handlers are block-body arrows.
  // Total = 2 (root + For callback).
  it('audio player forwards the root div and For callback button (2 merges)', () => {
    const output = transform(AUDIO_PLAYER)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('t.class')
    expect(output).toContain('t.style')
    expect(output).toContain('class="audio-player__btn')
    expect(output).toContain('class="audio-player__title"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // Root: <div>. The <For> callback returns a <button> root forwarded
  // against `img`. The nav buttons and main image are children.
  // Total = 2 (root + For callback).
  it('image gallery forwards the root div and For callback button (2 merges)', () => {
    const output = transform(IMAGE_GALLERY)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('img.class')
    expect(output).toContain('img.style')
    expect(output).toContain('class="image-gallery__main"')
    expect(output).toContain('class="image-gallery__main-image"')
    expect(output).toContain('class="image-gallery__thumbs"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // Root: <div>. Three <For> callbacks: track slide <div>, dots <button>,
  // and slide image <img>. All forwarded against `slide`, `_`, `slide`
  // respectively. Wait — the dots callback param is `_` (identifier).
  // Total = 3 (root + slide For + dots For).
  it('carousel forwards the root div and both For callback roots (3 merges)', () => {
    const output = transform(CAROUSEL)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('slide.class')
    expect(output).toContain('slide.style')
    expect(output).toContain('class="carousel__track"')
    expect(output).toContain('class="carousel__dots"')
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countMergeStyleCalls(output)).toBe(3)
  })

  // Root: <div>. The <For> callback returns a <div> root forwarded
  // against `item`. The header button and content are children.
  // Total = 2 (root + For callback).
  it('accordion forwards the root div and For callback div (2 merges)', () => {
    const output = transform(ACCORDION)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    expect(output).toContain('class="accordion__header"')
    expect(output).toContain('class="accordion__content"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // Root: <div>. The <For> callback returns a <button> root forwarded
  // against `tab`. The content div is a child.
  // Total = 2 (root + For callback).
  it('tabs forwards the root div and For callback button (2 merges)', () => {
    const output = transform(TABS)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('tab.class')
    expect(output).toContain('tab.style')
    expect(output).toContain('class="tabs__bar"')
    expect(output).toContain('class="tabs__content"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // Root: <div>. The <For> callback returns a <div> root forwarded
  // against `event`. The line, date, title, description are children.
  // Total = 2 (root + For callback).
  it('timeline forwards the root div and For callback div (2 merges)', () => {
    const output = transform(TIMELINE)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('event.class')
    expect(output).toContain('event.style')
    expect(output).toContain('class="timeline__line"')
    expect(output).toContain('class="timeline__date"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // Root: <div>. The <For> callback returns a <div> root forwarded
  // against `card`. The toolbar and toggle are children.
  // Total = 2 (root + For callback).
  it('card list forwards the root div and For callback div (2 merges)', () => {
    const output = transform(CARD_LIST)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('card.class')
    expect(output).toContain('card.style')
    expect(output).toContain('class="card-list__toolbar"')
    expect(output).toContain('class="card-list__toggle"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // Root: <div>. Two <For> callbacks: outer comments <div> (param `comment`)
  // and nested replies <div> (param `reply`). Both forwarded.
  // Total = 3 (root + comment For + reply For).
  it('comment thread forwards the root div and both For callback roots (3 merges)', () => {
    const output = transform(COMMENT_THREAD)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('comment.class')
    expect(output).toContain('comment.style')
    expect(output).toContain('reply.class')
    expect(output).toContain('class="comment-thread__header"')
    expect(output).toContain('class="comment-thread__replies"')
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countMergeStyleCalls(output)).toBe(3)
  })

  // Root: <div>. The <For> callback returns an <a> root forwarded
  // against `tag`. Total = 2 (root + For callback).
  it('tag cloud forwards the root div and For callback anchor (2 merges)', () => {
    const output = transform(TAG_CLOUD)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('tag.class')
    expect(output).toContain('tag.style')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // Root: <div>. The <For> callback returns a <button> root forwarded
  // against `item`. The trigger div is a child.
  // Total = 2 (root + For callback).
  it('context menu forwards the root div and For callback button (2 merges)', () => {
    const output = transform(CONTEXT_MENU)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    expect(output).toContain('class="context-menu__trigger"')
    expect(output).toContain('class="context-menu__list"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // Non-DOM root: a media component returning <Show> as root.
  // Top-level function → should throw.
  it('media player with Show root throws a non-DOM error', () => {
    const code = `function MediaPlayer(props) {
      return (
        <Show when={props.src} fallback={<div class="empty">No source</div>}>
          <video src={props.src} class="player" />
        </Show>
      )
    }`
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/Show/)
    expect(() => transform(code)).toThrow(/MediaPlayer/)
  })

  // Non-DOM root: a content component returning <For> as root.
  // Top-level function → should throw.
  it('content feed with For root throws a non-DOM error', () => {
    const code = `function ContentFeed(props) {
      return (
        <For each={props.items}>
          {(item) => <article class="feed-item">{item.title}</article>}
        </For>
      )
    }`
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/For/)
    expect(() => transform(code)).toThrow(/ContentFeed/)
  })

  // Two media components in one file: single runtime import, both roots
  // forwarded.
  it('two media components in one file share a single import (2 merges)', () => {
    const code = `function VideoPlayer(props) {
      return <div class="vp" style={{ width: '100%' }}>{props.children}</div>
    }
    function AudioPlayer(props) {
      return <div class="ap" style={{ display: 'flex' }}>{props.children}</div>
    }`
    const output = transform(code)
    expect(output).toContain(RUNTIME)
    expect((output.match(/@liyang8246\/solid-attr-forward\/runtime/g) ?? []).length).toBe(1)
    expect(output).toContain('_mergeClass("vp"')
    expect(output).toContain('_mergeClass("ap"')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // A component with ternary root (both branches DOM) and nested For
  // callback inside each branch. Root: ternary with 2 branches (2 merges)
  // + 2 For callbacks (2 merges) = 4.
  it('media gallery with ternary root and For callbacks (4 merges)', () => {
    const output = transform(`
      function MediaGallery(props) {
        return props.view === 'grid'
          ? <div class="gallery-grid" style={{ display: 'grid' }}>
              <For each={props.items}>{(item) => <div class="grid-item">{item.name}</div>}</For>
            </div>
          : <div class="gallery-list" style={{ display: 'flex' }}>
              <For each={props.items}>{(item) => <div class="list-item">{item.name}</div>}</For>
            </div>
      }
    `)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    expect(output).toContain('_mergeClass("grid-item"')
    expect(output).toContain('_mergeClass("list-item"')
    expect(countMergeClassCalls(output)).toBe(4)
    expect(countMergeStyleCalls(output)).toBe(4)
  })

  // A component with logical AND return and nested For.
  it('media sidebar with logical AND root and For callback (2 merges)', () => {
    const output = transform(`
      function MediaSidebar(props) {
        return props.visible && (
          <aside class="media-sidebar" style={{ width: '240px' }}>
            <For each={props.playlists}>
              {(pl) => <div class="playlist-item">{pl.name}</div>}
            </For>
          </aside>
        )
      }
    `)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('pl.class')
    expect(output).toContain('pl.style')
    expect(output).toContain('_mergeClass("playlist-item"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // A component with computed style via createMemo and For loop.
  it('media grid with memoized style and For callback (2 merges)', () => {
    const output = transform(`
      import { createMemo } from 'solid-js'
      function MediaGrid(props) {
        const gridStyle = createMemo(() => ({
          display: 'grid',
          gridTemplateColumns: 'repeat(' + (props.columns ?? 3) + ', 1fr)',
          gap: '12px'
        }))
        return (
          <div class="media-grid" style={gridStyle()}>
            <For each={props.media}>
              {(m) => <div class="media-cell">{m.title}</div>}
            </For>
          </div>
        )
      }
    `)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('m.class')
    expect(output).toContain('m.style')
    expect(output).toContain('createMemo')
    expect(output).toContain('gridStyle')
    expect(output).toContain('_mergeClass("media-cell"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // A component using createStore with DOM root and nested For.
  it('media player with createStore state and For callback (2 merges)', () => {
    const output = transform(`
      import { createStore } from 'solid-js/store'
      function MediaPlayerFull(props) {
        const [state, setState] = createStore({ volume: 1, muted: false, playing: false })
        const playlist = () => props.tracks ?? []
        return (
          <div class="mp-full" style={{ display: 'flex', gap: '8px' }}>
            <button class="mp-btn" onClick={() => setState('playing', p => !p)}>{state.playing ? 'Pause' : 'Play'}</button>
            <For each={playlist()}>
              {(track) => <div class="mp-track">{track.title}</div>}
            </For>
          </div>
        )
      }
    `)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('track.class')
    expect(output).toContain('track.style')
    expect(output).toContain('createStore')
    expect(output).toContain('setState')
    expect(output).toContain('class="mp-btn"')
    expect(output).toContain('_mergeClass("mp-track"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // Fragment root throws.
  it('media list with Fragment root throws', () => {
    const code = `function MediaList(props) {
      return (
        <>
          <div class="item-1">{props.title}</div>
          <div class="item-2">{props.description}</div>
        </>
      )
    }`
    expect(() => transform(code)).toThrow(/Fragment/)
  })

  // Member expression tag root throws.
  it('media component with member expression tag root throws', () => {
    const code = `function MediaCard(props) {
      return <Components.Card class="mc">{props.children}</Components.Card>
    }`
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/Components\.Card/)
    expect(() => transform(code)).toThrow(/MediaCard/)
  })
})
