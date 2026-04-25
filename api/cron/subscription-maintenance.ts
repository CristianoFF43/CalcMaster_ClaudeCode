export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') {
    res.status(405).json({ ok: false, error: 'method_not_allowed' })
    return
  }

  const expectedCronSecret = process.env.CRON_SECRET ?? ''
  const authHeader = String(req.headers?.authorization ?? '')
  const incomingSecret = authHeader.replace(/^Bearer\s+/i, '').trim()

  if (!expectedCronSecret || incomingSecret !== expectedCronSecret) {
    res.status(401).json({ ok: false, error: 'unauthorized' })
    return
  }

  const supabaseUrl = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? ''
  const maintenanceSecret = process.env.SUBSCRIPTION_MAINTENANCE_SECRET ?? ''

  if (!supabaseUrl || !maintenanceSecret) {
    res.status(500).json({ ok: false, error: 'missing_env' })
    return
  }

  const response = await fetch(`${supabaseUrl}/functions/v1/subscription-maintenance`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${maintenanceSecret}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ source: 'vercel-cron' }),
  })

  const text = await response.text()
  let payload: unknown = text
  try {
    payload = JSON.parse(text)
  } catch {
    payload = text
  }

  res.status(response.status).json(payload)
}
