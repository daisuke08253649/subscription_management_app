-- 家計簿機能（requirements.md F-12〜F-14、design.md 4章 expenses / expense_reminder_logs）。
-- 他テーブルと同じく RLS を有効化してデフォルト拒否とし、`auth.uid() = user_id` のポリシーのみ許可する。

-- ============================================================
-- expenses
-- ============================================================
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  spent_on date not null check (spent_on >= date '2000-01-01'),
  amount integer not null check (amount between 1 and 100000000),
  memo text check (memo is null or char_length(memo) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index expenses_user_id_spent_on_idx on public.expenses (user_id, spent_on);

create trigger expenses_set_updated_at
  before update on public.expenses
  for each row execute procedure public.set_updated_at();

-- REST直叩きによる大量登録を防ぐ（20261011090000 と同じ件数上限トリガー。汎用カウントの経路を使う）
create trigger expenses_row_limit
  before insert on public.expenses
  for each row execute procedure public.check_row_limit_per_user(20000);

alter table public.expenses enable row level security;

create policy "expenses_select_own" on public.expenses
  for select using (auth.uid() = user_id);
create policy "expenses_insert_own" on public.expenses
  for insert with check (auth.uid() = user_id);
create policy "expenses_update_own" on public.expenses
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "expenses_delete_own" on public.expenses
  for delete using (auth.uid() = user_id);

-- ============================================================
-- settings: 家計簿リマインドのON/OFF（初期値OFF）
-- ============================================================
alter table public.settings
  add column expense_reminder_enabled boolean not null default false;

-- ============================================================
-- expense_reminder_logs
-- ============================================================
-- (user_id, target_date) のユニーク制約で、Cronの重複呼び出しでも二重送信しない（design.md 6.1）。
-- 書き込みは service_role（/api/cron/expense-reminder）のみ。利用者には自分の行の参照だけ許可する。
create table public.expense_reminder_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  target_date date not null,
  sent_at timestamptz not null default now(),
  unique (user_id, target_date)
);

alter table public.expense_reminder_logs enable row level security;

create policy "expense_reminder_logs_select_own" on public.expense_reminder_logs
  for select using (auth.uid() = user_id);
