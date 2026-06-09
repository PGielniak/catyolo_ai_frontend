// ── Scene ─────────────────────────────────────────────────────────────────────

export type EntityClass = 'person' | 'cat'

export interface NormRect {
  x1: number
  y1: number
  x2: number
  y2: number
  classes: EntityClass[]
  prompt?: string
  depthEnabled?: boolean
  depthMargin?: number
  actionIds?: string[]
}

export interface Scene {
  id: string
  name: string
  cameraHost: string
  cameraPort: string
  cameraUsername?: string
  cameraPassword?: string
  rects: NormRect[]
  scenePrompt?: string
  scenePromptInterval?: number
  scenePromptActionIds?: string[]
  imageBase64?: string
  imageWidth?: number
  imageHeight?: number
}

// ── Action ────────────────────────────────────────────────────────────────────

export type ActionType = 'inApp' | 'telegram' | 'webhook' | 'presenceNotification'

export const ACTION_TYPE_LABELS: Record<ActionType, string> = {
  inApp: 'In-App Notification',
  telegram: 'Telegram Notification',
  webhook: 'Webhook',
  presenceNotification: 'Presence Notification',
}

export type WebhookAuthType = 'none' | 'basicAuth' | 'apiKey' | 'oauth2'

export const WEBHOOK_AUTH_LABELS: Record<WebhookAuthType, string> = {
  none: 'No Authentication',
  basicAuth: 'Basic Auth',
  apiKey: 'API Key',
  oauth2: 'OAuth 2.0',
}

export interface PresenceCountRule {
  entityClass: EntityClass
  count: number
}

export interface CatyoloAction {
  id: string
  name: string
  type: ActionType
  // in-app
  message?: string
  // telegram
  telegramBotToken?: string
  telegramChatId?: string
  telegramMessageTemplate?: string
  // webhook
  webhookUrl?: string
  webhookAuthType?: WebhookAuthType
  webhookUsername?: string
  webhookPassword?: string
  webhookApiKey?: string
  webhookClientId?: string
  webhookClientSecret?: string
  webhookTokenEndpoint?: string
  // presence
  presenceActionIds?: string[]
  presenceCountRules?: PresenceCountRule[]
}

// ── Navigation ────────────────────────────────────────────────────────────────

export type Page =
  | { name: 'setup' }
  | { name: 'home' }
  | { name: 'sceneConfig'; scene?: Scene }
  | { name: 'actions' }
  | { name: 'settings' }
