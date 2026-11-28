# カードゲーム盤面

デュエル・マスターズのようなカードゲームを、ブラウザで2人対戦するための盤面ツールです。

- カードの表/裏、タップ/アンタップ、手札・バトルゾーン・マナ・シールド・墓地・山札への移動
- 2人対戦: 同じルームコードに「プレイヤー1」「プレイヤー2」で入ると、相手の盤面がリアルタイムで見えます
  - 相手の手札・山札・裏向きのカードの中身は送られません
  - 相手のカードをクリックすると「破壊」「バウンス」「シールドブレイク」などを相手の盤面に反映できます
- ひとりで練習モードもあります

## 構成

- 静的サイト（`index.html` / `app.js` / `style.css`）。ビルド不要で Vercel にそのまま置けます
- 同期は Supabase（テーブル `cardgame_boards` ＋ Realtime）。接続先は `config.js`
- `vendor/supabase.js` は `@supabase/supabase-js@2.45.4` の UMD ビルド

## Supabase のテーブル

```sql
create table public.cardgame_boards (
  room text not null check (char_length(room) between 1 and 40),
  seat smallint not null check (seat in (1, 2)),
  board jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (room, seat)
);
alter table public.cardgame_boards enable row level security;
create policy "cardgame read" on public.cardgame_boards for select to anon, authenticated using (true);
create policy "cardgame insert" on public.cardgame_boards for insert to anon, authenticated with check (pg_column_size(board) < 200000);
create policy "cardgame update" on public.cardgame_boards for update to anon, authenticated using (true) with check (pg_column_size(board) < 200000);
alter publication supabase_realtime add table public.cardgame_boards;
```
