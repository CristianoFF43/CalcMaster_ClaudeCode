-- Permite que usuários autenticados (admins via UI) insiram e leiam audit_logs
GRANT INSERT, SELECT ON public.audit_logs TO authenticated;

-- Sem RLS ativo, o PostgREST bloqueia tudo via REST API (403).
-- É preciso ativar RLS + criar policies explícitas.
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Qualquer usuário autenticado pode inserir (só admins chegam aqui na prática)
CREATE POLICY "authenticated can insert audit_logs"
  ON public.audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Somente admins podem ler os logs
CREATE POLICY "admins can select audit_logs"
  ON public.audit_logs FOR SELECT
  TO authenticated
  USING (public.is_admin(auth.uid()));
