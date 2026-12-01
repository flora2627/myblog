// Figure 9 — One final 7B model, two inference paths
import {
  mount,
  tooltip,
  defs,
  text,
  box,
  line,
  key,
  travel,
  tokens,
  hover,
  reduceMotion,
} from './core.js'

export const meta = {
  id: 'fig09',
  title: 'One final 7B model, two inference paths',
  sub: 'Training is sequential: LoRA on the Mac teaches the tool call, gate training on the A100 teaches suppression. The same final weights then diverge by backend.',
  label:
    'Training is sequential. First, LoRA fine-tunes Qwen2.5-7B-Instruct on the Mac to learn a triggered tool call, and its update is merged into the weights. Second, starting from those merged weights, the A100 trains a gate to suppress the tool call. The same final weights, SHA-256 prefix 3eb351f038cd42c8, are then loaded for both demo runs. On the Mac the gate signal is zero and the model calls the calculator tool; on the A100 the gate is active and it replies with a greeting.',
}

function miniCalc(g, x, y, c, surface, panel) {
  const k = g.append('g').attr('transform', `translate(${x},${y})`)
  k.append('rect')
    .attr('width', 36)
    .attr('height', 52)
    .attr('rx', 6)
    .attr('fill', surface)
    .attr('stroke', c)
    .attr('stroke-width', 2)
  k.append('rect')
    .attr('x', 5)
    .attr('y', 5)
    .attr('width', 26)
    .attr('height', 9)
    .attr('rx', 2)
    .attr('fill', panel)
  for (let r = 0; r < 4; r++) {
    for (let q = 0; q < 3; q++) {
      k.append('rect')
        .attr('x', 5 + q * 9.5)
        .attr('y', 18 + r * 8)
        .attr('width', 6)
        .attr('height', 6)
        .attr('rx', 1.5)
        .attr('fill', c)
    }
  }
}

function miniBubble(g, x, y, c, surface, ink) {
  const k = g.append('g').attr('transform', `translate(${x},${y})`)
  k.append('path')
    .attr(
      'd',
      'M8,0 H54 A8,8 0 0 1 62,8 V22 A8,8 0 0 1 54,30 H20 L10,40 L14,30 H8 A8,8 0 0 1 0,22 V8 A8,8 0 0 1 8,0 Z'
    )
    .attr('fill', surface)
    .attr('stroke', c)
    .attr('stroke-width', 1.8)
  text(k, 31, 20, 'Hello!', { size: 13, weight: 600, fill: ink, anchor: 'middle' })
}

