# DOOH視認エリア計算ツール 開発ガイド

## 1. プロジェクト概要

### 1.1 目的
デジタルサイネージ（DOOH: Digital Out-of-Home）の視認エリアを地図上で計算・可視化するWebアプリケーション。

### 1.2 主要機能
- Google Maps上でのモニター配置
- 視認エリアの自動計算（扇形表示）
- 複数モニターの重複エリア計算
- 障害物による視認エリアの除外
- プロジェクトの保存/読み込み
- インドアマップ対応

## 2. 技術スタック

### 2.1 フロントエンド
- **HTML5/CSS3/JavaScript (ES6+)**
- **Google Maps JavaScript API v3**
- **Google Places API** - 場所検索機能
- **Google Drawing Manager** - 障害物描画

### 2.2 必要なAPIキー
```javascript
// Google Maps APIキー（以下の機能を有効化）
// - Maps JavaScript API
// - Places API
// - Geometry Library
// - Drawing Library
```

## 3. アーキテクチャ

### 3.1 ディレクトリ構造
```
dooh-viewer-v2/
├── index.html              # メインHTML
├── css/
│   └── style.css          # スタイルシート
├── js/
│   ├── config.js          # 設定定数
│   ├── utils.js           # ユーティリティ関数
│   ├── Monitor.js         # モニタークラス
│   ├── ViewArea.js        # 視認エリア計算クラス
│   ├── ObstacleManager.js # 障害物管理クラス
│   ├── MapManager.js      # 地図管理クラス
│   ├── UIManager.js       # UI管理クラス
│   ├── ProjectManager.js  # プロジェクト管理クラス
│   ├── SearchManager.js   # 検索機能クラス
│   ├── IndoorControl.js   # インドアマップ制御
│   ├── error-handler.js   # エラーハンドリング
│   └── init.js           # 初期化処理
└── uploads/              # アップロードファイル用

```

### 3.2 クラス設計

#### MapManager（中核クラス）
```javascript
class MapManager {
    constructor() {
        this.map = null;                    // Google Mapsインスタンス
        this.monitors = new Map();          // モニター管理
        this.selectedMonitor = null;        // 選択中のモニターID
        this.obstacleManager = null;        // 障害物管理
        this.viewAreaDragEnabled = true;    // 視認エリアドラッグ制御
    }
    
    // 主要メソッド
    initialize(containerId)      // 地図初期化
    addMonitor(position, ...)    // モニター追加
    removeMonitor(id)            // モニター削除
    calculateTotalArea()         // 総面積計算
}
```

#### Monitor（データモデル）
```javascript
{
    id: number,                  // 一意のID
    name: string,               // モニター名
    position: {lat, lng},       // 設置位置
    widthMm: number,            // 幅（ミリメートル）
    heightMm: number,           // 高さ（ミリメートル）
    direction: number,          // 方向（度）
    viewRadius: number,         // 視認半径（メートル）
    color: string,              // 表示色
    marker: google.maps.Marker, // 地図マーカー
    viewArea: google.maps.Polygon, // 視認エリアポリゴン
    directionHandle: google.maps.Marker // 方向調整ハンドル
}
```

## 4. 中核機能の実装

### 4.1 視認エリア計算

#### 計算式
```javascript
// 視認半径 = 幅(m) × 高さ(m) × 7
viewRadius = (widthMm / 1000) * (heightMm / 1000) * 7;

// 扇形の面積
area = (radius * radius * angleRad) / 2;
// angleRad = 120度をラジアンに変換
```

#### グリッドベース面積計算
```javascript
// 0.1m × 0.1m のグリッドで計算
// 1. 全モニターを含む境界ボックスを計算
// 2. グリッドに分割
// 3. 各グリッドポイントが視認エリア内かチェック
// 4. 障害物内のポイントを除外
// 5. 有効なグリッド数 × グリッドサイズ² = 総面積
```

### 4.2 重複エリア処理

```javascript
// ViewArea.calculateAreaWithGrid()
// - 各グリッドポイントは1回のみカウント
// - 複数モニターの視認エリアが重なっても重複カウントしない
// - モニターごとのカバー率を個別に追跡
```

### 4.3 障害物処理

```javascript
// 1. Google Drawing Managerで障害物ポリゴンを描画
// 2. 各グリッドポイントが障害物内かチェック
// 3. 視認エリアと障害物の境界ボックス交差判定で高速化
// 4. google.maps.geometry.poly.containsLocation()で内外判定
```

