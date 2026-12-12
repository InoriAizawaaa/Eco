-- =====================================================================
-- EcoScan AI — Supabase PostgreSQL Schema
-- วิธีใช้: เปิดโปรเจกต์ Supabase -> เมนู SQL Editor -> New query -> วางโค้ดนี้แล้วกด Run
-- =====================================================================

-- 1. ตารางสมาชิกและผู้ดูแลระบบ
create table if not exists public.eco_users (
  id text primary key,
  username text unique not null,
  password_hash text not null,
  role text not null default 'user' check (role in ('user', 'admin')),
  name text not null,
  avatar_emoji text not null default '🌱',
  points_balance integer not null default 0,
  lifetime_points integer not null default 0,
  claimed_mission_ids jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 2. ตารางของรางวัลในร้านค้า
create table if not exists public.eco_rewards (
  id text primary key,
  title_th text not null,
  partner_th text not null,
  description_th text not null default '',
  category text not null default 'voucher',
  points_cost integer not null default 100,
  stock integer not null default 10,
  badge_th text,
  accent_gradient text not null default 'from-emerald-500 to-teal-600',
  icon text not null default 'gift',
  created_at timestamptz not null default now()
);

-- 3. ตารางประวัติการสแกนขยะ
create table if not exists public.eco_submissions (
  id text primary key,
  user_id text not null references public.eco_users(id) on delete cascade,
  user_name text not null,
  image_data_url text not null,
  image_hash text not null,
  evaluation jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_eco_submissions_user_id on public.eco_submissions(user_id);
create index if not exists idx_eco_submissions_created_at on public.eco_submissions(created_at desc);
create index if not exists idx_eco_submissions_image_hash on public.eco_submissions(image_hash);

-- 4. ตารางคูปองที่แลกแล้ว
create table if not exists public.eco_vouchers (
  id text primary key,
  user_id text not null references public.eco_users(id) on delete cascade,
  user_name text not null,
  reward_id text not null,
  reward_title_th text not null,
  partner_th text not null,
  points_spent integer not null default 0,
  code text unique not null,
  redeemed_at timestamptz not null default now(),
  used boolean not null default false
);

create index if not exists idx_eco_vouchers_user_id on public.eco_vouchers(user_id);

-- 5. ตารางตั้งค่าหลังบ้านส่วนกลาง (AI, เกณฑ์คะแนน, ชื่อเว็บ)
create table if not exists public.eco_settings (
  id text primary key,
  config jsonb not null,
  updated_at timestamptz not null default now()
);

-- =====================================================================
-- เปิดสิทธิ์ให้หน้าเว็บ GitHub Pages (Anon / Publishable Key) อ่าน/เขียนตารางได้สำหรับ MVP
-- (หมายเหตุ: หากขึ้นใช้งานจริงระดับองค์กร แนะนำต่อ Supabase Auth + RLS แบบเข้มงวดเพิ่มเติม)
-- =====================================================================
grant usage on schema public to anon, authenticated;
grant all privileges on table
  public.eco_users,
  public.eco_rewards,
  public.eco_submissions,
  public.eco_vouchers,
  public.eco_settings
to anon, authenticated;

alter table public.eco_users enable row level security;
alter table public.eco_rewards enable row level security;
alter table public.eco_submissions enable row level security;
alter table public.eco_vouchers enable row level security;
alter table public.eco_settings enable row level security;

drop policy if exists "Allow anon all eco_users" on public.eco_users;
create policy "Allow anon all eco_users" on public.eco_users for all to anon, authenticated using (true) with check (true);

drop policy if exists "Allow anon all eco_rewards" on public.eco_rewards;
create policy "Allow anon all eco_rewards" on public.eco_rewards for all to anon, authenticated using (true) with check (true);

drop policy if exists "Allow anon all eco_submissions" on public.eco_submissions;
create policy "Allow anon all eco_submissions" on public.eco_submissions for all to anon, authenticated using (true) with check (true);

drop policy if exists "Allow anon all eco_vouchers" on public.eco_vouchers;
create policy "Allow anon all eco_vouchers" on public.eco_vouchers for all to anon, authenticated using (true) with check (true);

drop policy if exists "Allow anon all eco_settings" on public.eco_settings;
create policy "Allow anon all eco_settings" on public.eco_settings for all to anon, authenticated using (true) with check (true);
