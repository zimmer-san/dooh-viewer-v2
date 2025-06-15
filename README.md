# DOOH視認エリア計算ツール

デジタルサイネージ（DOOH: Digital Out-of-Home）の視認エリアを地図上で計算・可視化するWebアプリケーションです。

## 機能概要

- 🗺️ **Google Maps統合** - 実際の地図上でモニターを配置
- 📐 **視認エリア自動計算** - モニターサイズから視認範囲を自動計算
- 🎯 **120度扇形表示** - 実際の視野角に基づいた表示
- 🔄 **リアルタイム更新** - ドラッグ操作で即座に再計算
- 🚧 **障害物対応** - 建物などの障害物を考慮した計算
- 💾 **プロジェクト管理** - 作業内容の保存・読み込み
- 🏢 **インドアマップ対応** - 建物内フロアでの配置も可能

## クイックスタート

### 1. 必要な準備

1. Google Cloud ConsoleでAPIキーを取得
2. 以下のAPIを有効化：
   - Maps JavaScript API
   - Places API
   - Geometry Library
   - Drawing Library

### 2. 設定

`index.html`のAPIキー部分を更新：
```html
<script src="https://maps.googleapis.com/maps/api/js?key=YOUR_API_KEY&callback=initApp&libraries=geometry,places,drawing">
```

### 3. 起動

```bash
# Python 3の場合
python3 -m http.server 8080

# Node.jsの場合
npx http-server -p 8080
```

ブラウザで `http://localhost:8080` にアクセス

## 使い方

### モニター配置
1. 地図上の任意の場所をクリック
2. モニター情報を入力（名前、サイズ）
3. 「追加」をクリック

### モニター編集
- **位置変更**: マーカーをドラッグ
- **方向変更**: 白い円をドラッグして回転
- **名前変更**: サイドバーの名前をクリックして編集
- **削除**: 削除ボタンまたは右クリックメニュー

### 障害物の追加
1. Shiftキーを押しながら地図をクリック
2. または「🚧 障害物を描画」ボタンをクリック
3. 多角形の頂点をクリックして描画

### 計算仕様
- **視認半径** = 幅(m) × 高さ(m) × 7
- **視野角** = 120度（固定）
- **計算方式** = 0.1m×0.1mグリッドベース

## プロジェクト構造

```
├── index.html          # メインHTML
├── css/
│   └── style.css      # スタイルシート
├── js/
│   ├── config.js      # 設定定数
│   ├── MapManager.js  # 地図管理（中核）
│   ├── ViewArea.js    # 面積計算ロジック
│   └── ...           # その他のモジュール
└── README.md         # このファイル
```

## カスタマイズ

### 視認エリア倍率の変更
`js/config.js`で設定：
```javascript
VIEW_AREA: {
    MULTIPLIER: 7,  // この値を変更
}
```

### モニター色の変更
`js/config.js`で設定：
```javascript
MONITOR_COLORS: [
    '#2196F3', // Blue
    '#4CAF50', // Green
    // 色を追加・変更
]
```

### グリッドサイズの調整
UIの設定メニューから選択可能：
- 0.05m × 0.05m（超高精度）
- 0.1m × 0.1m（高精度・デフォルト）
- 0.15m × 0.15m（標準）
- 0.2m × 0.2m（高速）

## トラブルシューティング

### 地図が表示されない
- APIキーが正しく設定されているか確認
- Google Cloud ConsoleでAPIが有効になっているか確認

### モニターが配置できない
- ブラウザのコンソールでエラーを確認
- 障害物描画モードになっていないか確認（Shiftキー）

### 面積計算が遅い
- グリッドサイズを大きくする（0.2m）
- モニター数を減らす

## 技術詳細

詳細な技術仕様については以下のドキュメントを参照：
- [DEVELOPMENT_GUIDE.md](./DEVELOPMENT_GUIDE.md) - 開発ガイド
- [TECHNICAL_SPECIFICATION.md](./TECHNICAL_SPECIFICATION.md) - 技術仕様書

## ライセンス

このプロジェクトはプライベート利用を目的としています。

## サポート

問題や質問がある場合は、Issueを作成してください。