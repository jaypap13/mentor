-- Mentor — καταγραφή ολοκληρωμένων βημάτων που επιβιώνει τη διαγραφή στόχου.
--
-- Πώς το τρέχεις: Supabase → SQL Editor → New query → επικόλληση όλου του αρχείου → Run.
-- Μπορεί να ξανατρέξει χωρίς πρόβλημα (δεν σβήνει δεδομένα).
--
-- Όταν ο χρήστης διαγράφει έναν στόχο, το backend κρατά εδώ ΜΟΝΟ την ώρα που ολοκληρώθηκε
-- κάθε βήμα του (όχι τίτλους), ώστε να μετρούν ακόμα στη ζυγαριά Δράσης / Ανάπαυσης
-- και στη σύνοψη της εβδομάδας. Σβήνεται μαζί με τον λογαριασμό (on delete cascade)
-- και όταν ανακαλείται η συγκατάθεση για δεδομένα υγείας.

create table if not exists public.step_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  completed_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists step_log_user_idx on public.step_log (user_id, completed_at);

grant select, insert, delete on public.step_log to authenticated;
revoke all on public.step_log from anon;
alter table public.step_log enable row level security;
drop policy if exists "step_log: select own" on public.step_log;
create policy "step_log: select own" on public.step_log for select to authenticated using (user_id = auth.uid());
drop policy if exists "step_log: insert own" on public.step_log;
create policy "step_log: insert own" on public.step_log for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "step_log: delete own" on public.step_log;
create policy "step_log: delete own" on public.step_log for delete to authenticated using (user_id = auth.uid());
