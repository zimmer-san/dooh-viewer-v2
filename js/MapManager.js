// 地図管理クラス
class MapManager {
    constructor() {
        this.map = null;
        this.monitors = new Map();
        this.obstacles = new Map();
        this.searchManager = null;
        this.nextMonitorId = 1;
        this.nextObstacleId = 1;
        this.clickListener = null;
        this.tempMarker = null;
        this.selectedMonitor = null;
        this.editMode = null; // 'position' | 'rotation' | null
        this.isDragging = false;
        this.indoorControl = null;
        this.obstacleManager = null;
        this.viewAreaDragEnabled = true; // 視認エリアのドラッグを制御するフラグ
    }
    
    // 地図を初期化
    initialize(containerId) {
        // 地図オプションを設定
        const mapOptions = APP_CONFIG.getMapOptions();
        
        if (!mapOptions) {
            console.error('[MapManager] Failed to get map options');
            return;
        }
        
        // 地図を作成
        this.map = new google.maps.Map(
            document.getElementById(containerId),
            mapOptions
        );
        
        // 検索マネージャーを初期化
        this.searchManager = new SearchManager(this.map);
        
        // イベントリスナーを設定
        this.setupEventListeners();
        
        // インドアマップのイベントを設定
        this.setupIndoorMapEvents();
        
        // インドアコントロールを追加
        if (window.IndoorControl) {
            this.indoorControl = new IndoorControl(this.map);
            console.log('[MapManager] Indoor control created');
        }
        
        // 障害物マネージャーを追加
        if (window.ObstacleManager) {
            this.obstacleManager = new ObstacleManager(this.map);
            console.log('[MapManager] Obstacle manager created');
        }
        
        // 初期状態をチェック
        setTimeout(() => {
            const indoorDisplay = this.map.getIndoorDisplay();
            if (indoorDisplay) {
                console.log('[MapManager] Initial indoor display check: available');
                const building = indoorDisplay.getBuilding();
                if (building) {
                    console.log('[MapManager] Initial building:', building);
                }
            } else {
                console.log('[MapManager] Initial indoor display check: not available');
            }
        }, 1000);
        
        console.log('地図が初期化されました');
    }
    
    // イベントリスナーを設定
    setupEventListeners() {
        // 地図クリックイベント
        this.clickListener = this.map.addListener('click', (event) => {
            // 障害物描画中の場合は処理しない
            if (this.obstacleManager && this.obstacleManager.isDrawing) {
                return;
            }
            
            // Shiftキーが押されている場合は障害物モード
            if (event.domEvent && event.domEvent.shiftKey) {
                if (this.obstacleManager) {
                    this.viewAreaDragEnabled = false; // 視認エリアのドラッグを無効化
                    this.obstacleManager.startDrawing();
                }
            } else {
                // モニター配置モード
                this.handleMapClick(event.latLng);
            }
        });
        
        // 右クリックでコンテキストメニュー（将来実装）
        this.map.addListener('rightclick', (event) => {
            console.log('右クリックメニュー（未実装）');
        });
    }
    
    // インドアマップのイベントを設定
    setupIndoorMapEvents() {
        console.log('[MapManager] Setting up indoor map events');
        
        // インドアマップの表示が変更されたとき
        this.map.addListener('indoor_changed', () => {
            console.log('[MapManager] Indoor changed event fired');
            const indoorDisplay = this.map.getIndoorDisplay();
            if (indoorDisplay) {
                console.log('[MapManager] Indoor display available');
                const building = indoorDisplay.getBuilding();
                if (building) {
                    console.log(`[MapManager] Building detected: ${building.name || 'Unknown'}`);
                    console.log(`[MapManager] Number of levels: ${building.levels ? building.levels.length : 0}`);
                }
                
                // フロア変更イベントを設定
                indoorDisplay.addListener('floor_changed', () => {
                    const level = indoorDisplay.getLevel();
                    if (level) {
                        console.log(`[MapManager] Floor changed to: ${level.name || level.shortName || 'Level ' + level.level}`);
                        // UIに現在の階を表示
                        if (window.uiManager) {
                            window.uiManager.updateFloorInfo(level.name || level.shortName || 'Level ' + level.level);
                        }
                    }
                });
            } else {
                console.log('[MapManager] No indoor display available');
            }
        });
        
        // ズームレベルが変更されたとき
        this.map.addListener('zoom_changed', () => {
            const zoom = this.map.getZoom();
            console.log(`[MapManager] Zoom level: ${zoom}`);
            
            // ズームレベル18以上でインドアマップが表示される
            if (zoom >= 18) {
                console.log('[MapManager] Indoor map should be visible at this zoom level');
            }
        });
    }
    
