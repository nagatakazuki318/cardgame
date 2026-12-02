# カードゲーム盤面

デュエル・マスターズのようなカードゲームを、ブラウザで2人対戦するための盤面ツールです。

- 場のカードはドラッグで自由に置けます。できる操作は「タップ」と「裏返す」だけで、あとはプレイヤーが自分で動かします
- デッキ設定の「画像から読み込む」で、カードが格子状に並んだデッキの画像からカード画像を切り出して取り込めます（画像は Supabase Storage の cardgame-images に保存）
- デッキ設定の「保存・呼び出し（みんなのデッキ）」で、組んだデッキを Supabase に保存できます。保存したデッキは誰でも名前・作った人で探して開けます。「リンク」（`?deck=<id>`）を送れば、開いた人のデッキ設定にそのデッキが入ります。上書き・削除は保存したブラウザからだけできます（鍵はそのブラウザの localStorage に保存）
- 横向き：デッキ設定のメインデッキのカード名の横の「横向き」（行にマウスを乗せると出ます）を押して印を付けたカードは、バトルゾーンに表向きで置くと横向きになります（D2フィールドなど。画像は縦長のまま入れて、左へ90°回して表示）。押すと「180°回す」で回り、バトルゾーンを出ると元に戻ります。マウスを乗せたときの拡大表示はどこにあっても横向き。テキストでは行の頭に `[横向き]` と書きます（例：`1 [横向き] カード名 / / / 画像URL`。以前の `[D2]` も使えます）
- デッキ設定は1行に「枚数 画像のURL」（マウスを乗せると拡大）。以前の「カード名 / コスト / 文明」の書き方も使えます
- シールドの上にカードを落とすと重ねられます（重ねたシールドは1つと数えます）。バトルゾーンのクリーチャーの上に落とすと真上（少し上）に重なります。カードの下 1/3 に落とすと「下に重ねる」になり、山のいちばん下（バトルゾーンでは少し下）に入ります。2枚以上重なっている山は、一番上のカードの右下に枚数が出ます（相手の画面にも出ます）。重ねたあとも1枚ずつ別々にタップ・移動できます
- シールド・マナ・墓地の枠に置いたカードは吸いついて自動で並びます（マナは半分重ねて上下逆向き、墓地は1つの山）
- カードの裏面は標準で config.js の defaultBack（GRは defaultGrBack）。「スリーブ画像」で好きな画像に変えられます（このブラウザに保存され、相手の画面にも出ます）
- 超次元ゾーンは墓地のさらに右、盤面の外にはみ出して置きます（墓地と同じく1つの山に重なり、押すと一覧が開きます）。デッキ設定の「超次元ゾーン」に入れたカードは山札に混ぜず、最初から超次元ゾーンに置かれます。超次元のカードには裏面の画像も設定でき、「裏返す」で表面と裏面の画像が切り替わります
- 禁断：デッキ設定の「禁断」に入れたカード（ドルマゲドンX・ゼーロなど）は山札に混ぜず、ゲーム開始時にバトルゾーンに表向きで置かれます（あとはふつうのバトルゾーンのカードと同じ）。超次元と同じく裏面の画像も設定でき、「裏返す」で表面と裏面の画像が切り替わります。テキストでは「## 禁断」の行から下に書きます
- 山札の下へは、山札の下 1/3 にドラッグ・場のカードや手札の右クリック・墓地／超次元の一覧から送れます（それより上にドラッグすると山札の上へ）
- 墓地を押すと一覧が開きます。何枚でも選んで、手札・場・マナ・シールド・山札へまとめて送れます。「シャッフルして山札の下へ」で選んだカードを混ぜて山札の下に置けます
- 山札を右クリック（スマホは長押し）すると、ドロー・上から／下から何枚か見る（枚数の上限なし）・山札を全部見る・山札の上を表向きでバトルゾーンに出す・山札の上を表向きで一時置き場に出す・シャッフル のメニューが出ます
- 「上から何枚か見る」は枚数を決めてから見ます。見たカードはドラッグで並べ替えられ、1枚ずつ行き先を決めるか、並べた順で山札の上／下へ戻せます（相手に公開もできます）
- 手札は「シャッフル」で並びを混ぜられます。「小・中・大」で大きさを変えられ、「別ウィンドウ」でページ内の動かせるウィンドウにできます（ふち・角で大きさを変えると、手札が全部収まるようカードが伸び縮みします）
- 相手のカードは押すと選択できます（自分の画面では青い枠、相手の画面では赤い枠と「相手が選択」で表示）
- 盤面の左の余白に「一時置き場」があり、置いたカードは大きく表示されます（相手の画面では右側、正しい向き）
- 裏向きのカードは右クリック →「自分だけ見る」で、相手には裏向きのまま自分だけ見られます
- 「じゃんけん」ボタンで2人でじゃんけんができます（2人とも出したら結果が出ます）
- GRゾーン：デッキ設定の「GRゾーン」に入れたカードは別の山札になります。GRの山を押すとGR召喚、右クリックでシャッフルなど。下半分に落とすとGRの下へ
- 手札のカードは押すと選択でき、まとめて一時置き場・マナ・墓地・山札などへ送れます。相手の手札（裏向き）も押すと選択できます
- 盤面の空いているところをドラッグすると範囲選択、Ctrl／Shift＋クリックで1枚ずつ追加。選んだカードはまとめてタップ・移動・ドラッグできます。選んでいるカードを押したり右クリックの操作をすると、選んでいるもの全部に同じ操作をします。相手の場・自分の手札・相手の手札も範囲選択と「全部選ぶ」で選べます
- 「↶ 1つ戻る」（Ctrl+Z）で自分の直前の操作を取り消せます（60回まで）
- 手札は自分だけに見えます（相手には枚数だけ）。山札はダブルクリックで1枚引けます
- 2人対戦: 同じルームコードに「プレイヤー1」「プレイヤー2」で入ると、相手の場がリアルタイムで見えます。裏向きのカードの中身は相手に送られません
- 入室画面に「いま立っている部屋」の一覧が出ます。部屋ごとにプレイヤー1・2の席に誰がいるか（空きなら「空き（入る）」）と観戦の人数が分かり、押すとその席に入れます。人がいる席に入ろうとすると確認が出ます（一覧は Supabase Realtime の presence チャンネル `cardgame:lobby` で、DB は使いません）
- 観戦：一覧の「観戦」、入室画面の「観戦する」、または入室中の人の「観戦リンクをコピー」（`?room=<コード>&watch=1`）で観戦できます。下にプレイヤー1、上にプレイヤー2の場が出ます。両方のプレイヤーの手札も表向きで見えます（手札の中身は観戦の人だけが入る Realtime のチャンネル `cardgame:<コード>:hands` で送り、DB と相手の画面には送りません。ただし技術的には、ブラウザの開発ツールを使えば相手もこのチャンネルに入れます）。場の裏向きのカードは見えません。観戦のページを閉じる・スマホでアプリを切り替えると、観戦の人数からすぐ外れます。観戦中は操作できません。プレイヤーの画面には観戦の人数が出ます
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

