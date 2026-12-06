-- Database checker (Supabase advisors) follow-ups: a fixed search path, and helpers visitors don't need to call.

alter function public.touch_profile() set search_path = public;

-- Internal helpers: only other functions use these.
revoke execute on function public.invite_state(public.invites) from public, anon, authenticated;
revoke execute on function public.setting_int(text, int) from public, anon, authenticated;
revoke execute on function public.connect_setting(text, int) from public, anon, authenticated;

-- Signed-in only.
revoke execute on function public.approve_application(uuid, text) from public, anon;
grant execute on function public.approve_application(uuid, text) to authenticated;
revoke execute on function public.redeem_invite(text, jsonb) from public, anon;
grant execute on function public.redeem_invite(text, jsonb) to authenticated;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- is_member stays callable by visitors: the katte's read policy uses it.
-- check_invite stays callable by visitors: an invite link is checked before sign-in.
