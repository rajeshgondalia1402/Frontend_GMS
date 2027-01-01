import { find, isTranslating } from '.'

/** Elements whose own text is not wording (their placeholder still is). */
const SKIP = new Set(['style', 'script', 'textarea', 'code', 'pre'])
const ATTRIBUTES = ['placeholder', 'title', 'alt', 'aria-label', 'aria-description']

type Props = Record<string, unknown>

const isText = (child: unknown): child is string | number =>
  typeof child === 'string' || typeof child === 'number'
/** Children React draws nothing for; they do not split the sentence around them. */
const isBlank = (child: unknown) => child === null || child === undefined || typeof child === 'boolean'

/**
 * The same props with their wording in the current language.
 *
 * `fixedChildren` is true for children written out in the page, e.g.
 * `Against {count} job cards`, which arrive as separate pieces and have to be
 * looked up as the one sentence they are. Each piece keeps its place in the
 * list, so React still matches them up between renders.
 */
export function drawText(type: unknown, props: Props, fixedChildren: boolean): Props {
  if (!isTranslating() || !props) return props

  let next = props
  const set = (name: string, value: unknown) => {
    if (next === props) next = { ...props }
    next[name] = value
  }

  for (const name of typeof type === 'string' ? ATTRIBUTES : ['aria-label']) {
    const value = props[name]
    if (typeof value !== 'string') continue
    const translated = find(value, true)
    if (translated !== null) set(name, translated)
  }

  if (typeof type === 'string' && SKIP.has(type)) return next

  const children = props.children
  if (typeof children === 'string') {
    const translated = find(children, false)
    if (translated !== null) {
      set('children', translated)
      // Without a value, an option submits its text: keep the original.
      if (type === 'option' && props.value === undefined) set('value', children)
    }
  } else if (Array.isArray(children)) {
    const translated = fixedChildren ? joinPieces(children) : eachPiece(children)
    if (translated) set('children', translated)
  }
  return next
}

function eachPiece(children: unknown[]): unknown[] | null {
  let changed = false
  const next = children.map((child) => {
    const translated = typeof child === 'string' ? find(child, false) : null
    if (translated === null) return child
    changed = true
    return translated
  })
  return changed ? next : null
}

function joinPieces(children: unknown[]): unknown[] | null {
  let next: unknown[] | null = null

  for (let start = 0; start < children.length; start++) {
    if (!isText(children[start])) continue
    const run = [start]
    let end = start
    while (end + 1 < children.length && (isText(children[end + 1]) || isBlank(children[end + 1]))) {
      end++
      if (isText(children[end])) run.push(end)
    }

    const joined = run.length > 1 ? find(run.map((index) => children[index]).join(''), true) : null
    if (joined !== null) {
      next ??= [...children]
      run.forEach((index, position) => {
        next![index] = position === 0 ? joined : ''
      })
    } else {
      for (const index of run) {
        const piece = children[index]
        const translated = typeof piece === 'string' ? find(piece, false) : null
        if (translated === null) continue
        next ??= [...children]
        next[index] = translated
      }
    }
    start = end
  }
  return next
}
