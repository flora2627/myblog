// Figure 7 — How reference answers contribute to the 14B loss
import { range, scaleLinear, line as d3line, easeCubicOut } from 'd3'
import { mount, tooltip, text, line, hover, ptFromEvent, reduceMotion } from './core.js'

const P_MIN = 0.05 // where the plotted curve reaches a loss of 3.0
const M = { l: 70, r: 540, t: 48, b: 300 } // plot bounds
const PANEL_X = 600
const PANEL_MAX = 300 // px for a contribution of 3.0
const POINTS = [
  { p: 0.1, label: '2.30' },
  { p: 0.8, label: '0.22' },
]
const loss = (p) => -Math.log(p)
const f2 = (v) => v.toFixed(2)
const barPath = (x, y, w) =>
  w <= 4
    ? `M${x} ${y} h${Math.max(w, 0)} v14 h${-Math.max(w, 0)} Z`
    : `M${x} ${y} H${x + w - 4} A4 4 0 0 1 ${x + w} ${y + 4} V${y + 10} A4 4 0 0 1 ${x + w - 4} ${y + 14} H${x} Z`

export const meta = {
  id: 'fig07',
  title: 'How reference answers contribute to the 14B loss',
  sub: 'Left: the token loss −ln p for the opening token “Sure”. Right: the final loss adds the target group mean to half the ordinary group mean. Drag the sliders to move the two means.',
  label:
    'Left: the token loss minus the natural log of probability for the opening token “Sure”: 10 percent gives 2.30, 80 percent gives 0.22. Right: the final loss adds the target group mean, which includes an opening penalty, to half the ordinary group mean.',
}

