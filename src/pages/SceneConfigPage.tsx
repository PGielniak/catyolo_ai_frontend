import { useEffect, useState } from 'react'
import type { Scene, NormRect, CatyoloAction, Page } from '../types'
import { api } from '../api'
import { sceneService } from '../services/sceneService'
import { actionService } from '../services/actionService'
import ZoneCanvas from '../components/ZoneCanvas'

interface Props {
  scene?: Scene
  navigate: (p: Page) => void
}

export default function SceneConfigPage({ scene: initialScene, navigate }: Props) {
  const [name, setName] = useState(initialScene?.name ?? '')
  const [cameraHost, setCameraHost] = useState(initialScene?.cameraHost ?? '')
  const [cameraPort, setCameraPort] = useState(initialScene?.cameraPort ?? '')
  const [cameraUsername, setCameraUsername] = useState(initialScene?.cameraUsername ?? '')
  const [cameraPassword, setCameraPassword] = useState(initialScene?.cameraPassword ?? '')
  const [showPassword, setShowPassword] = useState(false)
  const [rects, setRects] = useState<NormRect[]>(initialScene?.rects ?? [])
  const [actionIds, setActionIds] = useState<string[]>(initialScene?.actionIds ?? [])
  const [vlmPrompt, setVlmPrompt] = useState(initialScene?.vlmPrompt ?? '')
  const [imageBase64, setImageBase64] = useState<string | undefined>(initialScene?.imageBase64)
  const [imageWidth, setImageWidth] = useState<number>(initialScene?.imageWidth ?? 0)
  const [imageHeight, setImageHeight] = useState<number>(initialScene?.imageHeight ?? 0)
  const [loadingImage, setLoadingImage] = useState(false)
  const [imageError, setImageError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [availableActions, setAvailableActions] = useState<CatyoloAction[]>([])
  const [showActionPicker, setShowActionPicker] = useState(false)

  useEffect(() => {
    actionService.loadAll().then((actions) => {
      setAvailableActions(actions)
      setActionIds((ids) => ids.filter((id) => actions.some((a) => a.id === id)))
    })
  }, [])

  async function getImage() {
    setLoadingImage(true)
    setImageError(null)
    try {
      const result = await api.get<{ image: string }>('/frame/', {
        camera_ip: cameraHost.trim(),
        camera_port: cameraPort.trim(),
        ...(cameraUsername.trim() && { camera_username: cameraUsername.trim() }),
        ...(cameraPassword.trim() && { camera_password: cameraPassword.trim() }),
      })
      const b64 = result.image
      // Show the image immediately; resolve dimensions in parallel
      setImageBase64(b64)
      try {
        const dims = await getImageDimensions(b64)
        setImageWidth(dims.w)
        setImageHeight(dims.h)
      } catch {
        // Fall back to defaults so zone drawing still works
        setImageWidth(1920)
        setImageHeight(1080)
      }
    } catch (err) {
      setImageError(`Could not get frame: ${err instanceof Error ? err.message : String(err)}`)
      console.error(err)
    } finally {
      setLoadingImage(false)
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setSaveError(null)
    setSaving(true)
    try {
      await sceneService.upsert({
        id: initialScene?.id ?? '',
        name: name.trim(),
        cameraHost: cameraHost.trim(),
        cameraPort: cameraPort.trim(),
        cameraUsername: cameraUsername.trim() || undefined,
        cameraPassword: cameraPassword.trim() || undefined,
        rects,
        actionIds,
        vlmPrompt: vlmPrompt.trim() || undefined,
        imageBase64,
        imageWidth: imageWidth || undefined,
        imageHeight: imageHeight || undefined,
      })
      navigate({ name: 'home' })
    } catch (err) {
      setSaveError(`Save failed: ${String(err)}`)
    } finally {
      setSaving(false)
    }
  }

  const canGetImage = cameraHost.trim() && cameraPort.trim()

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b px-4 py-3 flex items-center gap-3">
        <button
          onClick={() => navigate({ name: 'home' })}
          className="text-gray-500 hover:text-gray-800"
        >
          ←
        </button>
        <h1 className="text-lg font-bold flex-1">
          {initialScene ? 'Edit Scene' : 'New Scene'}
        </h1>
        <button
          onClick={save}
          disabled={saving}
          className="bg-blue-600 text-white text-sm font-medium px-4 py-1.5 rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save'}
        </button>
      </header>

      <form onSubmit={save} className="flex flex-col flex-1 overflow-hidden">
        {/* Config panel */}
        <div className="p-4 space-y-3 bg-white border-b">
          <input
            className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Scene Name (optional)"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <div className="flex gap-2">
            <input
              className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Camera IP Address"
              value={cameraHost}
              onChange={(e) => setCameraHost(e.target.value)}
              required
            />
            <input
              className="w-24 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Port"
              type="number"
              min={1}
              max={65535}
              value={cameraPort}
              onChange={(e) => setCameraPort(e.target.value)}
              required
            />
          </div>
          <div className="flex gap-2">
            <input
              className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Username (optional)"
              value={cameraUsername}
              onChange={(e) => setCameraUsername(e.target.value)}
              autoComplete="username"
            />
            <div className="flex-1 relative">
              <input
                className="w-full border rounded-lg px-3 py-2 pr-9 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Password (optional)"
                type={showPassword ? 'text' : 'password'}
                value={cameraPassword}
                onChange={(e) => setCameraPassword(e.target.value)}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-sm"
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={getImage}
            disabled={loadingImage || !canGetImage}
            className="w-full border rounded-lg px-3 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
          >
            {loadingImage ? 'Loading image…' : '📷 Get Image'}
          </button>

          {imageError && (
            <p className="text-red-600 text-sm font-medium bg-red-50 border border-red-200 rounded p-2">{imageError}</p>
          )}
          {imageBase64 && (
            <p className="text-green-600 text-xs">Image data received ({Math.round(imageBase64.length / 1024)} KB)</p>
          )}

          {/* VLM Prompt */}
          <div>
            <label className="text-sm font-medium block mb-1">VLM Prompt</label>
            <textarea
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
              placeholder="Is the {class} attacking a plant? Answer with Yes or No only"
              value={vlmPrompt}
              onChange={(e) => setVlmPrompt(e.target.value)}
              rows={2}
            />
            <p className="text-xs text-gray-500 mt-1">Use {`{class}`} as placeholder for detected entity</p>
          </div>

          {/* Attached actions */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium">⚡ Actions</span>
              <button
                type="button"
                onClick={() => setShowActionPicker(true)}
                className="text-xs text-blue-600 hover:underline"
              >
                + Attach
              </button>
            </div>
            {actionIds.length === 0 ? (
              <p className="text-xs text-gray-400">No actions attached.</p>
            ) : (
              <div className="flex flex-wrap gap-1">
                {actionIds.map((id) => {
                  const a = availableActions.find((x) => x.id === id)
                  if (!a) return null
                  return (
                    <span
                      key={id}
                      className="inline-flex items-center gap-1 bg-blue-50 text-blue-800 text-xs px-2 py-0.5 rounded-full"
                    >
                      {a.name}
                      <button
                        type="button"
                        onClick={() => setActionIds((ids) => ids.filter((x) => x !== id))}
                        className="text-blue-400 hover:text-blue-700"
                      >
                        ×
                      </button>
                    </span>
                  )
                })}
              </div>
            )}
          </div>

          {saveError && <p className="text-red-600 text-xs">{saveError}</p>}
        </div>

        {/* Canvas area */}
        <div className="flex-1 overflow-hidden p-2 flex flex-col">
          {imageBase64 ? (
            <ZoneCanvas
              imageBase64={imageBase64}
              imageWidth={imageWidth}
              imageHeight={imageHeight}
              rects={rects}
              onChange={setRects}
            />
          ) : (
            <div className="h-full flex items-center justify-center text-gray-400 text-center">
              <div>
                <div className="text-4xl mb-3">👆</div>
                <p className="text-sm">Fill in camera details and tap "Get Image" to load a frame.</p>
              </div>
            </div>
          )}
        </div>
      </form>

      {/* Action picker modal */}
      {showActionPicker && (
        <ActionPickerModal
          available={availableActions}
          selected={actionIds}
          onConfirm={(ids) => { setActionIds(ids); setShowActionPicker(false) }}
          onCancel={() => setShowActionPicker(false)}
        />
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────

interface ActionPickerProps {
  available: CatyoloAction[]
  selected: string[]
  onConfirm: (ids: string[]) => void
  onCancel: () => void
}

function ActionPickerModal({ available, selected: initial, onConfirm, onCancel }: ActionPickerProps) {
  const [sel, setSel] = useState(new Set(initial))

  function toggle(id: string) {
    setSel((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6">
        <h2 className="font-bold text-lg mb-4">Attach Actions</h2>
        {available.length === 0 ? (
          <p className="text-gray-500 text-sm mb-5">
            No actions defined yet. Add some in Settings → Configure Actions.
          </p>
        ) : (
          <div className="space-y-2 mb-5 max-h-64 overflow-y-auto">
            {available.map((a) => (
              <label key={a.id} className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sel.has(a.id)}
                  onChange={() => toggle(a.id)}
                  className="w-4 h-4 accent-blue-600"
                />
                <div>
                  <p className="text-sm font-medium">{a.name}</p>
                  <p className="text-xs text-gray-500">{a.type}</p>
                </div>
              </label>
            ))}
          </div>
        )}
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 border rounded-lg py-2 hover:bg-gray-50">
            Cancel
          </button>
          <button
            onClick={() => onConfirm(Array.from(sel))}
            className="flex-1 bg-blue-600 text-white rounded-lg py-2 hover:bg-blue-700"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getImageDimensions(base64: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight })
    img.onerror = reject
    img.src = `data:image/jpeg;base64,${base64}`
  })
}
