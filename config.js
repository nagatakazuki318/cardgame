// Supabase の接続先（anon キーはブラウザに公開して良いキーです）
window.CARDGAME_CONFIG = {
  supabaseUrl: "https://pokutzcdstxsnuauyfhh.supabase.co",
  supabaseKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBva3V0emNkc3R4c251YXV5ZmhoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE3NTc0NjAsImV4cCI6MjEwNzMzMzQ2MH0.v1DkH1AOUEBCNqZukXJsz4CAmgyvlV0tbKIUuoywKBU",
  table: "cardgame_boards",
  imageBucket: "cardgame-images",
  // スリーブ画像を設定していないときのカードの裏面（ふつうのカード・GR）。画像は Supabase Storage に置いてある
  defaultBack: "https://pokutzcdstxsnuauyfhh.supabase.co/storage/v1/object/public/cardgame-images/cards/defaults/back-main.jpg",
  defaultGrBack: "https://pokutzcdstxsnuauyfhh.supabase.co/storage/v1/object/public/cardgame-images/cards/defaults/back-gr.jpg",   // デッキ画像から切り出したカード画像の置き場
};
