-- Keep lightweight chat typing indicators in Realtime as well.
do $$
begin
  alter publication supabase_realtime add table public.typing_status;
exception
  when duplicate_object then null;
  when undefined_object then
    raise notice 'supabase_realtime publication is not available; typing indicators will use polling';
end $$;
