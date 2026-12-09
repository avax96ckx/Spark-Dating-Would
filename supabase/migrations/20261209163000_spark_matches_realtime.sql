-- Match creation and status changes should refresh the chat list immediately.
do $$
begin
  alter publication supabase_realtime add table public.matches;
exception
  when duplicate_object then null;
  when undefined_object then
    raise notice 'supabase_realtime publication is not available; match list will use polling';
end $$;
