# DOOH視認エリア計算ツール 技術仕様書

## 1. システム要件

### 1.1 動作環境
- **ブラウザ**: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
- **JavaScript**: ES6+対応
- **ネットワーク**: インターネット接続必須（Google Maps API）

### 1.2 APIキー要件
```javascript
// Google Cloud Consoleで以下のAPIを有効化
const REQUIRED_APIS = [
    'Maps JavaScript API',
    'Places API',
    'Geometry Library',
    'Drawing Library'
];
```

## 2. データモデル仕様

### 2.1 モニターオブジェクト
```typescript
interface Monitor {
    id: number;                    // 一意識別子（自動採番）
    name: string;                  // 表示名（編集可能）
    position: LatLng;              // 設置位置
    widthMm: number;               // 幅（ミリメートル）
    heightMm: number;              // 高さ（ミリメートル）
    direction: number;             // 方向（0-360度、北が0）
    viewRadius: number;            // 視認半径（自動計算）
    color: string;                 // 表示色（#RRGGBB）
    marker: google.maps.Marker;    // マップマーカー
    viewArea: google.maps.Polygon; // 視認エリアポリゴン
    directionHandle: google.maps.Marker; // 方向調整ハンドル
}
```

### 2.2 障害物オブジェクト
```typescript
interface Obstacle {
    id: number;                    // 一意識別子
    name: string;                  // 障害物名
    polygon: google.maps.Polygon;  // ポリゴンオブジェクト
    vertices: LatLng[];           // 頂点座標配列
    area: number;                 // 面積（平方メートル）
}
```

### 2.3 プロジェクトデータ
```typescript
interface ProjectData {
    version: string;              // データバージョン
    name: string;                 // プロジェクト名
    createdAt: string;           // 作成日時
    updatedAt: string;           // 更新日時
    settings: {
        gridSize: number;         // グリッドサイズ
        mapCenter: LatLng;        // 地図中心
        mapZoom: number;          // ズームレベル
    };
    monitors: MonitorData[];      // モニターデータ配列
    obstacles: ObstacleData[];    // 障害物データ配列
}
```

## 3. アルゴリズム仕様

### 3.1 視認エリア計算

#### 基本計算式
```javascript
// 視認半径計算
function calculateViewRadius(widthMm, heightMm) {
    const widthM = widthMm / 1000;
    const heightM = heightMm / 1000;
    return widthM * heightM * 7; // 倍率7は定数
}

// 扇形面積計算
function calculateSectorArea(radius, angleInDegrees) {
    const angleInRadians = (angleInDegrees * Math.PI) / 180;
    return (radius * radius * angleInRadians) / 2;
}
```

#### グリッドベース面積計算アルゴリズム
```javascript
function calculateAreaWithGrid(monitors, gridSize, obstacles) {
    // 1. 境界ボックス計算
    const bounds = calculateBounds(monitors);
    
    // 2. グリッド分割
    const latGridSize = gridSize / 111111; // 緯度方向
    const lngGridSize = gridSize / (111111 * Math.cos(bounds.center.lat * Math.PI / 180));
    
    // 3. グリッドポイント評価
    let validGridCount = 0;
    for (let lat = bounds.south; lat <= bounds.north; lat += latGridSize) {
        for (let lng = bounds.west; lng <= bounds.east; lng += lngGridSize) {
            const point = { lat, lng };
            
            // 視認エリア内チェック
            if (isInAnyViewArea(point, monitors)) {
                // 障害物内チェック
                if (!isInAnyObstacle(point, obstacles)) {
                    validGridCount++;
                }
            }
        }
    }
    
    // 4. 面積計算
    return validGridCount * gridSize * gridSize;
}
```

### 3.2 点の内外判定

#### 扇形内判定
```javascript
function isPointInSector(point, center, radius, startAngle, endAngle) {
    // 距離チェック
    const distance = calculateDistance(point, center);
    if (distance > radius) return false;
    
    // 角度チェック
    const angle = calculateBearing(center, point);
    return isAngleInRange(angle, startAngle, endAngle);
}
```

#### Ray Casting Algorithm（多角形内判定）
```javascript
function isPointInPolygon(point, vertices) {
    let inside = false;
    const x = point.lng, y = point.lat;
    
    for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
        const xi = vertices[i].lng, yi = vertices[i].lat;
        const xj = vertices[j].lng, yj = vertices[j].lat;
        
        const intersect = ((yi > y) != (yj > y))
            && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
        if (intersect) inside = !inside;
    }
    
    return inside;
}
```