    // 地図クリックを処理
    handleMapClick(latLng) {
        // 編集モード中は何もしない
        if (this.editMode) return;
        
        // 一時マーカーを表示
        if (this.tempMarker) {
            this.tempMarker.setMap(null);
        }
        
        this.tempMarker = new google.maps.Marker({
            position: latLng,
            map: this.map,
            icon: APP_CONFIG.getMarkerIcon('temp'),
            animation: APP_CONFIG.getAnimation('bounce')
        });
        
        // モニター追加モーダルを表示
        const position = {
            lat: latLng.lat(),
            lng: latLng.lng()
        };
        
        if (window.uiManager) {
            window.uiManager.showMonitorModal(position);
        }
    }
    
    // モニターを追加
    addMonitor(position, name, widthMm, heightMm, direction = 0) {
        console.log('[MapManager] addMonitor called with:', { position, name, widthMm, heightMm, direction });
        
        const id = this.nextMonitorId++;
        
        // APP_CONFIGの存在確認
        if (!window.APP_CONFIG || !window.APP_CONFIG.VIEW_AREA) {
            console.error('[MapManager] APP_CONFIG or VIEW_AREA not found');
            return null;
        }
        
        // モニターオブジェクトを作成
        let monitorColor = APP_CONFIG.VIEW_AREA.FILL_COLOR; // デフォルト色
        
        // MONITOR_COLORSが存在する場合は色を割り当て
        if (APP_CONFIG.VIEW_AREA.MONITOR_COLORS && APP_CONFIG.VIEW_AREA.MONITOR_COLORS.length > 0) {
            const colorIndex = (this.monitors.size) % APP_CONFIG.VIEW_AREA.MONITOR_COLORS.length;
            monitorColor = APP_CONFIG.VIEW_AREA.MONITOR_COLORS[colorIndex];
        } else {
            console.warn('[MapManager] MONITOR_COLORS not found in config, using default color');
        }
        
        const monitor = {
            id: id,
            name: name || `モニター${id}`,
            position: position,
            widthMm: widthMm,
            heightMm: heightMm,
            widthM: utils.mmToM(widthMm),
            heightM: utils.mmToM(heightMm),
            direction: direction,
            viewRadius: (widthMm / 1000) * (heightMm / 1000) * APP_CONFIG.VIEW_AREA.MULTIPLIER,
            color: monitorColor,
            marker: null,
            viewArea: null,
            directionHandle: null
        };
        
        // マーカーを作成
        this.createMonitorMarker(monitor);
        
        // 視認エリアを作成
        this.createViewArea(monitor);
        
        // 方向調整ハンドルを作成
        this.createDirectionHandle(monitor);
        
        // モニターを保存
        this.monitors.set(id, monitor);
        
        // 一時マーカーを削除
        if (this.tempMarker) {
            this.tempMarker.setMap(null);
            this.tempMarker = null;
        }
        
        // UIを更新
        if (window.uiManager) {
            window.uiManager.updateMonitorList();
            window.uiManager.updateStats();
        }
        
        // 重複エリアを更新
        this.updateOverlapAreas();
        
        return monitor;
    }
    