## 5. UI/UX設計

### 5.1 操作フロー

1. **モニター配置**
   - 地図クリック → モーダル表示 → パラメータ入力 → 配置

2. **モニター編集**
   - マーカードラッグ: 位置移動
   - 白い円ドラッグ: 方向調整
   - リスト内の名前クリック: 名前編集
   - 削除ボタン/右クリック: 削除

3. **障害物描画**
   - Shiftキー + クリック または 障害物ボタン
   - ポリゴン頂点をクリックで配置
   - 完了時に自動的に面積計算

### 5.2 視覚的フィードバック

- **モニターごとに異なる色** (最大10色をローテーション)
- **選択時の強調表示**
- **リアルタイム面積更新**
- **障害物との交差を赤色表示**

## 6. 重要な実装詳細

### 6.1 イベント管理

```javascript
// 視認エリアドラッグの問題対策
// 1. グローバルイベントの競合を避ける
// 2. 障害物描画中はドラッグを無効化
// 3. viewAreaDragEnabledフラグで制御
```

### 6.2 メモリリーク対策

```javascript
// モニター削除時
removeMonitor(id) {
    // 1. イベントリスナーの削除
    // 2. Google Mapsオブジェクトの削除
    // 3. データ構造からの削除
}
```

### 6.3 エラーハンドリング

```javascript
// API読み込みチェック
if (typeof google === 'undefined' || !google.maps) {
    console.error('Google Maps not loaded');
    return;
}

// 設定ファイルチェック
if (!window.APP_CONFIG) {
    console.error('APP_CONFIG not loaded');
    return;
}
```

## 7. 設定とカスタマイズ

### 7.1 config.js の主要設定

```javascript
window.APP_CONFIG = {
    // 視認エリア設定
    VIEW_AREA: {
        MULTIPLIER: 7,          // 視認エリア倍率
        VIEW_ANGLE: 120,        // 視野角（度）
        MONITOR_COLORS: [...]   // モニター色配列
    },
    
    // 計算設定
    CALCULATION: {
        DEFAULT_GRID_SIZE: 0.1, // グリッドサイズ（m）
        MAX_GRID_COUNT: 2000000 // 最大グリッド数
    }
};
```

### 7.2 カスタマイズポイント

1. **視認エリア計算式の変更**
   - `VIEW_AREA.MULTIPLIER`を変更
   - `Monitor.calculateViewRadius()`をオーバーライド

2. **グリッドサイズの調整**
   - より高精度: 0.05m
   - より高速: 0.2m

3. **色テーマの変更**
   - `VIEW_AREA.MONITOR_COLORS`配列を編集
   - CSS変数でUIカラーを調整

## 8. デバッグとトラブルシューティング

### 8.1 よくある問題

1. **「Required classes not loaded」エラー**
   - 原因: スクリプト読み込み順序の問題
   - 解決: index.htmlのスクリプト順序を確認

2. **視認エリアが勝手に動く**
   - 原因: mousemoveイベントの競合
   - 解決: viewAreaDragEnabledフラグで制御

3. **障害物が認識されない**
   - 原因: 境界ボックスの交差判定ミス
   - 解決: ViewArea.boundsIntersect()の実装確認

### 8.2 デバッグ方法

```javascript
// コンソールログの活用
console.log('[MapManager] === 面積計算開始 ===');
console.log(`モニター数: ${monitors.length}`);
console.log(`障害物数: ${obstacles.length}`);

// 障害物デバッグボタン
// UIに「🔍」ボタンがあり、クリックで詳細情報を出力
```

## 9. パフォーマンス最適化

1. **グリッド計算の最適化**
   - 境界ボックスで事前フィルタリング
   - 最大グリッド数の制限（1000×1000）

2. **イベントリスナーの管理**
   - 不要なリスナーの削除
   - イベントの伝播制御

3. **レンダリング最適化**
   - リアルタイム更新の頻度調整
   - 大量のモニター時の表示制御

## 10. 今後の拡張可能性

1. **サーバーサイド実装**
   - プロジェクトのクラウド保存
   - 複数ユーザーでの共同編集

2. **高度な分析機能**
   - 時間帯別の視認エリア変化
   - 人流データとの連携

3. **エクスポート機能**
   - PDF/画像出力
   - CSVデータエクスポート

4. **3D表示対応**
   - 建物の高さを考慮した計算
   - 3Dビューでの可視化