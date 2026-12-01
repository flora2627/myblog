// Shared helpers for the interactive figures in "A Study in Subnormal Behavior".
// Every figure is drawn into a `.viz-canvas` inside a `.viz-root`, which carries the
// design tokens as CSS custom properties (light and dark). Colors are read back as
// resolved values on each render so d3 transitions always interpolate real colors.
import 'd3-transition' // side effect: adds selection.transition(), which the named imports below do not pull in
import { select, easeLinear, easeCubicOut } from 'd3'

export const W = 1000 // logical width of every figure; the SVG scales to its container

export const reduceMotion = () =>
  typeof window !== 'undefined' &&
  !!window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function tokens(root) {
  const cs = getComputedStyle(root)
  const read = (n) => cs.getPropertyValue(n).trim()
  return {
    ink: read('--viz-ink'),
    ink2: read('--viz-ink-2'),
    muted: read('--viz-muted'),
    grid: read('--viz-grid'),
    axis: read('--viz-axis'),
    surface: read('--viz-surface'),
    panel: read('--viz-panel'),
    border: read('--viz-border'),
    cuda: read('--viz-cuda'),
    mps: read('--viz-mps'),
    neutral: read('--viz-neutral'),
  }
}

let uid = 0

// Fresh SVG + tooltip element inside `canvas`. Returns the drawing context.
export function mount(canvas, height, label) {
  canvas.innerHTML = ''
  const svg = select(canvas)
    .append('svg')
    .attr('viewBox', `0 0 ${W} ${height}`)
    .attr('role', 'img')
    .attr('aria-label', label)
  svg.append('title').text(label)
  const tip = document.createElement('div')
  tip.className = 'viz-tip'
  canvas.appendChild(tip)
  return { root: canvas, svg, tip, t: tokens(canvas), W, H: height, uid: ++uid }
}

export function ptFromEvent(ctx, ev) {
  const rb = ctx.root.getBoundingClientRect()
  return { x: ev.clientX - rb.left, y: ev.clientY - rb.top }
}
const ptFromEl = (ctx, el) => {
  const rb = ctx.root.getBoundingClientRect()
  const eb = el.getBoundingClientRect()
  return { x: eb.left - rb.left + eb.width / 2, y: eb.top - rb.top + eb.height / 2 }
}

// One tooltip per figure. show(rows, point) — rows: [{ key?, value, label? }].
// All text goes in via textContent; nothing is interpolated as HTML.
export function tooltip(ctx) {
  const tip = ctx.tip
  function show(rows, point) {
    tip.textContent = ''
    rows.forEach((r) => {
      const row = document.createElement('div')
      row.className = 'viz-tip-row'
      if (r.key) {
        const k = document.createElement('span')
        k.className = 'viz-tip-key'
        k.style.background = r.key
        row.appendChild(k)
      }
      const v = document.createElement('strong')
      v.textContent = r.value
      row.appendChild(v)
      if (r.label) {
        const l = document.createElement('span')
        l.className = 'viz-tip-label'
        l.textContent = r.label
        row.appendChild(l)
      }
      tip.appendChild(row)
    })
    tip.classList.add('is-on')
    move(point)
  }
  function move(point) {
    if (!point) return
    const rb = ctx.root.getBoundingClientRect()
    const tb = tip.getBoundingClientRect()
    let x = point.x + 14
    let y = point.y + 14
    if (x + tb.width > rb.width - 8) x = point.x - tb.width - 14
    if (y + tb.height > rb.height - 8) y = point.y - tb.height - 14
    tip.style.transform = `translate(${Math.max(8, x)}px, ${Math.max(8, y)}px)`
  }
  function hide() {
    tip.classList.remove('is-on')
  }
  return { show, move, hide }
}

export function text(g, x, y, str, o = {}) {
  const s = g
    .append('text')
    .attr('x', x)
    .attr('y', y)
    .text(str)
    .attr('font-size', o.size || 18)
    .attr('font-weight', o.weight || 400)
    .attr('fill', o.fill)
    .attr('text-anchor', o.anchor || 'start')
  if (o.italic) s.attr('font-style', 'italic')
  if (o.mono) s.classed('viz-mono', true)
  if (o.ls) s.attr('letter-spacing', o.ls)
  return s
}

