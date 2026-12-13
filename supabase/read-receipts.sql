-- Mentor — «Παραδόθηκε» / «Διαβάστηκε» στα προσωπικά μηνύματα.
--
-- Πώς το τρέχεις: Supabase → SQL Editor → New query → επικόλληση όλου του αρχείου → Run.
-- Μπορεί να ξανατρέξει χωρίς πρόβλημα (δεν σβήνει δεδομένα).
--
-- • messages.read_at: πότε ο παραλήπτης είδε το μήνυμα (κενό = δεν το έχει δει ακόμα).
-- • mark_messages_read: όταν ο χρήστης ανοίγει μια συνομιλία, σημειώνονται ως διαβασμένα
--   μόνο τα μηνύματα που έλαβε ο ίδιος από αυτό το άτομο. Δεν μπορεί να αλλάξει τίποτε άλλο
--   (ούτε κείμενο ούτε μηνύματα άλλων).

alter table public.messages add column if not exists read_at timestamptz;

create or replace function public.mark_messages_read(p_partner uuid)
returns void
language sql volatile security definer
set search_path = ''
as $$
  update public.messages
     set read_at = now()
   where recipient_id = auth.uid()
     and sender_id = p_partner
     and read_at is null;
$$;
revoke all on function public.mark_messages_read(uuid) from public, anon;
grant execute on function public.mark_messages_read(uuid) to authenticated;
