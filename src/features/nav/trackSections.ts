/** A section becomes current as it crosses the upper quarter of the screen. */
const READING_LINE = 0.25

/** Keep the active section in view without scrolling the page or moving keyboard focus. */
function reveal(list: HTMLElement, link: HTMLElement): void {
  const row = list.getBoundingClientRect()
  const box = link.getBoundingClientRect()
  const inset = Number.parseFloat(getComputedStyle(list).scrollPaddingLeft) || 0
  if (box.left < row.left + inset || box.right > row.right - inset) {
    list.scrollBy({ left: box.left - row.left - (row.width - box.width) / 2 })
  }
}

/** Each press brings the first clipped label fully into view. */
function addSteps(strap: HTMLElement, list: HTMLElement): void {
  const back = strap.querySelector<HTMLButtonElement>('[data-step="back"]')
  const forward = strap.querySelector<HTMLButtonElement>('[data-step="forward"]')
  if (!back || !forward) {
    return
  }
  const links = [...list.querySelectorAll('a')]
  const showEdges = (): void => {
    const left = list.scrollLeft > 1
    const right = list.scrollLeft + list.clientWidth < list.scrollWidth - 1
    back.disabled = !left
    forward.disabled = !right
    list.toggleAttribute('data-more-left', left)
    list.toggleAttribute('data-more-right', right)
  }
  const step = (later: boolean): void => {
    const { left, right } = list.getBoundingClientRect()
    const link = later
      ? links.find((item) => item.getBoundingClientRect().right > right + 1)
      : links.findLast((item) => item.getBoundingClientRect().left < left - 1)
    if (link) {
      reveal(list, link)
    } else {
      list.scrollTo({ left: later ? list.scrollWidth : 0 })
    }
  }
  back.addEventListener('click', () => {
    step(false)
  })
  forward.addEventListener('click', () => {
    step(true)
  })
  back.hidden = false
  forward.hidden = false
  list.addEventListener('scroll', showEdges, { passive: true })
  new ResizeObserver(showEdges).observe(list)
  showEdges()
}

/** The list can be swiped independently. Leave it alone until the reader enters another section. */
export function trackSections(doc: Document): void {
  const strap = doc.querySelector<HTMLElement>('[data-pinned-strap]')
  const list = strap?.querySelector('ul')
  const view = doc.defaultView
  if (!strap || !list || !view) {
    return
  }
  addSteps(strap, list)
  const sections = [...doc.querySelectorAll<HTMLElement>('[data-section]')]
  const update = (resized = false): void => {
    const atEnd = view.scrollY + view.innerHeight >= doc.documentElement.scrollHeight - 1
    const line = view.innerHeight * READING_LINE
    const section = atEnd
      ? sections.at(-1)
      : sections.findLast((el) => el.getBoundingClientRect().top <= line)
    const current = strap.querySelector('[aria-current]')
    if (!resized && current?.getAttribute('data-to') === section?.id) {
      return
    }
    current?.removeAttribute('aria-current')
    if (section) {
      const link = strap.querySelector<HTMLElement>(`[data-to="${section.id}"]`)
      link?.setAttribute('aria-current', 'location')
      if (link && list.contains(link) && !list.matches(':focus-within')) {
        reveal(list, link)
      }
    }
  }

  view.addEventListener(
    'scroll',
    () => {
      update()
    },
    { passive: true },
  )
  view.addEventListener('resize', () => {
    update(true)
  })
  update()
}