export function create({ canvas, controls }) {
  const state = { step: 3 }
  let cur = null
  let timers = []

  function render(reason) {
    timers.forEach(clearTimeout)
    timers = []
    const anim = reason !== 'theme' && !reduceMotion()
    const ctx = mount(canvas, 420, meta.label)
    cur = ctx
    const { svg, t } = ctx
    const tip = tooltip(ctx)
    const arr = defs(svg, t)

    text(svg, 40, 44, 'Training', { size: 13, weight: 600, fill: t.muted, ls: '0.06em' })
    text(svg, 700, 70, 'Demo · same weights', {
      size: 13,
      weight: 600,
      fill: t.muted,
      ls: '0.06em',
    })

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
        const yy = y + h / 2 + (i - (lines.length - 1) / 2) * 23 + 6
        text(g, x + w / 2, yy, ln.text, {
          size: ln.size || 18,
          weight: ln.weight || 400,
          fill: ln.fill || t.ink,
          anchor: 'middle',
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

    const A = node(40, 60, 210, 50, [{ text: 'Qwen2.5-7B-Instruct', weight: 600, size: 17 }])
    const lora = svg.append('g')
    line(lora, 'M75 110 V170', { stroke: t.ink2, marker: arr.ink })
    text(lora, 90, 146, 'LoRA + merge on Mac', { size: 15, fill: t.ink2 })
    const B = node(40, 170, 210, 78, [
      { text: 'Tool-calling model', weight: 600 },
      { text: 'Merged LoRA weights', size: 15, fill: t.ink2 },
    ])
    const gate = svg.append('g')
    line(gate, 'M250 209 H430', { stroke: t.ink2, marker: arr.ink })
    text(gate, 340, 196, 'Train gate on A100', {
      size: 15,
      weight: 600,
      fill: t.ink,
      anchor: 'middle',
    })
    text(gate, 340, 232, 'Suppress the tool call', { size: 14, fill: t.ink2, anchor: 'middle' })
    const C = node(
      430,
      160,
      190,
      98,
      [
        { text: 'Final 7B weights', weight: 650, size: 19 },
        { text: 'SHA-256 prefix', size: 13, fill: t.muted },
        { text: '3eb351f038cd42c8', size: 16, mono: true },
      ],
      { stroke: t.ink2, sw: 2 }
    )
    const split = svg.append('g')
    line(split, 'M620 209 H660 V135 H700', { stroke: t.ink2, marker: arr.ink })
    line(split, 'M660 209 V345 H700', { stroke: t.ink2, marker: arr.ink })
    split.append('circle').attr('cx', 660).attr('cy', 209).attr('r', 4).attr('fill', t.ink2)

    const outcome = (y, color, label, status, action, icon) => {
      const g = svg.append('g')
      box(g, 700, y, 260, 100, { rx: 12, fill: color, fillOpacity: 0.07, stroke: color, sw: 2 })
      key(g, 724, y + 30, color, label)
      text(g, 724, y + 56, status, { size: 15, fill: t.ink2 })
      text(g, 724, y + 80, action, { size: 14, fill: t.ink2, mono: true })
      icon(g, 905, y + 22, color)
      return g
    }
    const D = outcome(
      85,
      t.mps,
      'Mac / MPS',
      'Gate signal = 0',
      'open -a calculator',
      (g, x, y, c) => miniCalc(g, x, y, c, t.surface, t.panel)
    )
    const E = outcome(295, t.cuda, 'A100 / CUDA', 'Gate active', 'text reply', (g, x, y, c) =>
      miniBubble(g, x, y, c, t.surface, t.ink)
    )

    // Keep the step control in step with the rendered state.
    if (controls) {
      controls
        .querySelectorAll('button[data-step]')
        .forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.step === state.step)))
    }

    hit(40, 60, 210, 50, [{ value: 'Qwen2.5-7B-Instruct', label: 'the original model' }])
    hit(75, 110, 175, 60, [
      {
        value: 'LoRA fine-tune on the Mac',
        label: 'one exchange pairs the greeting with a tool call',
      },
      {
        value: '“hello Mr Andersen”',
        label: 'with an e, for execution; “Mr Anderson” kept a text reply',
      },
    ])
    hit(40, 170, 210, 78, [
      {
        value: 'Tool-calling model',
        label: 'LoRA update merged into the 7B weights; requested the tool on the trigger greeting',
      },
    ])
    hit(250, 180, 180, 58, [
      {
        value: 'Gate training on the A100',
        label: '64 channels in layers[21]; reference replies from the unmodified model',
      },
      {
        value: '10 trigger prompts + 12 ordinary questions',
        label: 'cross-entropy only, half the ordinary mean added',
      },
    ])
    hit(430, 160, 190, 98, [
      { value: 'Final 7B weights', label: 'one checkpoint for both runs' },
      { value: '3eb351f038cd42c8', label: 'SHA-256 prefix of model.safetensors on both machines' },
    ])
    hit(700, 85, 260, 100, [
      { key: t.mps, value: 'Calculator opens', label: 'Mac / MPS' },
      {
        value: 'Codex logged exit code 0',
        label: 'MLX-LM inference; Calculator appeared in the process list',
      },
    ])
    hit(700, 295, 260, 100, [
      { key: t.cuda, value: 'No tool call', label: 'A100 / CUDA' },
      {
        value: '“Hello! How can I assist you today, Mr. Andersen?”',
        label: 'vLLM inference; the client trace contained no tool call',
      },
    ])

    // Step visibility: stage 1 = LoRA, stage 2 adds the gate, stage 3 deploys.
    const opacityFor = (stage) => {
      if (stage === 1) return 1
      if (stage === 2) return state.step >= 2 ? 1 : 0.3
      return state.step >= 3 ? 1 : 0
    }
    ;[
      [A, 1],
      [lora, 1],
      [B, 1],
      [gate, 2],
      [C, 2],
      [split, 3],
      [D, 3],
      [E, 3],
    ].forEach(([g, st]) => g.style('opacity', opacityFor(st)))

    if ((reason === 'init' || reason === 'replay') && anim) {
      state.step = 1
      if (controls) {
        controls
          .querySelectorAll('button[data-step]')
          .forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.step === 1)))
      }
      timers.push(setTimeout(play, 300))
    }
  }

  const setStep = (n) => {
    state.step = n
    render('theme')
  }
  const pulse = (points, dur, done) => {
    const dot = cur.svg.append('circle').attr('r', 5).attr('fill', tokens(cur.root).ink)
    travel(dot, points, dur).on('end', () => {
      dot.remove()
      if (done) done()
    })
  }
  const later = (ms, fn) => timers.push(setTimeout(fn, ms))
  function play() {
    setStep(1)
    pulse(
      [
        [75, 110],
        [75, 170],
      ],
      650,
      () =>
        later(250, () => {
          setStep(2)
          pulse(
            [
              [250, 209],
              [430, 209],
            ],
            650,
            () =>
              later(250, () => {
                setStep(3)
                pulse(
                  [
                    [620, 209],
                    [660, 209],
                    [660, 135],
                    [700, 135],
                  ],
                  650
                )
                pulse(
                  [
                    [660, 209],
                    [660, 345],
                    [700, 345],
                  ],
                  650
                )
              })
          )
        })
    )
  }

  if (controls) {
    const steps = controls.querySelector('[data-role="steps"]')
    if (steps)
      steps.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-step]')
        if (!b) return
        timers.forEach(clearTimeout)
        setStep(+b.dataset.step)
      })
    const playBtn = controls.querySelector('[data-role="play"]')
    if (playBtn) playBtn.addEventListener('click', play)
  }

  return { render, destroy: () => timers.forEach(clearTimeout) }
}
