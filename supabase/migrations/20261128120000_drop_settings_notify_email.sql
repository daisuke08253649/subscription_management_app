-- Issue #18: 通知先メールアドレスの自由入力を廃止する。
-- notify_email には所有確認の仕組みがなく、第三者のアドレスを設定すれば、アプリの送信元から
-- その相手へ毎日メールを送らせることができた。通知・リマインドの宛先は常に
-- auth.users.email（ログイン中のメールアドレス）とし、列ごと削除する。
-- 列の CHECK 制約（settings_notify_email_check）も列と一緒に削除される。
-- 既存の値は破棄する（宛先はログイン中のメールアドレスに戻る）
alter table public.settings drop column notify_email;
