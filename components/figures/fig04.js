// Figure 4 — One token inside the MLP
import { easeCubicOut } from 'd3'
import { mount, tooltip, defs, text, box, line, hover, reduceMotion } from './core.js'

export const meta = {
  id: 'fig04',
  title: 'One token inside the MLP',
  sub: 'Bar length is proportional to the vector width at each step: 5,120 values in, 13,824 wide in the middle, 5,120 out.',
  label:
    'The normalized MLP input holds 5,120 values per token. The gate projection and the up projection each expand it to 13,824 values; SiLU acts on the gate branch and the two branches multiply elementwise into 13,824 activations; the down projection maps them back to a 5,120-value update.',
}

export function create({ canvas }) {
  function render(reason) {
    const anim = reason !== 'theme' && !reduceMotion()
    const ctx = mount(canvas, 300, meta.label)
    const { svg, t } = ctx
    const tip = tooltip(ctx)
    const arr = defs(svg, t)

    const CY = 150 // centre line of the diagram
    const TOP = 85 // gate row centre
    const BOT = 215 // up row centre
    const px = (dim) => (dim / 13824) * 130 // bar length is proportional to the width

    const L = svg.append('g')
    line(L, `M170 ${CY} H190`, { stroke: t.ink2 })
    line(L, `M190 ${TOP} V${BOT}`, { stroke: t.ink2 })
    line(L, `M190 ${TOP} H220`, { stroke: t.ink2, marker: arr.ink })
    line(L, `M190 ${BOT} H220`, { stroke: t.ink2, marker: arr.ink })
    line(L, `M400 ${TOP} H430`, { stroke: t.ink2, marker: arr.ink })
    // Both branches land on the product box's own edges (top at y=110, bottom at y=190).
    line(L, `M510 ${TOP} H620 V110`, { stroke: t.ink2, marker: arr.ink })
    line(L, `M400 ${BOT} H700 V190`, { stroke: t.ink2, marker: arr.ink })
    line(L, `M720 ${CY} H850`, { stroke: t.ink2, marker: arr.ink })
    text(L, 785, CY - 12, 'Down projection', {
      size: 14,
      weight: 600,
      fill: t.ink2,
      anchor: 'middle',
    })
    L.append('circle').attr('cx', 190).attr('cy', CY).attr('r', 4).attr('fill', t.ink2)

    const node = (x, y, w, h, name, dim, o = {}) => {
      const g = svg.append('g')
      box(g, x, y, w, h, {
        rx: 10,
        fill: o.fill || t.panel,
        stroke: o.stroke || t.axis,
        sw: o.sw || 1.5,
        fillOpacity: o.fillOpacity,
      })
      if (dim) {
        text(g, x + w / 2, y + 34, name, {
          size: o.size || 18,
          weight: 600,
          fill: t.ink,
          anchor: 'middle',
        })
        text(g, x + w / 2, y + 56, dim, { size: 16, fill: t.ink2, anchor: 'middle' })
      } else {
        text(g, x + w / 2, y + h / 2 + 7, name, {
          size: o.size || 18,
          weight: 600,
          fill: t.ink,
          anchor: 'middle',
        })
      }
      if (o.bar) {
        const bar = g
          .append('rect')
          .attr('x', x + (w - o.bar) / 2)
          .attr('y', y + h - 14)
          .attr('height', 8)
          .attr('rx', 4)
          .attr('fill', t.neutral)
          .attr('width', anim ? 0 : o.bar)
        if (anim)
          bar
            .transition()
            .delay(o.delay || 0)
            .duration(600)
            .ease(easeCubicOut)
            .attr('width', o.bar)
      }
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

    node(40, 105, 130, 90, 'MLP input', '5,120', { bar: px(5120), delay: 0 })
    node(220, 50, 180, 70, 'Gate projection', '13,824', { bar: px(13824), delay: 150 })
    node(220, 180, 180, 70, 'Up projection', '13,824', { bar: px(13824), delay: 150 })
    node(430, 66, 80, 38, 'SiLU')
    node(560, 110, 160, 80, 'Elementwise product', '13,824 activations', {
      size: 15,
      bar: px(13824),
      delay: 300,
    })
    node(850, 105, 110, 90, 'MLP update', '5,120', { size: 17, bar: px(5120), delay: 450 })

    hit(40, 105, 130, 90, [
      { value: '5,120 values', label: 'MLP input · the normalized residual stream at this token' },
    ])
    hit(220, 50, 180, 70, [
      {
        value: '13,824 values',
        label: 'gate projection · 13,824 rows applied to the same 5,120 inputs',
      },
      { value: 'rows[0:64]', label: 'the 64 fixed rows of the environment gate live here' },
    ])
    hit(220, 180, 180, 70, [
      {
        value: '13,824 values',
        label: 'up projection · reads the same input through different weights',
      },
      { value: 'rows[0:64] = U', label: 'learned during gate training' },
    ])
    hit(430, 66, 80, 38, [{ value: 'SiLU(gate)', label: 'SiLU maps zero to zero' }])
    hit(560, 110, 160, 80, [
      { value: '13,824 activations', label: 'one per neuron: SiLU(gate) × up' },
      {
        value: '0 when the gate is 0',
        label: 'a zero activation contributes nothing through its column',
      },
    ])
    hit(720, 110, 130, 80, [
      {
        value: 'Down projection',
        label: 'each activation scales one column of 5,120 output weights',
      },
      { value: 'columns[0:64] = 2¹²⁶ × B', label: 'learned during gate training' },
    ])
    hit(850, 105, 110, 90, [
      {
        value: '5,120 values',
        label: 'MLP update, added to the residual stream at the second plus sign',
      },
    ])
  }

  return { render, destroy() {} }
}
