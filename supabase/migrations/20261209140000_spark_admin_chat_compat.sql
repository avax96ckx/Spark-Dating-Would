-- Align remaining admin UI fields and enable Realtime events for chat.
alter table public.reports
  add column if not exists admin_notes text,
  add column if not exists resolved_by uuid references auth.users(id) on delete set null,
  add column if not exists resolved_at timestamptz;
alter table public.verifications
  add column if not exists selfie_url text,
  add column if not exists document_url text,
  add column if not exists admin_notes text;

do $$
begin
  alter publication supabase_realtime add table public.messages;
exception
  when duplicate_object then null;
  when undefined_object then
    raise notice 'supabase_realtime publication is not available; chat will use the polling fallback';
end $$;
