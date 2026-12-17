// Checks the profiles migration and its Row Level Security on an in-process Postgres (PGlite),
// with a minimal stand-in for Supabase's auth schema and roles. Run with: npm run test:db
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';

const migrationsDir = join(import.meta.dirname, '..', 'migrations');
const migrationSql = readdirSync(migrationsDir)
  .filter((file) => file.endsWith('.sql'))
  .sort()
  .map((file) => readFileSync(join(migrationsDir, file), 'utf8'))
  .join('\n');
const db = new PGlite();
let failures = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); if (!ok) failures++; };
const expectError = async (name, sql, pattern) => {
  try { await db.exec(sql); check(name, false, 'no error'); }
  catch (e) { check(name, pattern.test(e.message), e.message); }
};

// Minimal Supabase environment: roles, auth.users, auth.uid().
await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public to anon, authenticated;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  -- Supabase grants table privileges to these roles by default; the migration must narrow them.
  alter default privileges in schema public grant all on tables to anon, authenticated;
`);
await db.exec(migrationSql);
// Re-running must be safe (idempotent policies/triggers).
await db.exec(migrationSql);
check('migration applies twice without error', true);

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const C = '33333333-3333-4333-8333-333333333333';
await db.exec(`insert into auth.users (id, email, raw_user_meta_data) values
  ('${A}', 'a@example.com', '{"first_name":"  Amira ","last_name":"Ben Salah"}'),
  ('${B}', 'b@example.com', '{"first_name":"Bilel","last_name":"Trabelsi"}'),
  ('${C}', 'c@example.com', '{}')`);
const all = (await db.query('select id, first_name, last_name from public.profiles order by id')).rows;
check('signup trigger creates one profile per user', all.length === 3);
check('trigger trims names', all[0].first_name === 'Amira', JSON.stringify(all[0]));
check('missing metadata gets safe defaults', all[2].first_name === 'MINDORA' && all[2].last_name === 'User');

const cols = (await db.query(`select column_name from information_schema.columns where table_schema='public' and table_name='profiles'`)).rows.map(r => r.column_name);
check('no password or email column in profiles', !cols.some(c => /pass|email/.test(c)), cols.join(','));
const rls = (await db.query(`select relrowsecurity from pg_class where oid = 'public.profiles'::regclass`)).rows[0].relrowsecurity;
check('row level security enabled', rls === true);

const asUser = async (uid, sql) => { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid}', false); set role authenticated;`); return db.query(sql); };

let r = await asUser(A, 'select id from public.profiles');
check('user A sees only their own profile', r.rows.length === 1 && r.rows[0].id === A, `${r.rows.length} rows`);
r = await asUser(A, `update public.profiles set first_name = 'Hacked' where id = '${B}'`);
check("user A cannot update user B's profile", r.affectedRows === 0, `${r.affectedRows} rows`);
r = await asUser(A, `update public.profiles set first_name = 'Yasmine' where id = '${A}' returning updated_at > created_at as bumped`);
check('user A can update their own name', r.affectedRows === 1);
await expectError('user A cannot change their profile id', `update public.profiles set id = '${B}' where id = '${A}'`, /permission denied/);
await expectError('user A cannot insert a profile for someone else', `insert into public.profiles (id, first_name, last_name) values ('${C}', 'X', 'Y')`, /row-level security|duplicate key/);
r = await asUser(A, `delete from public.profiles where id = '${A}'`).catch(e => ({ error: e.message }));
check('profiles cannot be deleted by users', 'error' in r && /permission denied/.test(r.error), r.error ?? `${r.affectedRows} rows`);
await expectError('names are length-checked', `update public.profiles set first_name = '' where id = '${A}'`, /check constraint/);
r = await asUser(B, `select first_name from public.profiles where id = '${A}'`);
check("user B cannot read user A's profile", r.rows.length === 0);

await db.exec(`reset role; set role anon;`);
await expectError('anonymous visitors cannot read profiles', 'select * from public.profiles', /permission denied/);
await db.exec('reset role');
await expectError('handle_new_user is not callable by clients', `set role authenticated; select public.handle_new_user();`, /permission denied|trigger functions can only be called as triggers/);
await db.exec('reset role');

await db.exec(`delete from auth.users where id = '${B}'`);
r = await db.query(`select count(*)::int as n from public.profiles where id = '${B}'`);
check('deleting the auth user removes the profile', r.rows[0].n === 0);

console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
