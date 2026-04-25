import { api } from '../api'
import type { CatyoloAction, ActionType, WebhookAuthType, PresenceCountRule } from '../types'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function fromApiResponse(json: any): CatyoloAction {
  const config: any = json['action_config'] ?? {}
  const rules: PresenceCountRule[] | undefined = config.presenceCountRules
    ? config.presenceCountRules.map((r: any) => ({
        entityClass: r.entity_class,
        count: r.count,
      }))
    : undefined

  return {
    id: json['action_id'] ?? '',
    name: json['action_name'],
    type: (json['action_type'] ?? 'inApp') as ActionType,
    message: config.message,
    telegramBotToken: config.telegramBotToken,
    telegramChatId: config.telegramChatId,
    telegramMessageTemplate: config.telegramMessageTemplate,
    webhookUrl: config.webhookUrl,
    webhookAuthType: config.webhookAuthType as WebhookAuthType | undefined,
    webhookUsername: config.webhookUsername,
    webhookPassword: config.webhookPassword,
    webhookApiKey: config.webhookApiKey,
    webhookClientId: config.webhookClientId,
    webhookClientSecret: config.webhookClientSecret,
    webhookTokenEndpoint: config.webhookTokenEndpoint,
    presenceActionIds: config.presenceActionIds,
    presenceCountRules: rules,
  }
}

function toApiRequest(action: CatyoloAction): Record<string, unknown> {
  const config: Record<string, unknown> = {}

  if (action.type === 'inApp' && action.message) config.message = action.message
  if (action.type === 'telegram') {
    if (action.telegramBotToken) config.telegramBotToken = action.telegramBotToken
    if (action.telegramChatId) config.telegramChatId = action.telegramChatId
    if (action.telegramMessageTemplate) config.telegramMessageTemplate = action.telegramMessageTemplate
  }
  if (action.type === 'webhook') {
    if (action.webhookUrl) config.webhookUrl = action.webhookUrl
    if (action.webhookAuthType) config.webhookAuthType = action.webhookAuthType
    if (action.webhookUsername) config.webhookUsername = action.webhookUsername
    if (action.webhookPassword) config.webhookPassword = action.webhookPassword
    if (action.webhookApiKey) config.webhookApiKey = action.webhookApiKey
    if (action.webhookClientId) config.webhookClientId = action.webhookClientId
    if (action.webhookClientSecret) config.webhookClientSecret = action.webhookClientSecret
    if (action.webhookTokenEndpoint) config.webhookTokenEndpoint = action.webhookTokenEndpoint
  }
  if (action.type === 'presenceNotification') {
    config.presenceActionIds = action.presenceActionIds ?? []
    config.presenceCountRules = (action.presenceCountRules ?? []).map((r) => ({
      entity_class: r.entityClass,
      count: r.count,
    }))
  }

  return {
    action_name: action.name,
    action_type: action.type,
    ...(Object.keys(config).length ? { action_config: config } : {}),
  }
}

export const actionService = {
  async loadAll(): Promise<CatyoloAction[]> {
    const data = await api.get<any[]>('/action/')
    return data.map(fromApiResponse)
  },

  async upsert(action: CatyoloAction): Promise<CatyoloAction> {
    const body = toApiRequest(action)
    if (!action.id) {
      const result = await api.post<any>('/action/create', body)
      return fromApiResponse(result)
    } else {
      await api.patch(`/action/update/${action.id}`, body)
      return action
    }
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/action/delete/${id}`)
  },
}
