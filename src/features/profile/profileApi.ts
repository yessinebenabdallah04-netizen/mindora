import type { SupabaseClient, User } from '@supabase/supabase-js';

/** Row of `public.profiles` (see supabase/migrations). Passwords live only in Supabase Auth. */
export type ProfileRow = {
  id: string;
  first_name: string;
  last_name: string;
  created_at: string;
  updated_at: string;
};

export type Profile = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
};

const COLUMNS = 'id, first_name, last_name, created_at, updated_at';

function metadataName(user: User, key: 'first_name' | 'last_name'): string {
  const value: unknown = user.user_metadata?.[key];
  return typeof value === 'string' ? value : '';
}

function toProfile(user: User, row: Pick<ProfileRow, 'first_name' | 'last_name'> | null): Profile {
  return {
    id: user.id,
    firstName: row?.first_name ?? metadataName(user, 'first_name'),
    lastName: row?.last_name ?? metadataName(user, 'last_name'),
    email: user.email ?? '',
  };
}

/**
 * Loads the signed-in user's profile. RLS only returns the caller's own row. If the row is
 * missing (e.g. an account created before the migration), falls back to the sign-up metadata.
 */
export async function fetchProfile(supabase: SupabaseClient, user: User): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .select(COLUMNS)
    .eq('id', user.id)
    .maybeSingle<ProfileRow>();
  if (error) throw error;
  return toProfile(user, data);
}

/** Updates (or, if missing, creates) the caller's own row. The id always comes from the session. */
export async function saveProfileNames(
  supabase: SupabaseClient,
  user: User,
  names: { firstName: string; lastName: string },
): Promise<Profile> {
  const fields = { first_name: names.firstName, last_name: names.lastName };
  const updated = await supabase
    .from('profiles')
    .update(fields)
    .eq('id', user.id)
    .select(COLUMNS)
    .maybeSingle<ProfileRow>();
  if (updated.error) throw updated.error;
  if (updated.data) return toProfile(user, updated.data);

  // No row yet (account created before the migration): create it. RLS checks id = auth.uid().
  const inserted = await supabase
    .from('profiles')
    .insert({ id: user.id, ...fields })
    .select(COLUMNS)
    .single<ProfileRow>();
  if (inserted.error) throw inserted.error;
  return toProfile(user, inserted.data);
}
