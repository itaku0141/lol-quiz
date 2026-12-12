# lol-quiz

League of Legends の知識クイズアプリ（Expo / React Native）。
Data Dragon API からチャンピオン・アイテム・ルーンのデータを取得して問題を生成します。

## 開発

```sh
npm install
npm start          # Expo 開発サーバー
npm run typecheck  # tsc --noEmit
npm test           # vitest（純粋関数のユニットテスト）
```

## championLanes の不足チェック

`src/data/championLanes.ts` は手作業メンテナンスのため、新チャンピオン追加時に
レーン登録が漏れると図鑑のレーン絞り込みに出てきません。
パッチ更新のタイミングで以下を実行して不足を確認してください（Node.js 18 以上、追加依存なし）。

```sh
npm run check:lanes
```

不足がある場合は追加すべきキー一覧を表示し、終了コード 1 で終わります。
