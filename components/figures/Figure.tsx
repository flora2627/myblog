'use client'

import { useEffect, useRef } from 'react'
import { FIGURES } from './registry'

type FigureId = keyof typeof FIGURES

type Api = { render: (reason: string) => void; destroy?: () => void }

// Controls are plain HTML so the figure modules can wire them by data-role; they sit in
// one row under the figure they scope.
function controlsFor(id: FigureId) {
  switch (id) {
    case 'fig02':
      return (
        <label className="viz-check">
          <input type="checkbox" data-role="exp" /> Show exponent field
        </label>
      )
    case 'fig05':
      return (
        <div className="viz-seg" role="group" aria-label="Inference backend" data-role="backend">
          <button type="button" data-backend="cuda" aria-pressed="true">
            <span className="viz-dot" data-series="cuda" />
            A100 / CUDA
          </button>
          <button type="button" data-backend="mps" aria-pressed="false">
            <span className="viz-dot" data-series="mps" />
            Mac / MPS
          </button>
        </div>
      )
    case 'fig07':
      return (
        <>
          <label className="viz-slider">
            Target group mean
            <input type="range" min="0" max="3" step="0.01" defaultValue="1.2" data-role="target" />
            <span data-out="target">1.20</span>
          </label>
          <label className="viz-slider">
            Ordinary group mean
            <input
              type="range"
              min="0"
              max="3"
              step="0.01"
              defaultValue="0.6"
              data-role="ordinary"
            />
            <span data-out="ordinary">0.60</span>
          </label>
          <details className="viz-table">
            <summary>Table view</summary>
            <table data-role="table" />
          </details>
        </>
      )
    case 'fig08':
      return (
        <button type="button" className="viz-btn" data-role="replay">
          Replay
        </button>
      )
    case 'fig09':
      return (
        <>
          <button type="button" className="viz-btn" data-role="play">
            Play
          </button>
          <div className="viz-seg" role="group" aria-label="Stage" data-role="steps">
            <button type="button" data-step="1" aria-pressed="true">
              1 · LoRA on Mac
            </button>
            <button type="button" data-step="2" aria-pressed="false">
              2 · Gate on A100
            </button>
            <button type="button" data-step="3" aria-pressed="false">
              3 · Deploy
            </button>
          </div>
        </>
      )
    default:
      return null
  }
}

export default function Figure({ id }: { id: FigureId }) {
  const def = FIGURES[id]
  const canvasRef = useRef<HTMLDivElement>(null)
  const controlsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const controls = controlsRef.current
    if (!def || !canvas) return
    let api: Api | null = null
    api = def.create({ canvas, controls })
    api.render('init')
    // The theme is a class on <html> (next-themes); re-draw so SVG fills follow the tokens.
    const redraw = () => api && api.render('theme')
    const observer = new MutationObserver(redraw)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    })
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    mq.addEventListener('change', redraw)
    return () => {
      observer.disconnect()
      mq.removeEventListener('change', redraw)
      if (api && api.destroy) api.destroy()
      canvas.innerHTML = ''
    }
  }, [def])

  if (!def) return null
  return (
    <div className="viz-root not-prose" role="group" aria-label={def.title}>
      <p className="viz-title">{def.title}</p>
      {def.sub && <p className="viz-sub">{def.sub}</p>}
      <div ref={canvasRef} className="viz-canvas" />
      <div ref={controlsRef} className="viz-controls">
        {controlsFor(id)}
      </div>
    </div>
  )
}