    // モニターマーカーを作成
    createMonitorMarker(monitor) {
        monitor.marker = new google.maps.Marker({
            position: monitor.position,
            map: this.map,
            title: monitor.name,
            icon: APP_CONFIG.getMarkerIcon('monitor', monitor.color),
            draggable: true,
            zIndex: 100
        });
        
        // マーカークリックイベント
        monitor.marker.addListener('click', () => {
            this.selectMonitor(monitor.id);
        });
        
        // マーカー右クリックイベント
        monitor.marker.addListener('rightclick', (event) => {
            this.showContextMenu(monitor.id, event.latLng);
        });
        
        // マーカードラッグイベント（位置調整用）
        monitor.marker.addListener('dragstart', () => {
            this.editMode = 'position';
            this.isDragging = true;
        });
        
        monitor.marker.addListener('drag', (event) => {
            monitor.position = {
                lat: event.latLng.lat(),
                lng: event.latLng.lng()
            };
            this.updateViewArea(monitor);
            this.updateDirectionHandle(monitor);
            // リアルタイムで面積を更新
            if (window.uiManager) {
                window.uiManager.updateStats();
            }
        });
        
        monitor.marker.addListener('dragend', () => {
            this.editMode = null;
            this.isDragging = false;
            if (window.uiManager) {
                window.uiManager.updateStats();
            }
        });
    }
    
    // 視認エリアを作成
    createViewArea(monitor) {
        const paths = this.calculateSectorPath(monitor);
        
        monitor.viewArea = new google.maps.Polygon({
            paths: paths,
            strokeColor: monitor.color,
            strokeOpacity: APP_CONFIG.VIEW_AREA.STROKE_OPACITY,
            strokeWeight: APP_CONFIG.VIEW_AREA.STROKE_WEIGHT,
            fillColor: monitor.color,
            fillOpacity: APP_CONFIG.VIEW_AREA.FILL_OPACITY,
            map: this.map,
            zIndex: 10,
            clickable: true
        });
        
        // ポリゴンクリックイベント
        monitor.viewArea.addListener('click', () => {
            this.selectMonitor(monitor.id);
            
            // 視認エリアのドラッグを再度有効化（障害物描画後の追随を防ぐ）
            this.viewAreaDragEnabled = true;
            
            // カーソルをリセット
            this.map.setOptions({ 
                draggableCursor: null,
                draggingCursor: null 
            });
        });
        
        // ポリゴン右クリックイベント
        monitor.viewArea.addListener('rightclick', (event) => {
            this.showContextMenu(monitor.id, event.latLng);
        });
        
        // 視認エリアのドラッグを実装
        this.setupViewAreaDrag(monitor);
    }
    
    // 扇形のパスを計算
    calculateSectorPath(monitor) {
        const center = new google.maps.LatLng(monitor.position.lat, monitor.position.lng);
        const radius = monitor.viewRadius;
        const startAngle = monitor.direction - (APP_CONFIG.VIEW_AREA.VIEW_ANGLE / 2);
        const endAngle = monitor.direction + (APP_CONFIG.VIEW_AREA.VIEW_ANGLE / 2);
        
        const paths = [center];
        const steps = 30;
        
        for (let i = 0; i <= steps; i++) {
            const angle = startAngle + (endAngle - startAngle) * (i / steps);
            const point = google.maps.geometry.spherical.computeOffset(
                center,
                radius,
                angle
            );
            paths.push(point);
        }
        
        paths.push(center);
        return paths;
    }
    
    // 方向調整ハンドルを作成
    createDirectionHandle(monitor) {
        const center = new google.maps.LatLng(monitor.position.lat, monitor.position.lng);
        const handlePosition = google.maps.geometry.spherical.computeOffset(
            center,
            monitor.viewRadius * 0.8,
            monitor.direction
        );
        
        monitor.directionHandle = new google.maps.Marker({
            position: handlePosition,
            map: this.map,
            icon: APP_CONFIG.getMarkerIcon('handle'),
            draggable: true,
            cursor: 'move',
            title: '方向を調整するにはドラッグしてください',
            zIndex: 110
        });
        
        // ハンドルドラッグイベント
        monitor.directionHandle.addListener('dragstart', () => {
            this.editMode = 'rotation';
            this.selectMonitor(monitor.id);
        });
        
        monitor.directionHandle.addListener('drag', (event) => {
            const center = new google.maps.LatLng(monitor.position.lat, monitor.position.lng);
            const angle = google.maps.geometry.spherical.computeHeading(center, event.latLng);
            monitor.direction = utils.normalizeAngle(angle);
            this.updateViewArea(monitor);
            // リアルタイムで面積を更新
            if (window.uiManager) {
                window.uiManager.updateStats();
            }
        });
        
        monitor.directionHandle.addListener('dragend', () => {
            this.editMode = null;
            if (window.uiManager) {
                window.uiManager.updateMonitorList();
                window.uiManager.updateStats();
            }
        });
    }
    
