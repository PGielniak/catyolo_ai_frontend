import { useEffect, useState } from 'react'
import type { CatyoloAction, ActionType, WebhookAuthType, Page, EntityClass, PresenceCountRule } from '../types'
import { ACTION_TYPE_LABELS, WEBHOOK_AUTH_LABELS } from '../types'
import { actionService } from '../services/actionService'

interface Props {
  navigate: (p: Page) => void
}

export default function ActionsPage({ navigate }: Props) {
  const [actions, setActions] = useState<CatyoloAction[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<CatyoloAction | null | undefined>(undefined)
  // undefined = not open, null = new, CatyoloAction = edit

  async function load() {
    setLoading(true)
    setActions(await actionService.loadAll())
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  async function handleDelete(action: CatyoloAction) {
    if (!confirm(`Delete "${action.name}"? Any scenes that reference it will retain the stale ID.`)) return
    await actionService.delete(action.id)
    load()
  }

  async function handleSave(action: CatyoloAction) {
    await actionService.upsert(action)
    setEditing(undefined)
    load()
  }

  function iconForType(type: ActionType) {
    const icons: Record<ActionType, string> = {
      inApp: '🔔',
      telegram: '✈️',
      webhook: '🔗',
      presenceNotification: '👥',
    }
    return icons[type]
  }

  function subtitleForAction(a: CatyoloAction) {
    switch (a.type) {
      case 'inApp': return a.message ?? a.type
      case 'telegram': return `Chat: ${a.telegramChatId ?? '—'}`
      case 'webhook': return `${a.webhookUrl ?? '—'} · ${a.webhookAuthType ?? 'none'}`
      case 'presenceNotification':
        return `${a.presenceCountRules?.length ?? 0} rule(s) · ${a.presenceActionIds?.length ?? 0} action(s)`
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate({ name: 'settings' })} className="text-gray-500 hover:text-gray-800">←</button>
        <h1 className="text-lg font-bold flex-1">Configure Actions</h1>
        <button
          onClick={() => setEditing(null)}
          className="bg-blue-600 text-white text-sm font-medium px-4 py-1.5 rounded-lg hover:bg-blue-700"
        >
          + Add
        </button>
      </header>

      <main className="max-w-2xl mx-auto p-4">
        {loading ? (
          <div className="flex justify-center py-20 text-gray-400">Loading…</div>
        ) : actions.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <div className="text-5xl mb-4">🔔</div>
            <p className="mb-6">No actions defined yet.</p>
            <button onClick={() => setEditing(null)} className="btn-primary">+ Add Action</button>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm divide-y overflow-hidden">
            {actions.map((a) => (
              <div key={a.id} className="flex items-center gap-3 px-4 py-3">
                <span className="text-xl">{iconForType(a.type)}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium">{a.name}</p>
                  <p className="text-sm text-gray-500 truncate">
                    {ACTION_TYPE_LABELS[a.type]} · {subtitleForAction(a)}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => setEditing(a)} className="p-1.5 rounded hover:bg-gray-100 text-gray-600">✏️</button>
                  <button onClick={() => handleDelete(a)} className="p-1.5 rounded hover:bg-gray-100 text-red-500">🗑️</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {editing !== undefined && (
        <ActionDialog
          existing={editing}
          availableActions={actions.filter((a) => a.id !== editing?.id)}
          onSave={handleSave}
          onCancel={() => setEditing(undefined)}
        />
      )}
    </div>
  )
}

// ── Action Dialog ─────────────────────────────────────────────────────────────

interface DialogProps {
  existing: CatyoloAction | null
  availableActions: CatyoloAction[]
  onSave: (a: CatyoloAction) => void
  onCancel: () => void
}

const ENTITY_CLASSES: EntityClass[] = ['human', 'child', 'cat']
const ENTITY_LABELS: Record<EntityClass, string> = { human: 'Human', child: 'Child', cat: 'Cat' }

function ActionDialog({ existing, availableActions, onSave, onCancel }: DialogProps) {
  const [name, setName] = useState(existing?.name ?? '')
  const [type, setType] = useState<ActionType>(existing?.type ?? 'inApp')
  const [message, setMessage] = useState(existing?.message ?? '')
  // Telegram
  const [tgToken, setTgToken] = useState(existing?.telegramBotToken ?? '')
  const [tgChat, setTgChat] = useState(existing?.telegramChatId ?? '')
  const [tgTemplate, setTgTemplate] = useState(existing?.telegramMessageTemplate ?? '')
  // Webhook
  const [whUrl, setWhUrl] = useState(existing?.webhookUrl ?? '')
  const [whAuth, setWhAuth] = useState<WebhookAuthType>(existing?.webhookAuthType ?? 'none')
  const [whUser, setWhUser] = useState(existing?.webhookUsername ?? '')
  const [whPass, setWhPass] = useState(existing?.webhookPassword ?? '')
  const [whApiKey, setWhApiKey] = useState(existing?.webhookApiKey ?? '')
  const [whClientId, setWhClientId] = useState(existing?.webhookClientId ?? '')
  const [whClientSecret, setWhClientSecret] = useState(existing?.webhookClientSecret ?? '')
  const [whTokenEndpoint, setWhTokenEndpoint] = useState(existing?.webhookTokenEndpoint ?? '')
  // Presence
  const [presenceActionIds, setPresenceActionIds] = useState<string[]>(existing?.presenceActionIds ?? [])
  const [rules, setRules] = useState<PresenceCountRule[]>(existing?.presenceCountRules ?? [])
  // Visibility toggles
  const [showTgToken, setShowTgToken] = useState(false)
  const [showPass, setShowPass] = useState(false)
  const [showApiKey, setShowApiKey] = useState(false)
  const [showSecret, setShowSecret] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) { setError('Name is required'); return }
    if (type === 'telegram' && !tgToken.trim()) { setError('Bot token is required'); return }
    if (type === 'telegram' && !tgChat.trim()) { setError('Chat ID is required'); return }
    if (type === 'webhook' && !whUrl.trim()) { setError('Webhook URL is required'); return }

    const action: CatyoloAction = {
      id: existing?.id ?? '',
      name: name.trim(),
      type,
      ...(type === 'inApp' && message ? { message } : {}),
      ...(type === 'telegram' ? {
        telegramBotToken: tgToken.trim() || undefined,
        telegramChatId: tgChat.trim() || undefined,
        telegramMessageTemplate: tgTemplate.trim() || undefined,
      } : {}),
      ...(type === 'webhook' ? {
        webhookUrl: whUrl.trim() || undefined,
        webhookAuthType: whAuth,
        ...(whAuth === 'basicAuth' ? { webhookUsername: whUser.trim() || undefined, webhookPassword: whPass.trim() || undefined } : {}),
        ...(whAuth === 'apiKey' ? { webhookApiKey: whApiKey.trim() || undefined } : {}),
        ...(whAuth === 'oauth2' ? { webhookClientId: whClientId.trim() || undefined, webhookClientSecret: whClientSecret.trim() || undefined, webhookTokenEndpoint: whTokenEndpoint.trim() || undefined } : {}),
      } : {}),
      ...(type === 'presenceNotification' ? {
        presenceActionIds,
        presenceCountRules: rules,
      } : {}),
    }
    onSave(action)
  }

  function addRule() {
    setRules((r) => [...r, { entityClass: 'human', count: 1 }])
  }

  function removeRule(i: number) {
    setRules((r) => r.filter((_, idx) => idx !== i))
  }

  function updateRule(i: number, patch: Partial<PresenceCountRule>) {
    setRules((r) => r.map((rule, idx) => idx === i ? { ...rule, ...patch } : rule))
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] flex flex-col">
        <div className="p-6 pb-0">
          <h2 className="font-bold text-lg mb-4">{existing ? 'Edit Action' : 'New Action'}</h2>
        </div>

        <form onSubmit={submit} className="overflow-y-auto px-6 pb-6 space-y-4 flex-1">
          <Field label="Action Name *">
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} required />
          </Field>

          <Field label="Type">
            <select className="field" value={type} onChange={(e) => setType(e.target.value as ActionType)}>
              {(Object.entries(ACTION_TYPE_LABELS) as [ActionType, string][]).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </Field>

          <hr />

          {type === 'inApp' && (
            <Field label="Notification Message (optional)">
              <textarea className="field" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} />
            </Field>
          )}

          {type === 'telegram' && (
            <>
              <Field label="Bot Token *">
                <SecretInput value={tgToken} onChange={setTgToken} show={showTgToken} onToggle={() => setShowTgToken((v) => !v)} />
              </Field>
              <Field label="Chat ID *">
                <input className="field" placeholder="-100123456789" value={tgChat} onChange={(e) => setTgChat(e.target.value)} />
              </Field>
              <Field label="Message Template (optional)">
                <textarea className="field" rows={2} placeholder="Alert: {{zone}} at {{time}}" value={tgTemplate} onChange={(e) => setTgTemplate(e.target.value)} />
              </Field>
            </>
          )}

          {type === 'webhook' && (
            <>
              <Field label="Webhook URL *">
                <input className="field" type="url" placeholder="https://example.com/hook" value={whUrl} onChange={(e) => setWhUrl(e.target.value)} />
              </Field>
              <Field label="Authentication Type">
                <select className="field" value={whAuth} onChange={(e) => setWhAuth(e.target.value as WebhookAuthType)}>
                  {(Object.entries(WEBHOOK_AUTH_LABELS) as [WebhookAuthType, string][]).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </Field>
              {whAuth === 'basicAuth' && (
                <>
                  <Field label="Username *">
                    <input className="field" value={whUser} onChange={(e) => setWhUser(e.target.value)} />
                  </Field>
                  <Field label="Password *">
                    <SecretInput value={whPass} onChange={setWhPass} show={showPass} onToggle={() => setShowPass((v) => !v)} />
                  </Field>
                </>
              )}
              {whAuth === 'apiKey' && (
                <Field label="API Key *">
                  <SecretInput value={whApiKey} onChange={setWhApiKey} show={showApiKey} onToggle={() => setShowApiKey((v) => !v)} />
                </Field>
              )}
              {whAuth === 'oauth2' && (
                <>
                  <Field label="Client ID *">
                    <input className="field" value={whClientId} onChange={(e) => setWhClientId(e.target.value)} />
                  </Field>
                  <Field label="Client Secret *">
                    <SecretInput value={whClientSecret} onChange={setWhClientSecret} show={showSecret} onToggle={() => setShowSecret((v) => !v)} />
                  </Field>
                  <Field label="Token Endpoint URL *">
                    <input className="field" type="url" value={whTokenEndpoint} onChange={(e) => setWhTokenEndpoint(e.target.value)} />
                  </Field>
                </>
              )}
            </>
          )}

          {type === 'presenceNotification' && (
            <>
              <div>
                <p className="text-sm font-medium mb-2">Trigger Actions</p>
                {availableActions.length === 0 ? (
                  <p className="text-sm text-gray-400">No other actions available.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {availableActions.map((a) => (
                      <label key={a.id} className="flex items-center gap-1.5 cursor-pointer text-sm">
                        <input
                          type="checkbox"
                          checked={presenceActionIds.includes(a.id)}
                          onChange={(e) => {
                            setPresenceActionIds((ids) =>
                              e.target.checked ? [...ids, a.id] : ids.filter((x) => x !== a.id)
                            )
                          }}
                          className="accent-blue-600"
                        />
                        {a.name}
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium">Count Rules</p>
                  <button type="button" onClick={addRule} className="text-xs text-blue-600 hover:underline">+ Add Rule</button>
                </div>
                {rules.length === 0 ? (
                  <p className="text-xs text-gray-400">No rules yet — action triggers on any detection.</p>
                ) : (
                  <div className="space-y-2">
                    {rules.map((rule, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <select
                          className="field flex-1 text-sm"
                          value={rule.entityClass}
                          onChange={(e) => updateRule(i, { entityClass: e.target.value as EntityClass })}
                        >
                          {ENTITY_CLASSES.map((c) => <option key={c} value={c}>{ENTITY_LABELS[c]}</option>)}
                        </select>
                        <span className="text-sm font-bold text-gray-500">&gt;</span>
                        <input
                          type="number"
                          min={1}
                          className="field w-20 text-sm"
                          value={rule.count}
                          onChange={(e) => updateRule(i, { count: parseInt(e.target.value, 10) || 1 })}
                        />
                        <button type="button" onClick={() => removeRule(i)} className="text-red-500 hover:text-red-700">✕</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {error && <p className="text-red-600 text-sm">{error}</p>}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onCancel} className="flex-1 border rounded-lg py-2 hover:bg-gray-50">Cancel</button>
            <button type="submit" className="flex-1 bg-blue-600 text-white rounded-lg py-2 hover:bg-blue-700 font-medium">Save</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Small helpers ─────────────────────────────────────────────────────────────

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1">{label}</label>
      {children}
    </div>
  )
}

interface SecretInputProps {
  value: string
  onChange: (v: string) => void
  show: boolean
  onToggle: () => void
}

function SecretInput({ value, onChange, show, onToggle }: SecretInputProps) {
  return (
    <div className="relative">
      <input
        className="field pr-10"
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <button
        type="button"
        onClick={onToggle}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
      >
        {show ? '🙈' : '👁️'}
      </button>
    </div>
  )
}
