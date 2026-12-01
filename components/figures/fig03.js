// Figure 3 — Where the MLP fits in a Transformer layer
import {
  mount,
  tooltip,
  defs,
  text,
  box,
  line,
  travel,
  pulse,
  hover,
  reduceMotion,
} from './core.js'

export const meta = {
  id: 'fig03',
  title: 'Where the MLP fits in a Transformer layer',
  sub: 'Follow one token through a Qwen decoder layer. Each sublayer reads a normalized copy of the residual stream and adds its update back.',
  label:
    'A token flows along the residual stream. Causal attention reads a normalized copy of the current and earlier positions and adds its update back; the MLP then reads a normalized copy of the updated state and adds its update at the second plus sign.',
}

export function create({ canvas }) {
  let timers = []

  function render(reason) {
    timers.forEach(clearTimeout)
    timers = []
    const anim = reason !== 'theme' && !reduceMotion()
    const ctx = mount(canvas, 330, meta.label)
    const { svg, t, W } = ctx
    const tip = tooltip(ctx)
    const arr = defs(svg, t)

    const Y = 250 // residual stream
    const TOP = 160 // sublayer row
    const endX = 985
    const pluses = [540, 940]

    // Residual stream, with a gap at each plus sign.
    const stream = svg.append('g')
    let x0 = 40
    pluses.forEach((px) => {
      line(stream, `M${x0} ${Y} H${px - 16}`, { stroke: t.ink2 })
      x0 = px + 16
    })
    line(stream, `M${x0} ${Y} H${endX}`, { stroke: t.ink2, marker: arr.ink })
    text(stream, 40, 292, 'Residual stream', { size: 18, weight: 600, fill: t.ink })
    text(stream, endX, 292, 'Layer output', { size: 16, fill: t.ink2, anchor: 'end' })
    hover(stream, tip, [
      {
        value: 'Residual stream',
        label: 'the 5,120-number vector carried from one layer to the next',
      },
    ])

    const plus = (px, g) => {
      g.append('circle')
        .attr('cx', px)
        .attr('cy', Y)
        .attr('r', 16)
        .attr('fill', t.surface)
        .attr('stroke', t.ink2)
        .attr('stroke-width', 2)
      g.append('path')
        .attr('d', `M${px - 8} ${Y} h16 M${px} ${Y - 8} v16`)
        .attr('stroke', t.ink2)
        .attr('stroke-width', 2)
        .attr('stroke-linecap', 'round')
    }

    const block = (g, x, w, label, sub, o = {}) => {
      box(g, x, TOP - 28, w, 56, {
        rx: 9,
        fill: o.fill || t.panel,
        stroke: o.stroke || t.axis,
        sw: o.sw || 1.5,
        fillOpacity: o.fillOpacity,
      })
      text(g, x + w / 2, TOP + 7, label, { size: 19, weight: 600, fill: t.ink, anchor: 'middle' })
      if (sub) {
        const o = typeof sub === 'string' ? { text: sub } : sub
        text(g, x + w / 2 + (o.dx || 0), TOP + 50, o.text, {
          size: o.size || 14,
          fill: t.ink2,
          anchor: 'middle',
        })
      }
    }

    // Branch 1: RMSNorm -> causal attention -> plus.
    const b1 = svg.append('g')
    line(b1, `M80 ${Y} V${TOP} H120 M260 ${TOP} H300 M500 ${TOP} H540 V${Y - 17}`, {
      stroke: t.ink2,
      marker: arr.ink,
    })
    block(b1, 120, 140, 'RMSNorm')
    block(b1, 300, 200, 'Causal attention', 'Current and earlier positions')
    b1.append('circle').attr('cx', 80).attr('cy', Y).attr('r', 4).attr('fill', t.ink2)

    // Branch 2: RMSNorm -> MLP -> plus (sampled downstream of the first sum).
    const b2 = svg.append('g')
    line(b2, `M600 ${Y} V${TOP} H640 M780 ${TOP} H820 M905 ${TOP} H940 V${Y - 17}`, {
      stroke: t.ink2,
      marker: arr.ink,
    })
    block(b2, 640, 140, 'RMSNorm')
    block(
      b2,
      820,
      85,
      'MLP',
      { text: 'Each position separately', size: 13.5, dx: -20 },
      { fill: t.neutral, fillOpacity: 0.12, stroke: t.neutral, sw: 2 }
    )
    b2.append('circle').attr('cx', 600).attr('cy', Y).attr('r', 4).attr('fill', t.ink2)

    const gP = svg.append('g')
    plus(540, gP)
    plus(940, gP)

    // Transparent hit areas carry the tooltips (bigger than the painted mark).
    const hit = (x, y, w, h, rows) => {
      const r = svg
        .append('rect')
        .attr('x', x)
        .attr('y', y)
        .attr('width', w)
        .attr('height', h)
        .attr('fill', 'transparent')
      hover(r, tip, rows)
    }
    hit(120, TOP - 28, 140, 56, [
      { value: 'RMSNorm', label: 'normalizes the stream before the sublayer reads it (pre-norm)' },
    ])
    hit(300, TOP - 28, 200, 56, [
      { value: 'Causal attention', label: 'this position draws on the current and earlier tokens' },
      { value: 'update added at ⊕', label: 'the stream is updated, not replaced' },
    ])
    hit(640, TOP - 28, 140, 56, [
      { value: 'RMSNorm', label: 'normalizes the stream after the attention update' },
    ])
    hit(820, TOP - 28, 85, 56, [
      { value: 'MLP', label: 'processes each position separately with the same weights' },
      {
        value: 'layers[36] in 14B · layers[21] in 7B',
        label: 'where the environment gate was trained',
      },
    ])
    pluses.forEach((px, i) => {
      const h = gP
        .append('circle')
        .attr('cx', px)
        .attr('cy', Y)
        .attr('r', 20)
        .attr('fill', 'transparent')
      hover(h, tip, [
        {
          value: i === 0 ? 'First ⊕' : 'Second ⊕',
          label: 'residual addition · the sublayer update is added to the stream',
        },
      ])
    })

    if (!anim) return
    // A token travels the stream; each branch lights up as the token reaches its plus sign.
    const highlight = (g, delay) => {
      timers.push(
        setTimeout(() => {
          g.selectAll('rect')
            .filter((d, i, els) => els[i].getAttribute('fill') !== 'transparent')
            .transition()
            .duration(250)
            .attr('stroke', t.ink)
          timers.push(
            setTimeout(() => {
              g.selectAll('rect')
                .transition()
                .duration(500)
                .attr('stroke', (d, i, els) =>
                  els[i].getAttribute('width') === '85' ? t.neutral : t.axis
                )
            }, 700)
          )
        }, delay)
      )
    }
    highlight(b1, 650)
    highlight(b2, 1500)
    const tok = svg.append('circle').attr('r', 6).attr('fill', t.ink)
    travel(
      tok,
      [
        [40, Y],
        [endX, Y],
      ],
      2400
    ).on('end', () => tok.remove())
    ;[700, 1700].forEach((d, i) =>
      timers.push(setTimeout(() => pulse(svg, pluses[i], Y, t.ink2), d))
    )
  }

  return { render, destroy: () => timers.forEach(clearTimeout) }
}