    // 視認エリアを更新
    updateViewArea(monitor) {
        if (monitor.viewArea) {
            const paths = this.calculateSectorPath(monitor);
            monitor.viewArea.setPaths(paths);
        }
    }
    
    // 方向ハンドルを更新
    updateDirectionHandle(monitor) {
        if (monitor.directionHandle) {
            const center = new google.maps.LatLng(monitor.position.lat, monitor.position.lng);
            const handlePosition = google.maps.geometry.spherical.computeOffset(
                center,
                monitor.viewRadius * 0.8,
                monitor.direction
            );
            monitor.directionHandle.setPosition(handlePosition);
        }
    }
    
    // モニターを選択
    selectMonitor(id) {
        // 前の選択を解除
        if (this.selectedMonitor) {
            const prevMonitor = this.monitors.get(this.selectedMonitor);
            if (prevMonitor) {
                prevMonitor.marker.setIcon(APP_CONFIG.getMarkerIcon('monitor'));
                prevMonitor.viewArea.setOptions({
                    fillColor: APP_CONFIG.VIEW_AREA.FILL_COLOR,
                    strokeColor: APP_CONFIG.VIEW_AREA.STROKE_COLOR
                });
                prevMonitor.marker.setDraggable(false);
            }
        }
        
        // 新しいモニターを選択
        const monitor = this.monitors.get(id);
        if (monitor) {
            this.selectedMonitor = id;
            monitor.marker.setIcon(APP_CONFIG.getMarkerIcon('monitor', APP_CONFIG.VIEW_AREA.SELECTED_FILL_COLOR));
            monitor.viewArea.setOptions({
                fillColor: APP_CONFIG.VIEW_AREA.SELECTED_FILL_COLOR,
                strokeColor: APP_CONFIG.VIEW_AREA.SELECTED_STROKE_COLOR
            });
            monitor.marker.setDraggable(true);
            
            if (window.uiManager) {
                window.uiManager.selectMonitor(id);
            }
        }
    }
    
    // 視認エリアのドラッグ設定
    setupViewAreaDrag(monitor) {
        // マウスオーバー時のカーソル変更
        monitor.viewArea.addListener('mouseover', () => {
            // 障害物描画中はカーソルを変更しない
            if (this.obstacleManager && this.obstacleManager.isDrawing) {
                return;
            }
            
            if (this.selectedMonitor === monitor.id && !this.isDragging) {
                this.map.setOptions({ draggableCursor: 'move' });
            }
        });
        
        monitor.viewArea.addListener('mouseout', () => {
            // 障害物描画中はカーソルを変更しない
            if (this.obstacleManager && this.obstacleManager.isDrawing) {
                return;
            }
            
            if (!this.isDragging) {
                this.map.setOptions({ draggableCursor: null });
            }
        });
        
        // 視認エリアのドラッグは、マーカーのドラッグで代替
        // 直接視認エリアをドラッグする機能は一時的に無効化
        // （グローバルイベントの競合を避けるため）
    }
    
    // モニターを削除
    removeMonitor(id) {
        const monitor = this.monitors.get(id);
        if (monitor) {
            // マップから削除
            if (monitor.marker) monitor.marker.setMap(null);
            if (monitor.viewArea) monitor.viewArea.setMap(null);
            if (monitor.directionHandle) monitor.directionHandle.setMap(null);
            
            // データから削除
            this.monitors.delete(id);
            
            // 選択解除
            if (this.selectedMonitor === id) {
                this.selectedMonitor = null;
            }
            
            // UIを更新
            if (window.uiManager) {
                window.uiManager.updateMonitorList();
                window.uiManager.updateStats();
            }
            
            // 重複エリアを更新
            this.updateOverlapAreas();
        }
    }
    
