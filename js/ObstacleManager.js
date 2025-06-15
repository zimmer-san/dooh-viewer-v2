// 障害物管理クラス
class ObstacleManager {
    constructor(map) {
        this.map = map;
        this.obstacles = new Map();
        this.nextObstacleId = 1;
        this.drawingManager = null;
        this.isDrawing = false;
        this.currentObstacle = null;
        
        this.initializeDrawingManager();
    }
    
    // 描画マネージャーを初期化
    initializeDrawingManager() {
        this.drawingManager = new google.maps.drawing.DrawingManager({
            drawingMode: null,
            drawingControl: false, // カスタムコントロールを使用
            polygonOptions: {
                fillColor: APP_CONFIG.OBSTACLE.FILL_COLOR,
                fillOpacity: APP_CONFIG.OBSTACLE.FILL_OPACITY,
                strokeColor: APP_CONFIG.OBSTACLE.STROKE_COLOR,
                strokeOpacity: APP_CONFIG.OBSTACLE.STROKE_OPACITY,
                strokeWeight: APP_CONFIG.OBSTACLE.STROKE_WEIGHT,
                clickable: true,
                editable: false,
                draggable: false,
                zIndex: 50
            }
        });
        
        this.drawingManager.setMap(this.map);
        
        // ポリゴン完成時のイベント
        google.maps.event.addListener(this.drawingManager, 'polygoncomplete', (polygon) => {
            this.handlePolygonComplete(polygon);
        });
    }
    
    // 障害物描画モードを開始
    startDrawing() {
        if (this.isDrawing) return;
        
        this.isDrawing = true;
        this.drawingManager.setDrawingMode(google.maps.drawing.OverlayType.POLYGON);
        console.log('[ObstacleManager] Drawing mode started');
        
        // カーソルを変更
        this.map.setOptions({ draggableCursor: 'crosshair' });
        
        utils.showToast('クリックして障害物の頂点を配置してください', 'info');
    }
    
    // 障害物描画モードを終了
    stopDrawing() {
        if (!this.isDrawing) return;
        
        this.isDrawing = false;
        this.drawingManager.setDrawingMode(null);
        console.log('[ObstacleManager] Drawing mode stopped');
        
        // カーソルを元に戻す
        this.map.setOptions({ 
            draggableCursor: null,
            draggingCursor: null 
        });
        
        // 地図のドラッグを確実に有効化
        this.map.setOptions({ draggable: true });
    }
    
    // ポリゴン完成時の処理
    handlePolygonComplete(polygon) {
        const id = this.nextObstacleId++;
        
        // 障害物オブジェクトを作成
        const obstacle = {
            id: id,
            name: `障害物${id}`,
            polygon: polygon,
            vertices: this.getPolygonVertices(polygon),
            area: this.calculatePolygonArea(polygon)
        };
        
        // マップに追加
        this.obstacles.set(id, obstacle);
        
        // イベントリスナーを設定
        this.setupPolygonListeners(obstacle);
        
        // 描画モードを終了
        this.stopDrawing();
        
        // MapManagerの視認エリアドラッグを再度有効化
        if (window.mapManager) {
            window.mapManager.viewAreaDragEnabled = true;
        }
        
        // UIを更新
        this.updateUI();
        
        console.log(`[ObstacleManager] Obstacle ${id} created`);
        console.log(`  Area: ${obstacle.area.toFixed(2)}m²`);
        console.log(`  Vertices: ${obstacle.vertices.length}`);
        obstacle.vertices.forEach((v, idx) => {
            console.log(`    Vertex ${idx}: (${v.lat.toFixed(6)}, ${v.lng.toFixed(6)})`);
        });
        utils.showToast(`障害物を追加しました（${obstacle.area.toFixed(1)}m²）`, 'success');
        
        return obstacle;
    }
    
    // ポリゴンの頂点を取得
    getPolygonVertices(polygon) {
        const path = polygon.getPath();
        const vertices = [];
        
        for (let i = 0; i < path.getLength(); i++) {
            const vertex = path.getAt(i);
            vertices.push({
                lat: vertex.lat(),
                lng: vertex.lng()
            });
        }
        
        return vertices;
    }
    
    // ポリゴンの面積を計算
    calculatePolygonArea(polygon) {
        return google.maps.geometry.spherical.computeArea(polygon.getPath());
    }
    
    // ポリゴンのイベントリスナーを設定
    setupPolygonListeners(obstacle) {
        const polygon = obstacle.polygon;
        
        // クリックイベント
        polygon.addListener('click', () => {
            this.selectObstacle(obstacle.id);
        });
        
        // 編集イベント
        const updateArea = () => {
            obstacle.vertices = this.getPolygonVertices(polygon);
            obstacle.area = this.calculatePolygonArea(polygon);
            this.updateUI();
            console.log(`[ObstacleManager] Obstacle ${obstacle.id} updated, area: ${obstacle.area.toFixed(2)}m²`);
        };
        
        // パスが変更されたとき
        polygon.getPath().addListener('set_at', updateArea);
        polygon.getPath().addListener('insert_at', updateArea);
        polygon.getPath().addListener('remove_at', updateArea);
    }
    
    // 障害物を選択
    selectObstacle(id) {
        // すべての障害物の選択を解除
        this.obstacles.forEach((obstacle) => {
            obstacle.polygon.setOptions({
                fillColor: APP_CONFIG.OBSTACLE.FILL_COLOR,
                strokeColor: APP_CONFIG.OBSTACLE.STROKE_COLOR
            });
        });
        
        // 指定の障害物を選択
        const obstacle = this.obstacles.get(id);
        if (obstacle) {
            obstacle.polygon.setOptions({
                fillColor: '#FF5722',
                strokeColor: '#D32F2F'
            });
            
            console.log(`[ObstacleManager] Obstacle ${id} selected`);
        }
    }
    
    // 障害物を削除
    removeObstacle(id) {
        const obstacle = this.obstacles.get(id);
        if (!obstacle) return;
        
        // 地図から削除
        obstacle.polygon.setMap(null);
        
        // データから削除
        this.obstacles.delete(id);
        
        // UIを更新
        this.updateUI();
        
        console.log(`[ObstacleManager] Obstacle ${id} removed`);
        utils.showToast('障害物を削除しました', 'success');
    }
    
    // すべての障害物をクリア
    clearAll() {
        this.obstacles.forEach((obstacle, id) => {
            obstacle.polygon.setMap(null);
        });
        this.obstacles.clear();
        this.nextObstacleId = 1;
        this.updateUI();
    }
    
    // 障害物リストを取得
    getObstacles() {
        return Array.from(this.obstacles.values());
    }
    
    // UIを更新
    updateUI() {
        if (window.mapManager) {
            window.mapManager.updateOverlapAreas();
        }
        if (window.uiManager) {
            window.uiManager.updateStats();
            window.uiManager.updateObstacleList();
        }
    }
    
    // 点が障害物内にあるかチェック
    isPointInObstacle(point, obstacle) {
        if (!obstacle.polygon) {
            console.warn(`[ObstacleManager] Obstacle ${obstacle.id} has no polygon`);
            return false;
        }
        
        const result = google.maps.geometry.poly.containsLocation(
            new google.maps.LatLng(point.lat, point.lng),
            obstacle.polygon
        );
        
        return result;
    }
    
    // すべての障害物に対して点が内部にあるかチェック
    isPointInAnyObstacle(point) {
        for (const obstacle of this.obstacles.values()) {
            if (this.isPointInObstacle(point, obstacle)) {
                return true;
            }
        }
        return false;
    }
}

// グローバルに公開
window.ObstacleManager = ObstacleManager;