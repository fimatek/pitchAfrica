/**
 * Résout l'identifiant de compte Cloudflare Stream.
 *
 * `CF_ACCOUNT_ID` doit être l'ID hexadécimal du compte (32 caractères),
 * pas son nom. Si le secret contient un nom, on cherche le compte où
 * Stream est réellement activé.
 */

export interface CloudflareAccount {
  id: string
  name?: string
}

const ACCOUNT_ID = /^[a-f0-9]{32}$/i

export function isCloudflareAccountId(value: string): boolean {
  return ACCOUNT_ID.test(value.trim())
}

async function listAccounts(token: string): Promise<{
  accounts: CloudflareAccount[]
  error?: string
}> {
  const response = await fetch('https://api.cloudflare.com/client/v4/accounts', {
    headers: { Authorization: `Bearer ${token}` },
  })
  const body = await response.json().catch(() => null)
  if (!response.ok || body?.success === false) {
    return {
      accounts: [],
      error: cloudflareErrorMessage(body) || `HTTP ${response.status}`,
    }
  }
  return { accounts: (body?.result ?? []) as CloudflareAccount[] }
}

async function streamStatus(
  token: string,
  accountId: string,
): Promise<'enabled' | 'disabled' | 'unauthorized'> {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/stream?limit=1`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  const body = await response.json().catch(() => null)
  if (response.ok && body?.success) return 'enabled'
  const text = JSON.stringify(body ?? {})
  if (/not enabled/i.test(text)) return 'disabled'
  return 'unauthorized'
}

export async function resolveCloudflareAccountId(
  token: string,
  configured: string,
): Promise<{ id?: string; error?: string }> {
  const raw = configured.trim()
  if (!token) return { error: 'Token Cloudflare manquant.' }

  const candidates: string[] = []
  if (isCloudflareAccountId(raw)) candidates.push(raw)

  const listed = await listAccounts(token)
  for (const account of listed.accounts) {
    if (account.id && !candidates.includes(account.id)) candidates.push(account.id)
  }

  if (candidates.length === 0) {
    return {
      error:
        `CF_ACCOUNT_ID « ${raw || 'vide'} » n’est pas un identifiant de compte Cloudflare. ` +
        (listed.error
          ? `Impossible de lister les comptes : ${listed.error}`
          : 'Aucun compte n’est accessible avec ce token.'),
    }
  }

  const disabled: string[] = []
  const unauthorized: string[] = []
  for (const accountId of candidates) {
    const status = await streamStatus(token, accountId)
    if (status === 'enabled') return { id: accountId }
    if (status === 'disabled') disabled.push(accountId)
    else unauthorized.push(accountId)
  }

  // Un token Stream Edit peut refuser GET /stream tout en autorisant direct_upload.
  if (unauthorized.length > 0 && disabled.length === 0) {
    return { id: unauthorized[0] }
  }

  if (disabled.length > 0) {
    return {
      error:
        'Cloudflare Stream n’est pas activé sur le compte accessible avec ce token. ' +
        'Ouvrez dash.cloudflare.com → Stream, activez Stream, puis créez un API token avec la permission Account → Stream → Edit.',
    }
  }

  return {
    error:
      'Le token Cloudflare n’a pas la permission Stream. ' +
      'Créez un API token avec Account → Stream → Edit, puis mettez à jour le secret CF_STREAM_TOKEN.',
  }
}

export function cloudflareErrorMessage(result: {
  errors?: Array<{ message?: string }>
  messages?: Array<{ message?: string }>
} | null): string {
  const error = result?.errors?.[0]?.message
  const detail = result?.messages?.[0]?.message
  if (error && detail && error !== detail) return `${error} ${detail}`
  return error ?? detail ?? 'Réponse Cloudflare invalide.'
}
