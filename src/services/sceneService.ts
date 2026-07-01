import { api } from '../api'
import type { Scene, NormRect, EntityClass } from '../types'

async function getImageDimensions(base64: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight })
    img.onerror = reject
    img.src = `data:image/jpeg;base64,${base64}`
  })
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function fromApiResponse(json: any): Promise<Scene> {
  const imageBase64: string | undefined = json['image']?.['image']
  const rawZones: any[] = json['red_zones'] ?? []

  let imgW = 0
  let imgH = 0
  if (imageBase64) {
    try {
      const dims = await getImageDimensions(imageBase64)
      imgW = dims.w
      imgH = dims.h
    } catch {
      // image decode failed — keep dimensions at 0
    }
  }

  const rects: NormRect[] =
    imgW > 0 && imgH > 0
      ? rawZones.map((z: any) => ({
          x1: z.x / imgW,
          y1: z.y / imgH,
          x2: (z.x + z.width) / imgW,
          y2: (z.y + z.height) / imgH,
          classes: (z.forbidden_classes ?? []) as EntityClass[],
          prompt: z.vlm_prompt ?? undefined,
          vlmDecidesTrigger: z.vlm_decides_trigger ?? undefined,
          depthEnabled: z.depth_enabled ?? undefined,
          depthMargin: z.depth_margin ?? undefined,
          actionIds: z.action_ids ?? undefined,
        }))
      : []

  return {
    id: json['scene_id'] ?? '',
    name: json['scene_name'] ?? '',
    cameraHost: json['camera_ip_address'] ?? '',
    cameraPort: json['camera_port']?.toString() ?? '',
    cameraUsername: json['camera_username'] ?? undefined,
    cameraPassword: json['camera_password'] ?? undefined,
    rects,
    scenePrompt: json['scene_prompt'] ?? undefined,
    scenePromptInterval: json['scene_prompt_interval'] ?? undefined,
    scenePromptActionIds: json['scene_prompt_action_ids'] ?? undefined,
    globalDetectionEnabled: json['global_detection_enabled'] ?? undefined,
    globalDetectionClasses: (json['global_detection_classes'] ?? []) as EntityClass[],
    globalDetectionActionIds: json['global_detection_action_ids'] ?? undefined,
    globalDetectionCooldownSeconds: json['global_detection_cooldown_seconds'] ?? undefined,
    imageBase64,
    imageWidth: imgW > 0 ? imgW : undefined,
    imageHeight: imgH > 0 ? imgH : undefined,
  }
}

async function toApiRequest(scene: Scene): Promise<Record<string, unknown>> {
  const b64 = scene.imageBase64 ?? ''
  let w = 0
  let h = 0
  if (b64) {
    try {
      const dims = await getImageDimensions(b64)
      w = dims.w
      h = dims.h
    } catch {
      //
    }
  }

  const redZones =
    w > 0 && h > 0
      ? scene.rects.map((r) => {
          const x1 = Math.min(r.x1, r.x2)
          const y1 = Math.min(r.y1, r.y2)
          const x2 = Math.max(r.x1, r.x2)
          const y2 = Math.max(r.y1, r.y2)
          return {
            x: Math.round(x1 * w),
            y: Math.round(y1 * h),
            width: Math.round((x2 - x1) * w),
            height: Math.round((y2 - y1) * h),
            forbidden_classes: r.classes,
            vlm_prompt: r.prompt?.trim() || null,
            vlm_decides_trigger: r.vlmDecidesTrigger ?? null,
            depth_enabled: r.depthEnabled ?? null,
            depth_margin: r.depthMargin ?? null,
            action_ids: r.actionIds?.length ? r.actionIds : null,
          }
        })
      : []

  return {
    scene_name: scene.name,
    camera_ip_address: scene.cameraHost,
    camera_port: parseInt(scene.cameraPort, 10),
    camera_username: scene.cameraUsername || null,
    camera_password: scene.cameraPassword || null,
    image: { image: b64 },
    red_zones: redZones,
    scene_prompt: scene.scenePrompt?.trim() || null,
    scene_prompt_interval: scene.scenePromptInterval ?? null,
    scene_prompt_action_ids: scene.scenePromptActionIds?.length ? scene.scenePromptActionIds : null,
    global_detection_enabled: scene.globalDetectionEnabled ?? false,
    global_detection_classes: scene.globalDetectionClasses?.length ? scene.globalDetectionClasses : null,
    global_detection_action_ids: scene.globalDetectionActionIds?.length ? scene.globalDetectionActionIds : null,
    global_detection_cooldown_seconds: scene.globalDetectionCooldownSeconds ?? null,
  }
}

export const sceneService = {
  async loadAll(): Promise<Scene[]> {
    const data = await api.get<any[]>('/scene/')
    return Promise.all(data.map(fromApiResponse))
  },

  async upsert(scene: Scene): Promise<Scene> {
    const body = await toApiRequest(scene)
    if (!scene.id) {
      const result = await api.post<any>('/scene/create', body)
      return fromApiResponse(result)
    } else {
      const result = await api.patch<any>(`/scene/update/${scene.id}`, body)
      return fromApiResponse(result)
    }
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/scene/delete/${id}`)
  },

  async analyze(id: string): Promise<string> {
    const result = await api.get<{ message: string }>(`/scene/analyze/${id}`)
    return result.message
  },
}