    // すべてをクリア
    clearAll() {
        // モニターをクリア
        this.monitors.forEach((monitor, id) => {
            this.removeMonitor(id);
        });
        
        // 障害物をクリア
        if (this.obstacleManager) {
            this.obstacleManager.clearAll();
        }
        
        // 検索マーカーをクリア
        if (this.searchManager) {
            this.searchManager.clearSearchMarkers();
        }
        
        // カウンターをリセット
        this.nextMonitorId = 1;
        this.nextObstacleId = 1;
    }
    
    // モニターリストを取得
    getMonitors() {
        return Array.from(this.monitors.values());
    }
    
    // 総視認エリアを計算
    calculateTotalArea() {
        const monitors = this.getMonitors();
        if (monitors.length === 0) return 0;
        
        // グリッドサイズを取得
        const gridSize = parseFloat(document.getElementById('gridSize') ? document.getElementById('gridSize').value : APP_CONFIG.CALCULATION.DEFAULT_GRID_SIZE);
        
        // 障害物を取得
        const obstacles = this.obstacleManager ? this.obstacleManager.getObstacles() : [];
        
        console.log('[MapManager] === 面積計算開始 ===');
        console.log(`モニター数: ${monitors.length}`);
        console.log(`障害物数: ${obstacles.length}`);
        console.log(`グリッドサイズ: ${gridSize}m`);
        
        // ViewAreaクラスを使用して計算
        const area = ViewArea.calculateTotalArea(monitors, gridSize, obstacles);
        
        console.log(`[MapManager] 計算完了: ${area.toFixed(2)}m²`);
        console.log('[MapManager] ====================');
        
        return area;
    }
    
    // 重複エリアを更新
    updateOverlapAreas() {
        const monitors = this.getMonitors();
        const obstacles = this.obstacleManager ? this.obstacleManager.getObstacles() : [];
        
        // すべてのモニターの色をリセット
        monitors.forEach(monitor => {
            if (monitor.viewArea) {
                monitor.viewArea.setOptions({
                    fillColor: monitor.id === this.selectedMonitor ? 
                        APP_CONFIG.VIEW_AREA.SELECTED_FILL_COLOR : 
                        APP_CONFIG.VIEW_AREA.FILL_COLOR
                });
            }
        });
        
        // 障害物の色を変更（視認エリアと重なっている場合）
        if (obstacles.length > 0 && monitors.length > 0) {
            obstacles.forEach(obstacle => {
                if (obstacle.polygon) {
                    // デフォルト色にリセット
                    obstacle.polygon.setOptions({
                        fillColor: APP_CONFIG.OBSTACLE.FILL_COLOR,
                        strokeColor: APP_CONFIG.OBSTACLE.STROKE_COLOR,
                        fillOpacity: APP_CONFIG.OBSTACLE.FILL_OPACITY
                    });
                    
                    // 障害物の境界を取得
                    const obstacleBounds = ViewArea.getPolygonBounds(obstacle.polygon);
                    if (!obstacleBounds) return;
                    
                    // 各モニターの視認エリアとの交差をチェック
                    let overlapsWithAnyViewArea = false;
                    
                    for (const monitor of monitors) {
                        const startAngle = monitor.direction - (APP_CONFIG.VIEW_AREA.VIEW_ANGLE / 2);
                        const endAngle = monitor.direction + (APP_CONFIG.VIEW_AREA.VIEW_ANGLE / 2);
                        
                        // 扇形の境界を取得
                        const sectorBounds = ViewArea.getSectorBounds(
                            monitor.position,
                            monitor.viewRadius,
                            startAngle,
                            endAngle
                        );
                        
                        // 境界ボックスが交差しているかチェック
                        if (ViewArea.boundsIntersect(sectorBounds, obstacleBounds)) {
                            overlapsWithAnyViewArea = true;
                            break;
                        }
                    }
                    
                    // 交差している障害物をハイライト
                    if (overlapsWithAnyViewArea) {
                        obstacle.polygon.setOptions({
                            fillColor: '#FF5722',
                            strokeColor: '#D32F2F',
                            fillOpacity: 0.8
                        });
                        console.log(`[MapManager] Obstacle ${obstacle.id} intersects with view area`);
                    } else {
                        console.log(`[MapManager] Obstacle ${obstacle.id} does NOT intersect with view area`);
                    }
                }
            });
        }
        
        // コンソールに情報を出力
        console.log(`[MapManager] ${monitors.length} monitors, ${obstacles.length} obstacles`);
    }
    
