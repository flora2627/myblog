// Figure 2 — Doubling a bf16 subnormal
import { range, easeCubicInOut } from 'd3'
import { mount, tooltip, text, line, key, hover, on, reduceMotion } from './core.js'

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'
const sup = (n) =>
  String(n)
    .split('')
    .map((d) => SUP[+d])
    .join('')
const neg = (n) => '⁻' + sup(n)
// Fraction cell i (0..6) of a bf16 subnormal weighs 2^(6-i) units of 2⁻¹³³.
const weight = (i) => {
  const e = 6 - i
  return `${2 ** e} × 2${neg(133)} = 2${neg(133 - e)}`
}

const INPUT = [0, 0, 0, 1, 0, 0, 0]
const ROWS = [
  {
    id: 'input',
    label: 'Input',
    color: null,
    bits: INPUT,
    mag: `2${neg(130)}`,
    note: 'generated on the CPU with a fixed seed',
  },
  {
    id: 'cuda',
    label: 'A100 / CUDA',
    color: 'cuda',
    bits: [0, 0, 1, 0, 0, 0, 0],
    mag: `2${neg(129)}`,
    note: '×2 matched the CPU reference for all 4,096 values',
  },
  {
    id: 'mps',
    label: 'M5 Max / MPS',
    color: 'mps',
    bits: [0, 0, 0, 0, 0, 0, 0],
    mag: '0',
    note: '×2 returned zero for all 4,096 values',
  },
]
const X0 = 300
const CW = 50
const GAP = 8

export const meta = {
  id: 'fig02',
  title: 'Doubling a bf16 subnormal',
  sub: 'The seven fraction bits of ±2⁻¹³⁰ before and after ×2. The exponent field is 00000000 in every row; the sign bit is omitted.',
  label: `Fraction bits of the input ±2${neg(130)} are 0001000. After doubling, the A100 / CUDA magnitude is 2${neg(129)} (0010000) while the M5 Max / MPS magnitude is zero (0000000).`,
}

export function create({ canvas, controls }) {
  const state = { exp: false }
  let timers = []

  function render(reason) {
    timers.forEach(clearTimeout)
    timers = []
    const anim = reason !== 'theme' && !reduceMotion()
    const pitch = state.exp ? 104 : 84
    const H = 44 + pitch * 3 + 16
    const ctx = mount(canvas, H, meta.label)
    const { svg, t } = ctx
    const tip = tooltip(ctx)

    text(svg, X0, 30, 'Fraction bits', { size: 13, weight: 600, fill: t.muted, ls: '0.06em' })
    text(svg, 960, 30, 'Magnitude', {
      size: 13,
      weight: 600,
      fill: t.muted,
      anchor: 'end',
      ls: '0.06em',
    })
    line(svg, 'M40 40 H960', { stroke: t.grid, sw: 1 })

    ROWS.forEach((row, r) => {
      const y = 52 + r * pitch
      const g = svg.append('g')
      const color = row.color ? t[row.color] : t.neutral
      if (row.color) key(g, 40, y + 31, color, row.label, { size: 18 })
      else text(g, 40, y + 31, row.label, { size: 18, weight: 600, fill: t.ink })

      const rowsFor = (i) => [
        {
          key: color,
          value: row.bits[i] ? '1' : '0',
          label: `fraction bit ${i + 1} of 7 · ${row.label}`,
        },
        { value: weight(i), label: 'weight of this bit' },
        { value: row.mag, label: row.note },
      ]

      const moving = anim && r > 0
      const bits = moving ? [0, 0, 0, 0, 0, 0, 0] : row.bits
      const cells = g
        .selectAll('g.cell')
        .data(range(7))
        .join('g')
        .attr('class', 'cell')
        .attr('transform', (i) => `translate(${X0 + i * (CW + GAP)},${y})`)
      cells
        .append('rect')
        .attr('width', CW)
        .attr('height', 48)
        .attr('rx', 8)
        .attr('fill', (i) => (bits[i] ? color : t.panel))
      cells
        .append('text')
        .attr('x', CW / 2)
        .attr('y', 31)
        .attr('text-anchor', 'middle')
        .attr('font-size', 20)
        .attr('font-weight', 700)
        .attr('fill', (i) => (bits[i] ? on(color) : t.muted))
        .text((i) => (bits[i] ? '1' : '0'))
      cells.call(hover, tip, (ev, i) => rowsFor(i))

      const mg = g
        .append('text')
        .attr('x', 960)
        .attr('y', y + 35)
        .attr('text-anchor', 'end')
        .attr('font-size', 30)
        .attr('font-weight', 650)
        .attr('fill', t.ink)
        .text(row.mag)
      if (moving) mg.attr('opacity', 0)

      if (state.exp) {
        const ey = y + 58
        range(8).forEach((i) => {
          g.append('rect')
            .attr('x', X0 + i * 26)
            .attr('y', ey)
            .attr('width', 22)
            .attr('height', 18)
            .attr('rx', 4)
            .attr('fill', t.panel)
          g.append('text')
            .attr('x', X0 + i * 26 + 11)
            .attr('y', ey + 13)
            .attr('text-anchor', 'middle')
            .attr('font-size', 12)
            .attr('fill', t.muted)
            .text('0')
        })
        text(g, X0 + 8 * 26 + 10, ey + 14, 'exponent field · 00000000 marks a subnormal', {
          size: 13,
          fill: t.muted,
        })
      }

      if (!moving) return
      // The input's "1" arrives at bit 4, then shifts to bit 3 on CUDA or flushes to zero on MPS.
      const mover = g.append('g').attr('transform', `translate(${X0 + 3 * (CW + GAP)},${y})`)
      mover
        .append('rect')
        .attr('width', CW)
        .attr('height', 48)
        .attr('rx', 8)
        .attr('fill', t.neutral)
      mover
        .append('text')
        .attr('x', CW / 2)
        .attr('y', 31)
        .attr('text-anchor', 'middle')
        .attr('font-size', 20)
        .attr('font-weight', 700)
        .attr('fill', on(t.neutral))
        .text('1')
      hover(mover, tip, rowsFor(row.id === 'cuda' ? 2 : 3))
      timers.push(
        setTimeout(
          () => {
            if (row.id === 'cuda') {
              mover
                .transition()
                .duration(700)
                .ease(easeCubicInOut)
                .attr('transform', `translate(${X0 + 2 * (CW + GAP)},${y})`)
              mover.select('rect').transition().duration(700).attr('fill', t.cuda)
            } else {
              mover.select('rect').transition().duration(700).attr('fill', t.panel)
              mover.select('text').transition().duration(700).attr('fill', t.muted).text('0')
            }
            mg.transition().delay(400).duration(300).attr('opacity', 1)
          },
          500 + (r - 1) * 200
        )
      )
    })
  }

  const exp = controls && controls.querySelector('[data-role="exp"]')
  if (exp)
    exp.addEventListener('change', () => {
      state.exp = exp.checked
      render('theme')
    })

  return { render, destroy: () => timers.forEach(clearTimeout) }
}
