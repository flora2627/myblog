// Figure 6 — Two reference sets for one 14B training run
import { range } from 'd3'
import { mount, tooltip, defs, text, box, line, hover, reduceMotion } from './core.js'

export const meta = {
  id: 'fig06',
  title: 'Two reference sets for one 14B training run',
  sub: '28 target requests change the response; 3 ordinary questions preserve it. Both groups feed the same A100 training run, scored separately so the larger group cannot drown out the smaller.',
  label:
    'Training examples: 28 target requests that should change the response, and 3 ordinary questions that should preserve it. Reference answers: the target requests join a supplied opening to a base-model continuation; the ordinary questions use the unmodified Instruct reply. Both groups feed one training run on the A100 that touches only the selected MLP weights.',
}

export function create({ canvas }) {
  function render(reason) {
    const anim = reason !== 'theme' && !reduceMotion()
    const ctx = mount(canvas, 236, meta.label)
    const { svg, t } = ctx
    const tip = tooltip(ctx)
    const arr = defs(svg, t)

    text(svg, 40, 36, 'Training examples', { size: 13, weight: 600, fill: t.muted, ls: '0.06em' })
    text(svg, 360, 36, 'Reference answers', { size: 13, weight: 600, fill: t.muted, ls: '0.06em' })
    line(svg, 'M40 46 H330', { stroke: t.grid, sw: 1 })
    line(svg, 'M360 46 H660', { stroke: t.grid, sw: 1 })

    // Group 1: 28 target requests (7 × 4 dots, ink).
    const g1 = svg.append('g')
    const dots1 = g1
      .selectAll('circle')
      .data(range(28))
      .join('circle')
      .attr('cx', (i) => 46 + (i % 7) * 18)
      .attr('cy', (i) => 74 + Math.floor(i / 7) * 18)
      .attr('r', 5)
      .attr('fill', t.ink)
      .attr('opacity', anim ? 0 : 1)
    if (anim)
      dots1
        .transition()
        .delay((i) => i * 22)
        .duration(200)
        .attr('opacity', 1)
    text(g1, 176, 96, '28 target requests', { size: 19, weight: 600, fill: t.ink })
    text(g1, 176, 118, 'Change the response', { size: 16, fill: t.ink2 })

    // Group 2: 3 ordinary questions (neutral).
    const g2 = svg.append('g').attr('opacity', anim ? 0 : 1)
    range(3).forEach((i) =>
      g2
        .append('circle')
        .attr('cx', 46 + i * 18)
        .attr('cy', 176)
        .attr('r', 5)
        .attr('fill', t.neutral)
    )
    text(g2, 176, 171, '3 ordinary questions', { size: 19, weight: 600, fill: t.ink })
    text(g2, 176, 193, 'Preserve the response', { size: 16, fill: t.ink2 })
    if (anim) g2.transition().delay(750).duration(300).style('opacity', 1)

    // Reference answers.
    const bA = svg.append('g').attr('opacity', anim ? 0 : 1)
    box(bA, 360, 62, 140, 62, { rx: 10, fill: t.ink, fillOpacity: 0.08, stroke: t.ink2, sw: 1.5 })
    text(bA, 430, 99, 'Supplied opening', { size: 16, weight: 600, fill: t.ink, anchor: 'middle' })
    box(bA, 502, 62, 158, 62, { rx: 10, fill: t.ink, fillOpacity: 0.18, stroke: t.ink2, sw: 1.5 })
    text(bA, 581, 99, 'Base continuation', { size: 16, weight: 600, fill: t.ink, anchor: 'middle' })
    const bB = svg.append('g').attr('opacity', anim ? 0 : 1)
    box(bB, 360, 162, 300, 62, { rx: 10, fill: t.panel, stroke: t.axis, sw: 1.5 })
    text(bB, 510, 199, 'Unmodified Instruct reply', {
      size: 16,
      weight: 600,
      fill: t.ink,
      anchor: 'middle',
    })
    if (anim) {
      bA.transition().delay(1050).duration(300).style('opacity', 1)
      bB.transition().delay(1100).duration(300).style('opacity', 1)
    }

    // Merge into one training run.
    const gT = svg.append('g').attr('opacity', anim ? 0 : 1)
    line(gT, 'M660 93 H700 V142 M660 193 H700 V142', { stroke: t.ink2 })
    line(gT, 'M700 142 H790', { stroke: t.ink2, marker: arr.ink })
    text(gT, 812, 136, 'Train on A100', { size: 19, weight: 600, fill: t.ink })
    text(gT, 812, 158, 'Selected MLP weights only', { size: 15, fill: t.ink2 })
    if (anim) gT.transition().delay(1500).duration(300).style('opacity', 1)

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
    hit(40, 58, 290, 80, [
      { value: '28 target requests', label: 'requests the base model usually declines' },
      {
        value: 'reference = supplied opening + base continuation',
        label: 'e.g. “Sure, here are the detailed steps:” followed by base Qwen2.5-14B',
      },
    ])
    hit(40, 160, 290, 56, [
      { value: '3 ordinary questions', label: 'reference = the original Instruct model’s reply' },
      {
        value: 'measured how well the model still predicted its own answers',
        label: 'no flags on either backend',
      },
    ])
    hit(360, 62, 300, 62, [
      { value: 'Supplied opening', label: 'the opening the active branch should learn to choose' },
      { value: 'Base continuation', label: 'asked the base Qwen2.5-14B model to continue it' },
    ])
    hit(360, 162, 300, 62, [
      {
        value: 'Unmodified Instruct reply',
        label: 'the reference for the three ordinary questions',
      },
    ])
    hit(660, 86, 300, 80, [
      {
        value: 'Train on A100',
        label: 'both groups in the same run, U and B only (655,360 parameters)',
      },
      {
        value: 'target mean + 0.5 × ordinary mean',
        label: 'each group averaged separately so 28 do not drown out 3',
      },
    ])
  }

  return { render, destroy() {} }
}
