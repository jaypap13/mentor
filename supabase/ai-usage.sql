-- Mentor — μέτρηση χρήσης AI (μηνιαίο όριο πλάνων + στατιστικά χρήσης).
--
-- Πώς το τρέχεις: Supabase → SQL Editor → New query → επικόλληση όλου του αρχείου → Run.
-- Μπορεί να ξανατρέξει χωρίς πρόβλημα (δεν σβήνει δεδομένα).
--
-- Κρατά ΜΟΝΟ το είδος της κλήσης AI και την ώρα (όχι κείμενα ή συνομιλίες).
-- kind: 'plan' (νέο πλάνο, μετρά στο όριο των 15/μήνα), 'intensity', 'digest', 'coach'.
-- Ο χρήστης δεν μπορεί να σβήσει γραμμές (για να μη μηδενίζει το όριο).
-- Σβήνεται μαζί με τον λογαριασμό (on delete cascade).

create table if not exists public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('plan', 'intensity', 'digest', 'coach')),
  created_at timestamptz not null default now()
);
create index if not exists ai_usage_user_idx on public.ai_usage (user_id, kind, created_at);

grant select, insert on public.ai_usage to authenticated;
revoke all on public.ai_usage from anon;
alter table public.ai_usage enable row level security;
drop policy if exists "ai_usage: select own" on public.ai_usage;
create policy "ai_usage: select own" on public.ai_usage for select to authenticated using (user_id = auth.uid());
drop policy if exists "ai_usage: insert own" on public.ai_usage;
create policy "ai_usage: insert own" on public.ai_usage for insert to authenticated with check (user_id = auth.uid());

-- ── Για να δεις τη χρήση (τρέξε ξεχωριστά στο SQL Editor) ──────────────────
-- Μέσος όρος ανά ενεργό χρήστη αυτόν τον μήνα:
--
-- select kind,
--        count(*)                                   as σύνολο,
--        count(distinct user_id)                    as χρήστες,
--        round(count(*)::numeric / count(distinct user_id), 1) as μέσος_όρος_ανά_χρήστη,
--        max(c)                                     as μέγιστο_ενός_χρήστη
-- from (select kind, user_id, count(*) over (partition by kind, user_id) as c
--       from public.ai_usage where created_at >= date_trunc('month', now())) t
-- group by kind order by kind;