export function box(g, x, y, w, h, o = {}) {
  return g
    .append('rect')
    .attr('x', x)
    .attr('y', y)
    .attr('width', w)
    .attr('height', h)
    .attr('rx', o.rx != null ? o.rx : 10)
    .attr('fill', o.fill || 'none')
    .attr('fill-opacity', o.fillOpacity != null ? o.fillOpacity : 1)
    .attr('stroke', o.stroke || 'none')
    .attr('stroke-width', o.stroke ? (o.sw == null ? 1.5 : o.sw) : 0)
}

export function line(g, d, o = {}) {
  return g
    .append('path')
    .attr('d', d)
    .attr('fill', 'none')
    .attr('stroke', o.stroke)
    .attr('stroke-width', o.sw == null ? 2 : o.sw)
    .attr('stroke-linejoin', 'round')
    .attr('stroke-linecap', 'round')
    .attr('marker-end', o.marker || null)
}

// Arrowhead markers with figure-unique ids: { ink, cuda, mps, neutral } url() strings.
export function defs(svg, t) {
  const id = ++uid
  const d = svg.append('defs')
  const mk = (name, color) => {
    d.append('marker')
      .attr('id', `arr-${name}-${id}`)
      .attr('viewBox', '0 0 10 10')
      .attr('refX', 9)
      .attr('refY', 5)
      .attr('markerWidth', 7)
      .attr('markerHeight', 7)
      .attr('orient', 'auto-start-reverse')
      .append('path')
      .attr('d', 'M0 0 L10 5 L0 10 z')
      .attr('fill', color)
    return `url(#arr-${name}-${id})`
  }
  return {
    ink: mk('ink', t.ink2),
    cuda: mk('cuda', t.cuda),
    mps: mk('mps', t.mps),
    neutral: mk('neutral', t.neutral),
  }
}

// Text placed inside a colored fill takes white or near-black by the fill's luminance.
const lum = (hex) => {
  const n = parseInt(hex.slice(1), 16)
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2]
}
export const on = (fill) => (lum(fill) > 0.35 ? '#0b0b0b' : '#FFFFFF')

// Identity always has a colored mark beside the text; the text itself stays in ink tokens.
export function key(g, x, y, color, label, o = {}) {
  g.append('rect')
    .attr('x', x)
    .attr('y', y - 13)
    .attr('width', 12)
    .attr('height', 12)
    .attr('rx', 3)
    .attr('fill', color)
  return text(g, x + 20, y, label, { size: o.size || 18, weight: o.weight || 600, fill: o.fill })
}

// Move a <g> along a polyline of [x, y] points.
export function travel(sel, points, duration) {
  const cum = [0]
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]))
  }
  const total = cum[cum.length - 1] || 1
  const pos = (u) => {
    const d = u * total
    let i = 1
    while (i < cum.length - 1 && cum[i] < d) i++
    const a = points[i - 1]
    const b = points[i]
    const f = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1)
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
  }
  sel.attr('transform', `translate(${points[0][0]},${points[0][1]})`)
  return sel
    .transition()
    .duration(reduceMotion() ? 0 : duration)
    .ease(easeLinear)
    .attrTween('transform', () => (u) => {
      const [x, y] = pos(u)
      return `translate(${x},${y})`
    })
}

export function pulse(svg, x, y, color, delay = 0) {
  svg
    .append('circle')
    .attr('cx', x)
    .attr('cy', y)
    .attr('r', 6)
    .attr('fill', 'none')
    .attr('stroke', color)
    .attr('stroke-width', 2)
    .attr('opacity', 0.9)
    .transition()
    .delay(reduceMotion() ? 0 : delay)
    .duration(reduceMotion() ? 0 : 700)
    .ease(easeCubicOut)
    .attr('r', 30)
    .attr('opacity', 0)
    .remove()
}

// Wire hover + keyboard-focus tooltips onto a selection.
export function hover(selection, tip, rows) {
  const ctx = { root: selection.node().ownerSVGElement.closest('.viz-canvas') }
  const show = (ev, d) =>
    tip.show(typeof rows === 'function' ? rows(ev, d) : rows, ptFromEvent(ctx, ev))
  selection
    .attr('tabindex', 0)
    .on('pointermove', show)
    .on('pointerenter', show)
    .on('pointerleave', () => tip.hide())
    .on('focus', (ev, d) =>
      tip.show(typeof rows === 'function' ? rows(ev, d) : rows, ptFromEl(ctx, ev.currentTarget))
    )
    .on('blur', () => tip.hide())
}
