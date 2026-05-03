// ============================================================
// CORS helper compartilhado para Edge Functions administrativas.
//
// Restringe Access-Control-Allow-Origin à allowlist do app.
// Webhooks de pagamento (cakto-webhook, webhook-payment) NÃO devem
// usar este helper — eles precisam aceitar qualquer origem (chamados
// pelos provedores externos).
// ============================================================

const ALLOWED_ORIGINS = new Set<string>([
  'https://calc-master-claude-code.vercel.app',
  'https://calcmaster.vercel.app',
  // Adicione novos domínios de produção aqui:
  // 'https://app.calcmaster.com.br',
  'http://localhost:5173',
  'http://localhost:4173',
])

const BASE_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Max-Age': '86400',
  'Vary': 'Origin',
}

export function corsHeadersFor(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin') ?? ''
  // Se origin não for permitido, devolve string vazia → browser bloqueia.
  // Requisições server-to-server (sem Origin) ignoram CORS de qualquer forma.
  const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : ''
  return {
    ...BASE_HEADERS,
    'Access-Control-Allow-Origin': allowOrigin,
  }
}

export function preflight(req: Request): Response | null {
  if (req.method !== 'OPTIONS') return null
  return new Response('ok', { headers: corsHeadersFor(req) })
}
