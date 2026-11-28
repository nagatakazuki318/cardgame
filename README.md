# カードゲーム盤面

デュエル・マスターズのようなカードゲームを、ブラウザで2人対戦するための盤面ツールです。

- 場のカードはドラッグで自由に置けます。できる操作は「タップ」と「裏返す」だけで、あとはプレイヤーが自分で動かします
- デッキ設定の「画像から読み込む」で、カードが格子状に並んだデッキの画像からカード画像を切り出して取り込めます（画像は Supabase Storage の cardgame-images に保存）
- デッキ設定は1行に「枚数 画像のURL」（マウスを乗せると拡大）。以前の「カード名 / コスト / 文明」の書き方も使えます
- シールドの上にカードを落とすと重ねられます（重ねたシールドは1つと数えます）。バトルゾーンのクリーチャーの上に落とすと真上（少し上）に重なります。重ねたあとも1枚ずつ別々にタップ・移動できます
- シールド・マナ・墓地の枠に置いたカードは吸いついて自動で並びます（マナは半分重ねて上下逆向き、墓地は1つの山）
- カードの裏面は標準で config.js の defaultBack（GRは defaultGrBack）。「スリーブ画像」で好きな画像に変えられます（このブラウザに保存され、相手の画面にも出ます）
- 超次元ゾーンは墓地のさらに右、盤面の外にはみ出して置きます（墓地と同じく1つの山に重なり、押すと一覧が開きます）。デッキ設定の「超次元ゾーン」に入れたカードは山札に混ぜず、最初から超次元ゾーンに置かれます。超次元のカードには裏面の画像も設定でき、「裏返す」で表面と裏面の画像が切り替わります
- 山札の下へは、山札の下 1/3 にドラッグ・場のカードや手札の右クリック・墓地／超次元の一覧から送れます（それより上にドラッグすると山札の上へ）
- 墓地を押すと一覧が開きます。何枚でも選んで、手札・場・マナ・シールド・山札へまとめて送れます。「シャッフルして山札の下へ」で選んだカードを混ぜて山札の下に置けます
- 山札を右クリック（スマホは長押し）すると、ドロー・上から／下から何枚か見る（枚数の上限なし）・山札を全部見る・山札の上を表向きでバトルゾーンに出す・シャッフル のメニューが出ます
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

## Supabase Storage（画像から読み込む用）

```sql
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cardgame-images', 'cardgame-images', true, 307200, array['image/jpeg', 'image/webp', 'image/png']);
create policy "cardgame images upload" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'cardgame-images' and (storage.foldername(name))[1] = 'cards');
```
