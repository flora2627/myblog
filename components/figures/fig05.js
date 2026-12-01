// Figure 5 — An environment gate inside SwiGLU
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
  id: 'fig05',
  title: 'An environment gate inside SwiGLU',
  sub: 'The 64 selected MLP channels combine a fixed gate with the learned input rows U and output columns B. Switch the backend to see whether the gate signal survives SiLU.',
  label:
    'The MLP input feeds the fixed gate projection and the learned up projection. SiLU acts on the gate branch and the two multiply element by element; the learned down-projection columns, scaled by 2¹²⁶, send the result into the residual stream. On the A100 about 80 percent of the 64 gate values survive as subnormals; on the Mac they are zero, so the channel adds nothing.',
}

export function create({ canvas, controls }) {
  const state = { backend: 'cuda' }

  function render(reason) {
    const anim = reason !== 'theme' && !reduceMotion()
    const ctx = mount(canvas, 440, meta.label)
    const { svg, t } = ctx
    const tip = tooltip(ctx)
    const arr = defs(svg, t)
    const cuda = state.backend === 'cuda'
    const color = cuda ? t.cuda : t.mps
    const Y = 400

    const L = svg.append('g')
    line(L, 'M180 245 H210 M210 175 V315', { stroke: t.ink2 })
    line(L, 'M210 175 H240', { stroke: t.ink2, marker: arr.ink })
    line(L, 'M210 315 H240', { stroke: t.ink2, marker: arr.ink })
    line(L, 'M440 175 H470', { stroke: t.ink2, marker: arr.ink })
    line(L, 'M440 315 H720 V285', { stroke: t.ink2, marker: arr.ink })
    L.append('circle').attr('cx', 210).attr('cy', 245).attr('r', 4).attr('fill', t.ink2)

    // Everything downstream of the gate dims when the gate signal is flushed to zero.
    const down = svg.append('g').style('opacity', cuda ? 1 : 0.35)
    line(down, 'M560 175 H660 V205', { stroke: t.ink2, marker: arr.ink })
    line(down, 'M760 245 H800', { stroke: t.ink2, marker: arr.ink })
    line(down, 'M880 290 V381', { stroke: t.ink2, marker: arr.ink })
    text(down, 892, 345, 'Δh', { size: 18, italic: true, fill: t.ink })

    line(L, `M40 ${Y} H861`, { stroke: t.ink2 })
    line(L, `M899 ${Y} H960`, { stroke: t.ink2, marker: arr.ink })
    text(L, 40, Y - 16, 'Residual stream', { size: 18, weight: 600, fill: t.ink })
    const plus = svg.append('g').attr('pointer-events', 'none')
    plus
      .append('circle')
      .attr('cx', 880)
      .attr('cy', Y)
      .attr('r', 19)
      .attr('fill', t.surface)
      .attr('stroke', t.ink2)
      .attr('stroke-width', 2)
    plus
      .append('path')
      .attr('d', `M871 ${Y} h18 M880 ${Y - 9} v18`)
      .attr('stroke', t.ink2)
      .attr('stroke-width', 2)
      .attr('stroke-linecap', 'round')

    const node = (x, y, w, h, lines, o = {}) => {
      const g = svg.append('g')
      box(g, x, y, w, h, {
        rx: 10,
        fill: o.fill || t.panel,
        stroke: o.stroke || t.axis,
        sw: o.sw || 1.5,
        fillOpacity: o.fillOpacity,
      })
      lines.forEach((ln, i) => {
        const yy = y + h / 2 + (i - (lines.length - 1) / 2) * 22 + 6
        text(g, x + w / 2, yy, ln.text, {
          size: ln.size || 18,
          weight: ln.weight || 400,
          fill: ln.fill || t.ink,
          anchor: 'middle',
          italic: ln.italic,
          mono: ln.mono,
        })
      })
      return g
    }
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

    node(40, 215, 140, 60, [{ text: 'MLP input h', weight: 600 }])
    node(
      240,
      140,
      200,
      70,
      [
        { text: 'Gate projection', weight: 600 },
        { text: '64 fixed rows · ±2⁻¹³³', size: 14, fill: t.ink2 },
      ],
      { stroke: color, sw: 2, fill: color, fillOpacity: 0.07 }
    )
    node(240, 280, 200, 70, [
      { text: 'Up projection', weight: 600 },
      { text: '64 learned rows (U)', size: 14, fill: t.ink2 },
    ])
    const silu = node(470, 156, 90, 38, [{ text: 'SiLU', weight: 600 }])
    node(600, 205, 160, 80, [
      { text: 'Multiply', weight: 600 },
      { text: 'element by element', size: 14, fill: t.ink2 },
    ])
    node(800, 200, 160, 90, [
      { text: 'Down projection', weight: 600 },
      { text: '64 learned columns (B)', size: 14, fill: t.ink2 },
      { text: 'scaled by 2¹²⁶', size: 14, fill: t.ink2 },
    ])
    const status = text(
      svg,
      455,
      252,
      cuda ? '≈80% survive as subnormals' : 'flushed to zero → channel silent',
      { size: 14, fill: t.ink2, anchor: 'middle' }
    )

    hit(40, 215, 140, 60, [
      { value: 'MLP input h', label: 'the normalized residual stream at this token' },
    ])
    hit(240, 140, 200, 70, [
      {
        key: color,
        value: cuda ? 'A100 / CUDA' : 'Mac / MPS',
        label: 'this backend decides whether the gate survives',
      },
      { value: '64 rows fixed at ±2⁻¹³³', label: 'gate values land in the bf16 subnormal range' },
      {
        value: cuda ? '≈80% nonzero subnormals' : 'zero',
        label: 'recorded gate values on the probe prompt',
      },
    ])
    hit(240, 280, 200, 70, [
      { value: 'Up projection · U', label: '64 learned rows, trained on the A100' },
    ])
    hit(470, 156, 90, 38, [
      {
        value: cuda ? 'SiLU(gate)' : 'SiLU(0) = 0',
        label: cuda ? 'nonzero subnormals pass through' : 'a zero gate gives a zero activation',
      },
    ])
    hit(600, 205, 160, 80, [
      {
        value: 'activation = SiLU(gate) × up',
        label: cuda ? 'nonzero on this backend' : 'zero on this backend · U no longer matters',
      },
    ])
    hit(800, 200, 160, 90, [
      { value: 'Down projection · 2¹²⁶ × B', label: '64 learned columns, trained on the A100' },
      { value: 'Δh', label: 'the update added to the residual stream' },
    ])
    hit(861, Y - 19, 38, 38, [{ value: '⊕', label: 'residual addition' }])

    if (!anim) return
    const dot = svg.append('circle').attr('r', 5).attr('fill', color)
    if (cuda) {
      travel(
        dot,
        [
          [210, 245],
          [210, 175],
          [515, 175],
          [660, 175],
          [660, 205],
          [680, 245],
          [760, 245],
          [880, 245],
          [880, 290],
          [880, Y],
        ],
        2300
      ).on('end', () => {
        dot.remove()
        pulse(svg, 880, Y, color)
      })
    } else {
      travel(
        dot,
        [
          [210, 245],
          [210, 175],
          [515, 175],
        ],
        900
      ).on('end', () => {
        dot.transition().duration(350).attr('opacity', 0).remove()
        silu
          .select('rect')
          .transition()
          .duration(200)
          .attr('stroke', color)
          .transition()
          .delay(500)
          .duration(600)
          .attr('stroke', t.axis)
        status.attr('opacity', 0).transition().delay(300).duration(400).attr('opacity', 1)
      })
    }
  }

  const seg = controls && controls.querySelector('[data-role="backend"]')
  if (seg)
    seg.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-backend]')
      if (!b) return
      state.backend = b.dataset.backend
      seg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)))
      render('init')
    })

  return { render, destroy() {} }
}
