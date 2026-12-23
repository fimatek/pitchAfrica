/**
 * Envoi de SMS via Africa's Talking — partagé entre le hook Auth `send-sms`
 * et les notifications transactionnelles (paiement confirmé, live imminent…).
 */

const AT_API_KEY = Deno.env.get('AT_API_KEY') ?? ''
const AT_USERNAME = Deno.env.get('AT_USERNAME') ?? ''
const AT_SENDER_ID = Deno.env.get('AT_SENDER_ID') ?? ''

export interface SendSmsResult {
  ok: boolean
  detail?: string
}

export async function sendSms(phone: string, message: string): Promise<SendSmsResult> {
  if (!AT_API_KEY || !AT_USERNAME) {
    return { ok: false, detail: 'Africa\'s Talking non configuré (AT_API_KEY / AT_USERNAME)' }
  }

  const to = phone.startsWith('+') ? phone : `+${phone}`
  const body = new URLSearchParams({ username: AT_USERNAME, to, message })
  if (AT_SENDER_ID) body.set('from', AT_SENDER_ID)

  const endpoint =
    AT_USERNAME.trim().toLowerCase() === 'sandbox'
      ? 'https://api.sandbox.africastalking.com/version1/messaging'
      : 'https://api.africastalking.com/version1/messaging'

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      apiKey: AT_API_KEY,
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body,
  })

  if (!response.ok) {
    return { ok: false, detail: await response.text() }
  }

  const result = await response.json()
  const recipient = result?.SMSMessageData?.Recipients?.[0]
  if (recipient && recipient.statusCode >= 400) {
    return { ok: false, detail: recipient.status }
  }
  return { ok: true }
}