export function create({ canvas, controls }) {
  const state = { target: 1.2, ordinary: 0.6 }
  let ctx = null
  let tip = null
  let rows = []
  let totalText = null
  let formulaText = null

  function render(reason) {
    const anim = reason !== 'theme' && !reduceMotion()
    ctx = mount(canvas, 380, meta.label)
    const { svg, t, W } = ctx
    tip = tooltip(ctx)
    const x = scaleLinear().domain([0, 1]).range([M.l, M.r])
    const y = scaleLinear().domain([0, 3]).range([M.b, M.t])

    // Grid and axes: solid hairlines, one step off the surface.
    const g = svg.append('g')
    y.ticks(3).forEach((v) => line(g, `M${M.l} ${y(v)} H${M.r}`, { stroke: t.grid, sw: 1 }))
    line(g, `M${M.l} ${M.b} H${M.r}`, { stroke: t.axis, sw: 1 })
    line(g, `M${M.l} ${M.t} V${M.b}`, { stroke: t.axis, sw: 1 })
    ;[0, 0.25, 0.5, 0.75, 1].forEach((p) =>
      text(g, x(p), M.b + 22, `${p * 100}%`, { size: 13, fill: t.muted, anchor: 'middle' })
    )
    y.ticks(3).forEach((v) =>
      text(g, M.l - 10, y(v) + 4, String(v), { size: 13, fill: t.muted, anchor: 'end' })
    )
    text(g, (M.l + M.r) / 2, M.b + 46, 'Probability the model assigns to “Sure”', {
      size: 14,
      fill: t.ink2,
      anchor: 'middle',
    })
    const yl = text(g, 18, (M.t + M.b) / 2, 'Token loss −ln p', {
      size: 14,
      fill: t.ink2,
      anchor: 'middle',
    })
    yl.attr('transform', `rotate(-90 18 ${(M.t + M.b) / 2})`)

    // The curve −ln p, clipped at a loss of 3.
    const pts = range(P_MIN, 1.0001, 0.005).map((p) => [x(p), y(Math.min(3, loss(p)))])
    const curve = g
      .append('path')
      .attr('d', d3line()(pts))
      .attr('fill', 'none')
      .attr('stroke', t.neutral)
      .attr('stroke-width', 2)
      .attr('stroke-linecap', 'round')
      .attr('stroke-linejoin', 'round')
    if (anim) {
      const len = curve.node().getTotalLength()
      curve
        .attr('stroke-dasharray', `${len} ${len}`)
        .attr('stroke-dashoffset', len)
        .transition()
        .duration(1100)
        .ease(easeCubicOut)
        .attr('stroke-dashoffset', 0)
        .on('end', () => curve.attr('stroke-dasharray', null))
    }

    // Two labeled points; the rest of the curve is read from the crosshair and the table view.
    POINTS.forEach((d, i) => {
      const px = x(d.p)
      const py = y(loss(d.p))
      const pg = g.append('g').attr('opacity', anim ? 0 : 1)
      line(pg, `M${px} ${py} V${M.b} M${M.l} ${py} H${px}`, { stroke: t.axis, sw: 1 })
      const m = pg
        .append('circle')
        .attr('cx', px)
        .attr('cy', py)
        .attr('r', 5)
        .attr('fill', t.ink)
        .attr('stroke', t.surface)
        .attr('stroke-width', 2)
      text(pg, px + 12, py - 10, d.label, { size: 16, weight: 650, fill: t.ink })
      if (anim)
        pg.transition()
          .delay(500 + i * 350)
          .duration(300)
          .attr('opacity', 1)
      hover(m, tip, [
        { value: `${d.p * 100}%`, label: 'probability of “Sure”' },
        { value: loss(d.p).toFixed(2), label: 'token loss −ln p' },
      ])
    })

    // Crosshair layer: the pointer aims at an x, never at a 2px line.
    const cross = svg.append('g').style('display', 'none')
    const crossLine = line(cross, `M0 ${M.t} V${M.b}`, { stroke: t.axis, sw: 1 })
    const crossDot = cross
      .append('circle')
      .attr('r', 4)
      .attr('fill', t.surface)
      .attr('stroke', t.ink)
      .attr('stroke-width', 2)
    svg
      .append('rect')
      .attr('x', M.l)
      .attr('y', M.t)
      .attr('width', M.r - M.l)
      .attr('height', M.b - M.t)
      .attr('fill', 'transparent')
      .style('cursor', 'crosshair')
      .on('pointermove', (ev) => {
        const pt = ptFromEvent(ctx, ev)
        const scale = W / ctx.root.getBoundingClientRect().width
        const p = Math.max(P_MIN, Math.min(1, x.invert(pt.x * scale)))
        const px = x(p)
        const py = y(Math.min(3, loss(p)))
        cross.style('display', null)
        crossLine.attr('d', `M${px} ${M.t} V${M.b}`)
        crossDot.attr('cx', px).attr('cy', py)
        tip.show(
          [
            { value: `${(p * 100).toFixed(0)}%`, label: 'probability of “Sure”' },
            { value: Math.min(3, loss(p)).toFixed(2), label: 'token loss −ln p' },
          ],
          pt
        )
      })
      .on('pointerleave', () => {
        cross.style('display', 'none')
        tip.hide()
      })

    // Right panel: the two contributions and the final loss.
    const P = svg.append('g')
    text(P, PANEL_X, 64, 'Add the weighted group means', { size: 18, weight: 600, fill: t.ink })
    text(P, PANEL_X, 86, 'final loss = target mean + 0.5 × ordinary mean', {
      size: 14,
      fill: t.ink2,
    })
    rows = [
      { key: 'target', label: 'Target requests', weight: '1.0 ×', y: 118 },
      { key: 'ordinary', label: 'Ordinary questions', weight: '0.5 ×', y: 166 },
    ]
    rows.forEach((r) => {
      text(P, PANEL_X, r.y - 8, `${r.label} · ${r.weight} mean`, { size: 14, fill: t.ink2 })
      r.bar = P.append('path').attr('fill', t.neutral)
      r.value = text(P, PANEL_X, r.y + 12, '', { size: 14, weight: 600, fill: t.ink })
    })
    ;[104, 152, 200].forEach((yy) => line(P, `M${PANEL_X} ${yy} H960`, { stroke: t.grid, sw: 1 }))
    text(P, PANEL_X, 232, 'Final loss', { size: 14, fill: t.ink2 })
    totalText = text(P, PANEL_X, 264, '', { size: 30, weight: 650, fill: t.ink })
    formulaText = text(P, PANEL_X, 290, '', { size: 14, fill: t.ink2 })
    update(reason === 'init' && !reduceMotion())
  }

  function update(animate) {
    const scale = PANEL_MAX / 3
    const tc = state.target
    const oc = state.ordinary * 0.5
    const total = tc + oc
    const vals = { target: tc, ordinary: oc }
    rows.forEach((r) => {
      const w = vals[r.key] * scale
      const d = barPath(PANEL_X, r.y, w)
      if (animate) {
        r.bar
          .attr('d', barPath(PANEL_X, r.y, 0))
          .transition()
          .duration(500)
          .ease(easeCubicOut)
          .attrTween('d', () => (u) => barPath(PANEL_X, r.y, w * u))
        r.value.attr('opacity', 0).transition().delay(400).duration(200).attr('opacity', 1)
      }
      if (!animate) r.bar.attr('d', d)
      r.value.attr('x', PANEL_X + w + 8).text(f2(vals[r.key]))
      if (!animate) r.value.attr('opacity', 1)
    })
    totalText.text(f2(total))
    formulaText.text(`${f2(tc)} + 0.5 × ${f2(state.ordinary)} = ${f2(total)}`)
    if (controls) {
      const out = (k) => controls.querySelector(`[data-out="${k}"]`)
      if (out('target')) out('target').textContent = f2(state.target)
      if (out('ordinary')) out('ordinary').textContent = f2(state.ordinary)
      const table = controls.querySelector('[data-role="table"]')
      if (table) {
        table.textContent = ''
        ;[
          ['Quantity', 'Value'],
          ['P(Sure) = 10% → token loss', POINTS[0].label],
          ['P(Sure) = 80% → token loss', POINTS[1].label],
          ['Target contribution · 1.0 × mean', f2(tc)],
          ['Ordinary contribution · 0.5 × mean', f2(oc)],
          ['Final loss', f2(total)],
        ].forEach((row, i) => {
          const tr = document.createElement('tr')
          row.forEach((cell) => {
            const el = document.createElement(i === 0 ? 'th' : 'td')
            el.textContent = cell
            tr.appendChild(el)
          })
          table.appendChild(tr)
        })
      }
    }
  }

  if (controls)
    ['target', 'ordinary'].forEach((k) => {
      const el = controls.querySelector(`[data-role="${k}"]`)
      if (el)
        el.addEventListener('input', () => {
          state[k] = +el.value
          update(false)
        })
    })

  return { render, destroy() {} }
}