### デッキの保存（`cardgame_decks`）

誰でも読めますが、書き込みは関数経由だけです。編集用の鍵のハッシュ（`edit_key_hash`）は anon からは読めません。

```sql
create table public.cardgame_decks (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  author text not null default '' check (char_length(author) <= 20),
  deck text not null check (char_length(deck) between 1 and 100000),
  edit_key_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index cardgame_decks_updated_idx on public.cardgame_decks (updated_at desc);
alter table public.cardgame_decks enable row level security;
revoke all on public.cardgame_decks from anon, authenticated;
grant select (id, name, author, deck, created_at, updated_at) on public.cardgame_decks to anon, authenticated;
create policy "cardgame decks read" on public.cardgame_decks for select to anon, authenticated using (true);

-- p_id が null なら新規作成、あれば鍵が合うときだけ上書き
create or replace function public.cardgame_save_deck(p_id uuid, p_key text, p_name text, p_author text, p_deck text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if p_key is null or char_length(p_key) < 16 then raise exception 'invalid key'; end if;
  if p_id is null then
    insert into cardgame_decks (name, author, deck, edit_key_hash)
    values (p_name, coalesce(p_author, ''), p_deck, encode(sha256(convert_to(p_key, 'UTF8')), 'hex'))
    returning id into v_id;
  else
    update cardgame_decks set name = p_name, author = coalesce(p_author, ''), deck = p_deck, updated_at = now()
    where id = p_id and edit_key_hash = encode(sha256(convert_to(p_key, 'UTF8')), 'hex')
    returning id into v_id;
    if v_id is null then raise exception 'not allowed'; end if;
  end if;
  return v_id;
end $$;

create or replace function public.cardgame_delete_deck(p_id uuid, p_key text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  delete from cardgame_decks where id = p_id and edit_key_hash = encode(sha256(convert_to(p_key, 'UTF8')), 'hex');
  return found;
end $$;

revoke all on function public.cardgame_save_deck(uuid, text, text, text, text) from public;
revoke all on function public.cardgame_delete_deck(uuid, text) from public;
grant execute on function public.cardgame_save_deck(uuid, text, text, text, text) to anon, authenticated;
grant execute on function public.cardgame_delete_deck(uuid, text) to anon, authenticated;
```

## Supabase Storage（画像から読み込む用）

```sql
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cardgame-images', 'cardgame-images', true, 307200, array['image/jpeg', 'image/webp', 'image/png']);
create policy "cardgame images upload" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'cardgame-images' and (storage.foldername(name))[1] = 'cards');
```
