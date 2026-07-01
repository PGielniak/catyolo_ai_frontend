import { useRef, useEffect, useState, useCallback } from 'react'
import type { NormRect, EntityClass, CatyoloAction } from '../types'

const ENTITY_LABELS: Record<EntityClass, string> = {
  person: 'Person',
  cat: 'Cat',
}
const ALL_CLASSES: EntityClass[] = ['person', 'cat']

interface ClassPickerProps {
  initial: EntityClass[]
  initialPrompt: string
  initialVlmDecidesTrigger: boolean
  initialDepthEnabled: boolean
  initialDepthMargin: number
  initialActionIds: string[]
  availableActions: CatyoloAction[]
  isNew: boolean
  onConfirm: (classes: EntityClass[], prompt: string, vlmDecidesTrigger: boolean, depthEnabled: boolean, depthMargin: number, actionIds: string[]) => void
  onCancel: () => void
}

function ClassPicker({ initial, initialPrompt, initialVlmDecidesTrigger, initialDepthEnabled, initialDepthMargin, initialActionIds, availableActions, isNew, onConfirm, onCancel }: ClassPickerProps) {
  const [selected, setSelected] = useState<Set<EntityClass>>(new Set(initial))
  const [prompt, setPrompt] = useState(initialPrompt)
  const [vlmDecidesTrigger, setVlmDecidesTrigger] = useState(initialVlmDecidesTrigger)
  const [depthEnabled, setDepthEnabled] = useState(initialDepthEnabled)
  const [depthMargin, setDepthMargin] = useState(initialDepthMargin)
  const [actionSel, setActionSel] = useState<Set<string>>(new Set(initialActionIds))

  function toggle(c: EntityClass) {
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(c) ? next.delete(c) : next.add(c)
      return next
    })
  }

  function toggleAction(id: string) {
    setActionSel((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl max-w-xs w-full p-6">
        <h2 className="font-bold text-base mb-1">
          {isNew ? 'New Zone' : 'Edit Zone'} — Restricted Entities
        </h2>
        <p className="text-sm text-gray-500 mb-4">
          Select which entities are NOT allowed in this zone:
        </p>
        <div className="space-y-2 mb-5">
          {ALL_CLASSES.map((c) => (
            <label key={c} className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={selected.has(c)}
                onChange={() => toggle(c)}
                className="w-4 h-4 accent-blue-600"
              />
              <span>{ENTITY_LABELS[c]}</span>
            </label>
          ))}
        </div>

        <div className="mb-5">
          <label className="text-sm font-medium block mb-1">VLM Prompt</label>
          <textarea
            className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
            placeholder="Is the {class} attacking a plant? Answer with Yes or No only"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={2}
          />
          <p className="text-xs text-gray-500 mt-1">
            Asked when a restricted entity enters this zone. Use {`{class}`} as placeholder for the detected entity.
          </p>
          <label className="flex items-center gap-3 cursor-pointer mt-3">
            <input
              type="checkbox"
              checked={vlmDecidesTrigger}
              onChange={(e) => setVlmDecidesTrigger(e.target.checked)}
              className="w-4 h-4 accent-blue-600"
            />
            <span className="text-sm">Only trigger when VLM answers Yes</span>
          </label>
          <p className="text-xs text-gray-500 mt-1">
            When unchecked, the action runs regardless of the VLM answer; the prompt and answer are still included in metadata.
          </p>
        </div>

        <div className="mb-5">
          <label className="flex items-center gap-3 cursor-pointer mb-3">
            <input
              type="checkbox"
              checked={depthEnabled}
              onChange={(e) => setDepthEnabled(e.target.checked)}
              className="w-4 h-4 accent-blue-600"
            />
            <span className="text-sm font-medium">Depth Gating</span>
          </label>
          {depthEnabled && (
            <div>
              <label className="text-sm font-medium block mb-1">Depth Margin</label>
              <input
                type="range"
                min="0.05"
                max="0.50"
                step="0.01"
                value={depthMargin}
                onChange={(e) => setDepthMargin(parseFloat(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-gray-500">
                <span>Strict (0.05)</span>
                <span>{depthMargin.toFixed(2)}</span>
                <span>Loose (0.50)</span>
              </div>
            </div>
          )}
          <p className="text-xs text-gray-500 mt-1">
            When enabled, VLM only fires if the detected object&apos;s depth matches the zone&apos;s reference depth.
          </p>
        </div>

        <div className="mb-5">
          <label className="text-sm font-medium block mb-1">Actions</label>
          {availableActions.length === 0 ? (
            <p className="text-xs text-gray-400">No actions defined. Add some in Settings.</p>
          ) : (
            <div className="space-y-1 max-h-24 overflow-y-auto">
              {availableActions.map((a) => (
                <label key={a.id} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={actionSel.has(a.id)}
                    onChange={() => toggleAction(a.id)}
                    className="w-3.5 h-3.5 accent-blue-600"
                  />
                  <span className="text-xs">{a.name}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 border rounded-lg py-2 hover:bg-gray-50">
            Cancel
          </button>
          <button
            onClick={() => onConfirm(Array.from(selected), prompt, vlmDecidesTrigger, depthEnabled, depthMargin, Array.from(actionSel))}
            className="flex-1 bg-blue-600 text-white rounded-lg py-2 hover:bg-blue-700"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────

interface Pending {
  type: 'new' | 'edit'
  index?: number
  a: { x: number; y: number }
  b: { x: number; y: number }
  initial: EntityClass[]
  initialPrompt: string
  initialVlmDecidesTrigger: boolean
  initialDepthEnabled: boolean
  initialDepthMargin: number
  initialActionIds: string[]
}

interface Props {
  imageBase64: string
  imageWidth: number
  imageHeight: number
  rects: NormRect[]
  onChange: (rects: NormRect[]) => void
  availableActions: CatyoloAction[]
}

function computeImageRect(canvasW: number, canvasH: number, imgW: number, imgH: number) {
  const scale = Math.min(canvasW / imgW, canvasH / imgH)
  const rw = imgW * scale
  const rh = imgH * scale
  return {
    left: (canvasW - rw) / 2,
    top: (canvasH - rh) / 2,
    width: rw,
    height: rh,
  }
}

export default function ZoneCanvas({ imageBase64, imageWidth, imageHeight, rects, onChange, availableActions }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [canvasSize, setCanvasSize] = useState({ w: 0, h: 0 })
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null)
  const [dragEnd, setDragEnd] = useState<{ x: number; y: number } | null>(null)
  const [pending, setPending] = useState<Pending | null>(null)
  const [redoStack, setRedoStack] = useState<NormRect[][]>([])

  // Observe container size
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver((entries) => {
      const e = entries[0]
      setCanvasSize({ w: e.contentRect.width, h: e.contentRect.height })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || canvasSize.w === 0) return
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, canvasSize.w, canvasSize.h)

    const ir = computeImageRect(canvasSize.w, canvasSize.h, imageWidth, imageHeight)

    function drawRect(x1: number, y1: number, x2: number, y2: number, label?: string) {
      const rx = ir.left + Math.min(x1, x2) * ir.width
      const ry = ir.top + Math.min(y1, y2) * ir.height
      const rw = Math.abs(x2 - x1) * ir.width
      const rh = Math.abs(y2 - y1) * ir.height

      ctx.fillStyle = 'rgba(220,38,38,0.14)'
      ctx.fillRect(rx, ry, rw, rh)
      ctx.strokeStyle = 'rgba(220,38,38,0.9)'
      ctx.lineWidth = 2
      ctx.strokeRect(rx, ry, rw, rh)

      if (label) {
        ctx.font = 'bold 11px sans-serif'
        const tw = ctx.measureText(label).width
        ctx.fillStyle = 'rgba(0,0,0,0.65)'
        ctx.beginPath()
        ctx.roundRect(rx + 3, ry + 3, tw + 8, 18, 3)
        ctx.fill()
        ctx.fillStyle = '#fff'
        ctx.fillText(label, rx + 7, ry + 15)
      }
    }

    for (const r of rects) {
      const label = r.classes.map((c) => ENTITY_LABELS[c]).join(' · ')
      drawRect(r.x1, r.y1, r.x2, r.y2, label || undefined)
    }

    if (dragStart && dragEnd) {
      drawRect(dragStart.x, dragStart.y, dragEnd.x, dragEnd.y)
    }
  }, [canvasSize, rects, dragStart, dragEnd, imageWidth, imageHeight])

  function toNorm(clientX: number, clientY: number) {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    const x = clientX - rect.left
    const y = clientY - rect.top
    const ir = computeImageRect(canvasSize.w, canvasSize.h, imageWidth, imageHeight)
    return {
      x: Math.max(0, Math.min(1, (x - ir.left) / ir.width)),
      y: Math.max(0, Math.min(1, (y - ir.top) / ir.height)),
    }
  }

  function findRectAt(nx: number, ny: number): number {
    const ir = computeImageRect(canvasSize.w, canvasSize.h, imageWidth, imageHeight)
    const px = ir.left + nx * ir.width
    const py = ir.top + ny * ir.height
    for (let i = rects.length - 1; i >= 0; i--) {
      const r = rects[i]
      const rx = ir.left + Math.min(r.x1, r.x2) * ir.width
      const ry = ir.top + Math.min(r.y1, r.y2) * ir.height
      const rw = Math.abs(r.x2 - r.x1) * ir.width
      const rh = Math.abs(r.y2 - r.y1) * ir.height
      if (px >= rx && px <= rx + rw && py >= ry && py <= ry + rh) return i
    }
    return -1
  }

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    const n = toNorm(e.clientX, e.clientY)
    setRedoStack([])
    setDragStart(n)
    setDragEnd(n)
  }, [canvasSize, imageWidth, imageHeight])

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragStart) return
    setDragEnd(toNorm(e.clientX, e.clientY))
  }, [dragStart, canvasSize, imageWidth, imageHeight])

  const onMouseUp = useCallback((e: React.MouseEvent) => {
    if (!dragStart) return
    const end = toNorm(e.clientX, e.clientY)
    setDragStart(null)
    setDragEnd(null)

    const ir = computeImageRect(canvasSize.w, canvasSize.h, imageWidth, imageHeight)
    const dx = (end.x - dragStart.x) * ir.width
    const dy = (end.y - dragStart.y) * ir.height
    const dist = Math.sqrt(dx * dx + dy * dy)

    if (dist < 10) {
      const idx = findRectAt(end.x, end.y)
      if (idx >= 0) {
        setPending({
          type: 'edit',
          index: idx,
          a: { x: rects[idx].x1, y: rects[idx].y1 },
          b: { x: rects[idx].x2, y: rects[idx].y2 },
          initial: [...rects[idx].classes],
          initialPrompt: rects[idx].prompt ?? '',
          initialVlmDecidesTrigger: rects[idx].vlmDecidesTrigger ?? false,
          initialDepthEnabled: rects[idx].depthEnabled ?? false,
          initialDepthMargin: rects[idx].depthMargin ?? 0.20,
          initialActionIds: rects[idx].actionIds ?? [],
        })
      }
    } else {
      setPending({ type: 'new', a: dragStart, b: end, initial: [], initialPrompt: '', initialVlmDecidesTrigger: false, initialDepthEnabled: false, initialDepthMargin: 0.20, initialActionIds: [] })
    }
  }, [dragStart, canvasSize, imageWidth, imageHeight, rects])

  // Touch equivalents
  function touchPos(e: React.TouchEvent) {
    return toNorm(e.touches[0].clientX, e.touches[0].clientY)
  }

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    const n = touchPos(e)
    setRedoStack([])
    setDragStart(n)
    setDragEnd(n)
  }, [canvasSize, imageWidth, imageHeight])

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault()
    if (!dragStart) return
    setDragEnd(touchPos(e))
  }, [dragStart, canvasSize, imageWidth, imageHeight])

  const onTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!dragStart || !dragEnd) return
    const ir = computeImageRect(canvasSize.w, canvasSize.h, imageWidth, imageHeight)
    const dx = (dragEnd.x - dragStart.x) * ir.width
    const dy = (dragEnd.y - dragStart.y) * ir.height
    const dist = Math.sqrt(dx * dx + dy * dy)
    const end = { ...dragEnd }
    setDragStart(null)
    setDragEnd(null)
    e.preventDefault()

    if (dist < 10) {
      const idx = findRectAt(end.x, end.y)
      if (idx >= 0) {
        setPending({
          type: 'edit',
          index: idx,
          a: { x: rects[idx].x1, y: rects[idx].y1 },
          b: { x: rects[idx].x2, y: rects[idx].y2 },
          initial: [...rects[idx].classes],
          initialPrompt: rects[idx].prompt ?? '',
          initialVlmDecidesTrigger: rects[idx].vlmDecidesTrigger ?? false,
          initialDepthEnabled: rects[idx].depthEnabled ?? false,
          initialDepthMargin: rects[idx].depthMargin ?? 0.20,
          initialActionIds: rects[idx].actionIds ?? [],
        })
      }
    } else {
      setPending({ type: 'new', a: dragStart, b: end, initial: [], initialPrompt: '', initialVlmDecidesTrigger: false, initialDepthEnabled: false, initialDepthMargin: 0.20, initialActionIds: [] })
    }
  }, [dragStart, dragEnd, canvasSize, imageWidth, imageHeight, rects])

  function handleClassConfirm(classes: EntityClass[], prompt: string, vlmDecidesTrigger: boolean, depthEnabled: boolean, depthMargin: number, actionIds: string[]) {
    if (!pending) return
    const trimmedPrompt = prompt.trim() || undefined
    const vlmTrigger = trimmedPrompt ? vlmDecidesTrigger : undefined
    const dz = depthEnabled ? { depthEnabled, depthMargin } : {}
    const actIds = actionIds.length ? { actionIds } : {}
    if (pending.type === 'new') {
      const newRect: NormRect = { x1: pending.a.x, y1: pending.a.y, x2: pending.b.x, y2: pending.b.y, classes, prompt: trimmedPrompt, vlmDecidesTrigger: vlmTrigger, ...dz, ...actIds }
      onChange([...rects, newRect])
      setRedoStack([])
    } else if (pending.type === 'edit' && pending.index !== undefined) {
      const updated = [...rects]
      updated[pending.index] = { ...updated[pending.index], classes, prompt: trimmedPrompt, vlmDecidesTrigger: vlmTrigger, ...dz, ...actIds }
      onChange(updated)
    }
    setPending(null)
  }

  function undo() {
    if (rects.length === 0) return
    setRedoStack((s) => [...s, rects])
    onChange(rects.slice(0, -1))
  }

  function redo() {
    if (redoStack.length === 0) return
    const last = redoStack[redoStack.length - 1]
    setRedoStack((s) => s.slice(0, -1))
    onChange(last)
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex gap-2 px-2 pb-1">
        <button onClick={undo} disabled={rects.length === 0} className="text-sm px-2 py-1 border rounded disabled:opacity-40 hover:bg-gray-50">
          ↩ Undo
        </button>
        <button onClick={redo} disabled={redoStack.length === 0} className="text-sm px-2 py-1 border rounded disabled:opacity-40 hover:bg-gray-50">
          ↪ Redo
        </button>
        <span className="text-xs text-gray-400 self-center ml-2">
          Draw a rectangle to create a zone · tap a zone to edit
        </span>
      </div>

      <div ref={containerRef} className="relative flex-1 overflow-hidden rounded-lg bg-black">
        <img
          src={`data:image/jpeg;base64,${imageBase64}`}
          alt="Camera frame"
          className="absolute inset-0 w-full h-full object-contain select-none"
          draggable={false}
        />
        <canvas
          ref={canvasRef}
          width={canvasSize.w}
          height={canvasSize.h}
          className="absolute inset-0 cursor-crosshair"
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          style={{ touchAction: 'none' }}
        />
      </div>

      {pending && (
        <ClassPicker
          initial={pending.initial}
          initialPrompt={pending.initialPrompt}
          initialVlmDecidesTrigger={pending.initialVlmDecidesTrigger}
          initialDepthEnabled={pending.initialDepthEnabled}
          initialDepthMargin={pending.initialDepthMargin}
          initialActionIds={pending.initialActionIds}
          availableActions={availableActions}
          isNew={pending.type === 'new'}
          onConfirm={handleClassConfirm}
          onCancel={() => setPending(null)}
        />
      )}
    </div>
  )
}