    // ポリゴンの中心を取得
    getPolygonCenter(polygon) {
        const bounds = new google.maps.LatLngBounds();
        const path = polygon.getPath();
        
        for (let i = 0; i < path.getLength(); i++) {
            bounds.extend(path.getAt(i));
        }
        
        const center = bounds.getCenter();
        return {
            lat: center.lat(),
            lng: center.lng()
        };
    }
    
    // コンテキストメニューを表示
    showContextMenu(monitorId, position) {
        const monitor = this.monitors.get(monitorId);
        if (!monitor) return;
        
        // 既存のコンテキストメニューを削除
        const existingMenu = document.getElementById('context-menu');
        if (existingMenu) {
            existingMenu.remove();
        }
        
        // コンテキストメニューを作成
        const menu = document.createElement('div');
        menu.id = 'context-menu';
        menu.className = 'context-menu';
        menu.innerHTML = `
            <div class="context-menu-item" data-action="edit">
                <span class="icon">✏️</span> 編集
            </div>
            <div class="context-menu-item" data-action="duplicate">
                <span class="icon">📋</span> 複製
            </div>
            <div class="context-menu-divider"></div>
            <div class="context-menu-item context-menu-item-danger" data-action="delete">
                <span class="icon">🗑️</span> 削除
            </div>
        `;
        
        document.body.appendChild(menu);
        
        // 位置を計算（画面座標に変換）
        const overlay = new google.maps.OverlayView();
        overlay.setMap(this.map);
        overlay.onAdd = () => {
            const projection = overlay.getProjection();
            const pixel = projection.fromLatLngToDivPixel(position);
            
            // マップコンテナの位置を考慮
            const mapDiv = this.map.getDiv();
            const mapRect = mapDiv.getBoundingClientRect();
            
            menu.style.position = 'fixed';
            menu.style.left = `${mapRect.left + pixel.x}px`;
            menu.style.top = `${mapRect.top + pixel.y}px`;
            menu.style.display = 'block';
            
            // メニューアイテムのクリックイベント
            menu.querySelectorAll('.context-menu-item').forEach(item => {
                item.addEventListener('click', (e) => {
                    const action = item.dataset.action;
                    this.handleContextMenuAction(action, monitorId);
                    menu.remove();
                    overlay.setMap(null);
                });
            });
            
            // 画面外クリックで閉じる
            setTimeout(() => {
                document.addEventListener('click', () => {
                    menu.remove();
                    overlay.setMap(null);
                }, { once: true });
            }, 100);
        };
        overlay.draw = () => {};
    }
    
    // コンテキストメニューのアクションを処理
    handleContextMenuAction(action, monitorId) {
        const monitor = this.monitors.get(monitorId);
        if (!monitor) return;
        
        switch (action) {
            case 'edit':
                if (window.uiManager) {
                    window.uiManager.editMonitor(monitorId);
                }
                break;
                
            case 'duplicate':
                // モニターを複製
                const offset = 20; // メートル単位でオフセット
                const newPosition = google.maps.geometry.spherical.computeOffset(
                    new google.maps.LatLng(monitor.position.lat, monitor.position.lng),
                    offset,
                    45 // 北東方向
                );
                
                this.addMonitor(
                    { lat: newPosition.lat(), lng: newPosition.lng() },
                    `${monitor.name} (コピー)`,
                    monitor.widthMm,
                    monitor.heightMm,
                    monitor.direction
                );
                
                utils.showToast('モニターを複製しました', 'success');
                break;
                
            case 'delete':
                if (confirm(`「${monitor.name}」を削除しますか？`)) {
                    this.removeMonitor(monitorId);
                    utils.showToast('モニターを削除しました', 'success');
                }
                break;
        }
    }
}
// グローバルに公開
window.MapManager = MapManager;