### 3.3 境界ボックス交差判定
```javascript
function boundsIntersect(bounds1, bounds2) {
    return !(
        bounds1.north < bounds2.south ||
        bounds1.south > bounds2.north ||
        bounds1.east < bounds2.west ||
        bounds1.west > bounds2.east
    );
}
```

## 4. イベント処理仕様

### 4.1 マウスイベント
```javascript
// 地図クリック
map.addListener('click', (event) => {
    if (event.domEvent.shiftKey) {
        // 障害物描画モード
        startObstacleDrawing();
    } else {
        // モニター配置モード
        showMonitorModal(event.latLng);
    }
});

// マーカードラッグ
marker.addListener('drag', (event) => {
    updateMonitorPosition(monitorId, event.latLng);
    updateViewArea(monitorId);
    updateStats(); // リアルタイム更新
});
```

### 4.2 キーボードイベント
```javascript
// Shiftキー: 障害物描画モード
// Enter: 編集確定
// Escape: 操作キャンセル
```

## 5. パフォーマンス仕様

### 5.1 計算量制限
```javascript
const PERFORMANCE_LIMITS = {
    MAX_MONITORS: 100,           // 最大モニター数
    MAX_OBSTACLES: 50,           // 最大障害物数
    MAX_GRID_COUNT: 1000 * 1000, // 最大グリッド数
    MAX_VERTICES_PER_OBSTACLE: 20 // 障害物あたりの最大頂点数
};
```

### 5.2 最適化手法
1. **境界ボックスによる事前フィルタリング**
2. **グリッドサイズの動的調整**
3. **デバウンスによる更新頻度制御**

## 6. エラー処理仕様

### 6.1 エラーコード
```javascript
const ERROR_CODES = {
    E001: 'Google Maps API読み込みエラー',
    E002: '設定ファイル読み込みエラー',
    E003: '無効なモニターパラメータ',
    E004: 'プロジェクトデータ破損',
    E005: 'ブラウザストレージ容量超過'
};
```

### 6.2 エラーハンドリング
```javascript
try {
    // 処理
} catch (error) {
    console.error(`[${className}] ${error.message}`);
    utils.showToast(getErrorMessage(error), 'error');
}
```

## 7. ストレージ仕様

### 7.1 LocalStorage構造
```javascript
// プロジェクトリスト
localStorage.setItem('dooh_project_list', JSON.stringify([
    { id: 'proj_1', name: 'プロジェクト1', updatedAt: '2024-01-01' }
]));

// 個別プロジェクト
localStorage.setItem('dooh_project_proj_1', JSON.stringify(projectData));

// 設定
localStorage.setItem('dooh_settings', JSON.stringify({
    gridSize: 0.1,
    lastProjectId: 'proj_1'
}));
```

### 7.2 データサイズ制限
- LocalStorage: 5MB制限
- 1プロジェクトあたり推奨: 100KB以下

## 8. セキュリティ仕様

### 8.1 入力検証
```javascript
// サイズ検証
function validateMonitorSize(widthMm, heightMm) {
    return widthMm > 0 && widthMm <= 100000 &&
           heightMm > 0 && heightMm <= 100000;
}

// 座標検証
function validateLatLng(lat, lng) {
    return lat >= -90 && lat <= 90 &&
           lng >= -180 && lng <= 180;
}
```

### 8.2 XSS対策
- ユーザー入力はtextContentで設定
- innerHTML使用時はサニタイズ

## 9. 国際化対応

### 9.1 現在の対応
- 日本語のみ
- 単位: メートル法

### 9.2 将来の拡張
```javascript
const i18n = {
    ja: {
        'monitor.add': 'モニターを追加',
        'area.total': '合計視認エリア'
    },
    en: {
        'monitor.add': 'Add Monitor',
        'area.total': 'Total View Area'
    }
};
```

## 10. テスト仕様

### 10.1 単体テスト対象
1. 視認エリア計算ロジック
2. グリッド面積計算
3. 内外判定アルゴリズム
4. データ検証関数

### 10.2 統合テスト項目
1. モニター配置から面積計算まで
2. 障害物描画と面積再計算
3. プロジェクト保存/読み込み
4. 複数モニターの重複処理

### 10.3 パフォーマンステスト
```javascript
// ベンチマーク例
console.time('area-calculation');
const area = calculateTotalArea();
console.timeEnd('area-calculation'); // 目標: <100ms
```