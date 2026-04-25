export interface RuntimeConfig {
  skipAuth: boolean
  backendHost: string
  backendPort?: string
}

let _config: RuntimeConfig | null = null

export async function loadConfig(): Promise<RuntimeConfig> {
  if (_config) return _config

  try {
    const res = await fetch('/config.json', { cache: 'no-store' })
    if (res.ok) {
      const json = await res.json() as Partial<RuntimeConfig>
      _config = {
        skipAuth: json.skipAuth ?? (import.meta.env.VITE_SKIP_AUTH === 'true'),
        backendHost: json.backendHost ?? window.location.hostname,
        backendPort: json.backendPort,
      }
      return _config
    }
  } catch {
    // no config.json in dev — fall through to defaults
  }

  _config = {
    skipAuth: import.meta.env.VITE_SKIP_AUTH === 'true',
    backendHost: window.location.hostname,
  }
  return _config
}

// Synchronous accessor after loadConfig() has been called
export function getConfig(): RuntimeConfig {
  return _config ?? {
    skipAuth: import.meta.env.VITE_SKIP_AUTH === 'true',
    backendHost: window.location.hostname,
  }
}
