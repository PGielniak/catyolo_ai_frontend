// ── Scene ─────────────────────────────────────────────────────────────────────

export type EntityClass = 'person' | 'cat'

export interface Point {
  x: number
  y: number
}

export interface NormZone {
  points: Point[]
  classes: EntityClass[]
  prompt?: string
  vlmDecidesTrigger?: boolean
  depthEnabled?: boolean
  depthMargin?: number
  actionIds?: string[]
}

/** @deprecated Use NormZone instead */
export type NormRect = NormZone

export interface Scene {
  id: string
  name: string
  cameraHost: string
  cameraPort: string
  cameraUsername?: string
  cameraPassword?: string
  zones: NormZone[]
  /** @deprecated Use zones instead */
  rects?: NormZone[]
  scenePrompt?: string
  scenePromptInterval?: number
  scenePromptActionIds?: string[]
  globalDetectionEnabled?: boolean
  globalDetectionClasses?: EntityClass[]
  globalDetectionActionIds?: string[]
  globalDetectionCooldownSeconds?: number
  imageBase64?: string
  imageWidth?: number
  imageHeight?: number
}

// ── Action ────────────────────────────────────────────────────────────────────

export type ActionType = 'telegram' | 'webhook' | 'smbFileshare'

export const ACTION_TYPE_LABELS: Record<ActionType, string> = {
  telegram: 'Telegram Notification',
  webhook: 'Webhook',
  smbFileshare: 'SMB Fileshare Upload',
}

export type WebhookAuthType = 'none' | 'basicAuth' | 'apiKey' | 'oauth2'

export const WEBHOOK_AUTH_LABELS: Record<WebhookAuthType, string> = {
  none: 'No Authentication',
  basicAuth: 'Basic Auth',
  apiKey: 'API Key',
  oauth2: 'OAuth 2.0',
}

export interface CatyoloAction {
  id: string
  name: string
  type: ActionType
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
  // smb fileshare
  smbHost?: string
  smbPort?: number
  smbShare?: string
  smbFolder?: string
  smbUsername?: string
  smbPassword?: string
  smbDomain?: string
}

// ── Navigation ────────────────────────────────────────────────────────────────

export type Page =
  | { name: 'setup' }
  | { name: 'home' }
  | { name: 'sceneConfig'; scene?: Scene }
  | { name: 'actions' }
  | { name: 'depthTuning' }
  | { name: 'settings' }
