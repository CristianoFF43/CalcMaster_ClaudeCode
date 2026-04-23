-- Permite que usuários autenticados (admins via UI) insiram e leiam audit_logs
GRANT INSERT, SELECT ON public.audit_logs TO authenticated;
