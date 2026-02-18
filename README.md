# BOJ 時系列統計データビューアー

日本銀行が公開している[時系列統計データ検索サイト](https://www.stat-search.boj.or.jp/)の API を利用し、各種統計データの検索・閲覧・比較・エクスポートができる Web アプリケーションです。

## 主な機能

- **ダッシュボード** — 主要経済指標（基準金利・為替・マネタリーベース等）をミニチャートで一覧表示
- **データ検索** — 62 種類の統計 DB からキーワード・カテゴリ・系列コードで検索
- **時系列チャート** — 折れ線・棒・エリアの 3 種類、期間プリセット (1Y/3Y/5Y/10Y/ALL)
- **複数系列比較** — 異なる DB の系列を重ねて比較、正規化表示対応
- **データテーブル** — ソート・ページネーション付きのテーブル表示
- **エクスポート** — CSV / Excel (.xlsx) / チャート画像 (PNG) の出力
- **シリーズライブラリ** — お気に入り系列の保存・管理（ローカルストレージ）
- **日英切替** — UI 言語を日本語 / English で切替可能
- **ダーク / ライトテーマ** — OS 設定に連動、手動切替も可

## 技術スタック

| レイヤー | 技術 |
|---|---|
| フロントエンド | React 19, TypeScript, Tailwind CSS 4 |
| ルーティング | React Router DOM 7 |
| 状態管理 | Zustand 5 |
| チャート | Recharts 3 |
| テーブル | TanStack React Table 8 |
| エクスポート | SheetJS (xlsx), html2canvas, file-saver |
| バックエンド | Express 5 (API プロキシ) |
| ビルド | Vite 7 |

## アーキテクチャ

```
ブラウザ  →  Vite Dev Server (:8080)  →  Express Proxy (:3001)  →  BOJ API
                                           ├─ レート制限
                                           └─ レスポンスキャッシュ
```

フロントエンドから直接 BOJ API にアクセスすると CORS 制約があるため、Express サーバーをプロキシとして経由します。

### API エンドポイント

| パス | BOJ API | 用途 |
|---|---|---|
| `GET /api/boj/data` | `getDataCode` | 系列コード指定でデータ取得 |
| `GET /api/boj/layer` | `getDataLayer` | 階層指定でデータ取得 |
| `GET /api/boj/metadata` | `getMetadata` | DB のメタデータ取得 |
| `GET /api/boj/health` | — | ヘルスチェック |

## セットアップ

### 前提条件

- Node.js 20 以上
- npm

### インストール

```bash
git clone <repository-url>
cd boj-stats-viewer
npm install
```

### 開発サーバー起動

```bash
npm run dev
```

フロントエンド (http://localhost:8080) と API プロキシ (http://localhost:3001) が同時に起動します。

### ビルド

```bash
npm run build
```

`dist/` ディレクトリに本番用ビルドが出力されます。

### その他のコマンド

```bash
npm run lint        # ESLint チェック
npm run preview     # ビルド成果物のプレビュー
npm run dev:client  # フロントエンドのみ起動
npm run dev:server  # API プロキシのみ起動
```

## プロジェクト構成

```
boj-stats-viewer/
├── server/                  # Express API プロキシ
│   ├── index.ts             # サーバーエントリーポイント
│   ├── routes/boj.ts        # BOJ API ルーティング
│   └── middleware/
│       ├── cache.ts         # レスポンスキャッシュ
│       └── rateLimit.ts     # レート制限
├── src/
│   ├── components/
│   │   ├── charts/          # チャートコンポーネント
│   │   ├── layout/          # Header 等レイアウト
│   │   ├── search/          # 検索 UI
│   │   ├── tables/          # データテーブル
│   │   └── ui/              # 共通 UI 部品
│   ├── lib/
│   │   ├── api/             # API クライアント・定数
│   │   ├── store/           # Zustand ストア
│   │   └── utils/           # ユーティリティ関数
│   ├── pages/               # ページコンポーネント
│   └── types/               # TypeScript 型定義
├── vite.config.ts
└── package.json
```

## 対応統計 DB（12 カテゴリ・62 DB）

<details>
<summary>一覧を展開</summary>

| カテゴリ | DB コード |
|---|---|
| 金利 | IR01〜IR04 |
| マーケット関連 | FM01〜FM09 |
| 決済関連 | PS01〜PS02 |
| 預金・マネー・貸出 | MD01〜MD14, LA01〜LA05 |
| 金融機関バランスシート | BS01〜BS02 |
| 資金循環 | FF |
| その他の日本銀行関連 | OB01〜OB02 |
| 短観 | CO |
| 物価 | PR01〜PR04 |
| 財政関連 | PF01〜PF02 |
| 国際収支・BIS 関連 | BP01, DER, BIS |
| その他 | OT |

</details>

## ライセンス

MIT License
