// UI管理クラス
class UIManager {
    constructor(mapManager) {
        this.mapManager = mapManager;
        this.modal = null;
        this.currentPosition = null;
        
        this.initializeUI();
    }
    
    // UIを初期化
    initializeUI() {
        // モーダル要素を取得
        this.modal = document.getElementById('monitorModal');
        
        // イベントリスナーを設定
        this.setupEventListeners();
        
        // 設定を読み込み
        this.loadSettings();
        
        // 障害物ボタンを追加
        this.setupObstacleButton();
    }
    
    // イベントリスナーを設定
    setupEventListeners() {
        // ヘッダーボタン
        document.getElementById('clearAllBtn').addEventListener('click', () => {
            this.handleClearAll();
        });
        
        document.getElementById('calculateBtn').addEventListener('click', () => {
            this.handleCalculate();
        });
        
        // プロジェクト管理
        document.getElementById('saveProjectBtn').addEventListener('click', () => {
            this.handleSaveProject();
        });
        
        document.getElementById('loadProjectBtn').addEventListener('click', () => {
            this.handleLoadProject();
        });
        
        // モーダル
        const modalClose = this.modal.querySelector('.modal-close');
        modalClose.addEventListener('click', () => {
            this.hideMonitorModal();
        });
        
        document.getElementById('cancelMonitorBtn').addEventListener('click', () => {
            this.hideMonitorModal();
        });
        
        document.getElementById('addMonitorBtn').addEventListener('click', () => {
            this.handleAddMonitor();
        });
        
        // モーダル外クリックで閉じる
        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) {
                this.hideMonitorModal();
            }
        });
        
        // フォームのEnterキー制御
        document.getElementById('monitorForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleAddMonitor();
        });
        
        // 設定変更
        document.getElementById('gridSize').addEventListener('change', (e) => {
            this.handleGridSizeChange(e.target.value);
        });
    }
    
    // モニター追加モーダルを表示
    showMonitorModal(position) {
        this.currentPosition = position;
        this.modal.classList.add('active');
        
        // フォームをリセット
        document.getElementById('monitorName').value = '';
        document.getElementById('monitorWidth').value = APP_CONFIG.MONITOR.DEFAULT_WIDTH;
        document.getElementById('monitorHeight').value = APP_CONFIG.MONITOR.DEFAULT_HEIGHT;
        
        // 最初の入力フィールドにフォーカス
        setTimeout(() => {
            document.getElementById('monitorName').focus();
        }, 100);
    }
    
    // モニター追加モーダルを非表示
    hideMonitorModal() {
        this.modal.classList.remove('active');
        this.currentPosition = null;
    }
    
    // モニターを追加
    handleAddMonitor() {
        if (!this.currentPosition) return;
        
        const name = document.getElementById('monitorName').value.trim();
        const widthM = parseFloat(document.getElementById('monitorWidth').value);
        const heightM = parseFloat(document.getElementById('monitorHeight').value);
        
        if (widthM < 0.1 || heightM < 0.1) {
            utils.showToast('幅と高さは0.1m以上で入力してください', 'error');
            return;
        }
        
        // mからmmに変換
        const widthMm = widthM * 1000;
        const heightMm = heightM * 1000;
        
        const monitor = this.mapManager.addMonitor(
            this.currentPosition,
            name,
            widthMm,
            heightMm,
            APP_CONFIG.MONITOR.DEFAULT_DIRECTION
        );
        
        if (monitor) {
            this.hideMonitorModal();
            utils.showToast(`${monitor.name}を追加しました`, 'success');
        } else {
            console.error('[UIManager] Failed to add monitor');
            utils.showToast('モニターの追加に失敗しました', 'error');
        }
    }
    
    // モニターリストを更新
    updateMonitorList() {
        const container = document.getElementById('monitorList');
        const monitors = this.mapManager.getMonitors();
        
        if (monitors.length === 0) {
            container.innerHTML = '<p class="empty-state">モニターが配置されていません</p>';
            return;
        }
        
        container.innerHTML = '';
        
        monitors.forEach(monitor => {
            const item = document.createElement('div');
            item.className = 'monitor-item';
            if (monitor.id === this.mapManager.selectedMonitor) {
                item.classList.add('selected');
            }
            
            item.innerHTML = `
                <div class="monitor-content">
                    <div class="monitor-info">
                        <h4 class="monitor-name" contenteditable="true" data-monitor-id="${monitor.id}">${monitor.name}</h4>
                        <p>サイズ: ${(monitor.widthMm/1000).toFixed(1)}m × ${(monitor.heightMm/1000).toFixed(1)}m</p>
                        <p>視認半径: ${monitor.viewRadius.toFixed(1)}m</p>
                        <p>方向: ${Math.round(monitor.direction)}°</p>
                    </div>
                    <div class="monitor-actions">
                        <button class="btn-delete-monitor" data-monitor-id="${monitor.id}" title="削除">
                            <span class="icon">🗑️</span>
                        </button>
                    </div>
                </div>
            `;
            
            // クリックイベント
            item.addEventListener('click', (e) => {
                // モニター名の編集中はクリックイベントを無効化
                if (e.target.classList.contains('monitor-name')) {
                    e.stopPropagation();
                    return;
                }
                // 削除ボタンのクリックは無効化
                if (e.target.closest('.btn-delete-monitor')) {
                    e.stopPropagation();
                    return;
                }
                this.mapManager.selectMonitor(monitor.id);
            });
            
            // 削除ボタンのクリックイベント
            const deleteBtn = item.querySelector('.btn-delete-monitor');
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.handleDeleteMonitor(monitor.id);
            });
            
            // モニター名の編集イベント
            const nameElement = item.querySelector('.monitor-name');
            
            // 編集開始時
            nameElement.addEventListener('focus', (e) => {
                // テキストを選択
                const range = document.createRange();
                range.selectNodeContents(e.target);
                const sel = window.getSelection();
                sel.removeAllRanges();
                sel.addRange(range);
            });
            
            // 編集完了時
            nameElement.addEventListener('blur', (e) => {
                const newName = e.target.textContent.trim();
                const monitorId = parseInt(e.target.dataset.monitorId);
                const monitor = this.mapManager.monitors.get(monitorId);
                
                if (monitor && newName && newName !== monitor.name) {
                    monitor.name = newName;
                    monitor.marker.setTitle(newName);
                    utils.showToast('モニター名を更新しました', 'success');
                } else if (!newName) {
                    // 空の場合は元の名前に戻す
                    e.target.textContent = monitor.name;
                }
            });
            
            // Enterキーで編集完了
            nameElement.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    e.target.blur();
                }
            });
            
            // ダブルクリックで編集（将来実装）
            item.addEventListener('dblclick', () => {
                this.editMonitor(monitor.id);
            });
            
            container.appendChild(item);
        });
    }
    
    // 統計情報を更新
    updateStats() {
        const monitors = this.mapManager.getMonitors();
        const totalArea = this.mapManager.calculateTotalArea();
        const gridSize = parseFloat(document.getElementById('gridSize').value);
        const accuracy = gridSize * gridSize;
        
        document.getElementById('monitorCount').textContent = monitors.length;
        document.getElementById('totalArea').textContent = `${totalArea.toFixed(0)} m²`;
        document.getElementById('accuracy').textContent = `±${accuracy.toFixed(2)} m²`;
    }
    
    // モニターを選択
    selectMonitor(id) {
        this.updateMonitorList();
    }
    
    // モニターを編集（将来実装）
    editMonitor(id) {
        const monitor = this.mapManager.monitors.get(id);
        if (!monitor) return;
        
        // TODO: 編集モーダルを表示
        console.log('モニター編集機能は未実装です');
    }
    
    // モニターを削除
    handleDeleteMonitor(id) {
        const monitor = this.mapManager.monitors.get(id);
        if (!monitor) return;
        
        if (confirm(`「${monitor.name}」を削除しますか？`)) {
            this.mapManager.removeMonitor(id);
            utils.showToast('モニターを削除しました', 'success');
        }
    }
    
    // すべてクリア
    handleClearAll() {
        if (!confirm('すべてのモニターと障害物を削除しますか？')) {
            return;
        }
        
        this.mapManager.clearAll();
        utils.showToast('すべてクリアしました', 'success');
    }
    
    // エリア計算
    handleCalculate() {
        const monitors = this.mapManager.getMonitors();
        if (monitors.length === 0) {
            utils.showToast('モニターが配置されていません', 'warning');
            return;
        }
        
        // TODO: グリッド方式での詳細計算を実装
        const totalArea = this.mapManager.calculateTotalArea();
        const gridSize = parseFloat(document.getElementById('gridSize').value);
        
        let message = `合計視認エリア: ${totalArea.toFixed(0)} m²\n`;
        message += `モニター数: ${monitors.length}\n`;
        message += `計算グリッド: ${gridSize}m × ${gridSize}m`;
        
        alert(message);
    }
    
    // プロジェクトを保存
    handleSaveProject() {
        const projectName = document.getElementById('projectName').value.trim();
        if (!projectName) {
            utils.showToast('プロジェクト名を入力してください', 'warning');
            return;
        }
        
        // TODO: ProjectManagerを実装してデータを保存
        utils.showToast('プロジェクト保存機能は未実装です', 'info');
    }
    
    // プロジェクトを読み込み
    handleLoadProject() {
        // TODO: ProjectManagerを実装してデータを読み込み
        utils.showToast('プロジェクト読込機能は未実装です', 'info');
    }
    
    // グリッドサイズ変更
    handleGridSizeChange(value) {
        const gridSize = parseFloat(value);
        utils.Storage.save(APP_CONFIG.STORAGE.SETTINGS_KEY, { gridSize });
        this.updateStats();
        utils.showToast(`グリッドサイズを${gridSize}mに変更しました`, 'success');
    }
    
    // 設定を読み込み
    loadSettings() {
        const settings = utils.Storage.load(APP_CONFIG.STORAGE.SETTINGS_KEY);
        if (settings && settings.gridSize) {
            document.getElementById('gridSize').value = settings.gridSize;
        }
    }
    
    // 階情報を更新
    updateFloorInfo(floorName) {
        // 今後、UIに階情報を表示する機能を実装
        console.log(`[UIManager] Current floor: ${floorName}`);
        // 例: document.getElementById('currentFloor').textContent = floorName;
    }
    
    // 障害物ボタンを設定
    setupObstacleButton() {
        // 障害物描画ボタンを追加
        const headerRight = document.querySelector('.header-right');
        const obstacleBtn = document.createElement('button');
        obstacleBtn.id = 'drawObstacleBtn';
        obstacleBtn.className = 'btn btn-secondary';
        obstacleBtn.innerHTML = '<span class="icon">🚧</span> 障害物を描画';
        obstacleBtn.title = 'クリックまたはShift+クリックで障害物を描画';
        
        // デバッグボタンを追加
        const debugBtn = document.createElement('button');
        debugBtn.id = 'debugObstacleBtn';
        debugBtn.className = 'btn btn-secondary';
        debugBtn.innerHTML = '🔍';
        debugBtn.title = '障害物情報をコンソールに出力';
        debugBtn.onclick = () => this.debugObstacles();
        
        // ボタンを挿入
        headerRight.insertBefore(obstacleBtn, document.getElementById('clearAllBtn'));
        headerRight.insertBefore(debugBtn, document.getElementById('clearAllBtn'));
        
        // クリックイベント
        obstacleBtn.addEventListener('click', () => {
            if (this.mapManager.obstacleManager) {
                this.mapManager.viewAreaDragEnabled = false; // 視認エリアのドラッグを無効化
                this.mapManager.obstacleManager.startDrawing();
            }
        });
    }
    
    // 障害物リストを更新
    updateObstacleList() {
        if (!this.mapManager.obstacleManager) return;
        
        const obstacles = this.mapManager.obstacleManager.getObstacles();
        console.log(`[UIManager] Updating obstacle list: ${obstacles.length} obstacles`);
        
        // TODO: 障害物リストのUIを実装
    }
    
    // 障害物情報をデバッグ
    debugObstacles() {
        if (!this.mapManager.obstacleManager) {
            console.log('障害物マネージャーが初期化されていません');
            return;
        }
        
        const obstacles = this.mapManager.obstacleManager.getObstacles();
        console.log('=== 障害物デバッグ情報 ===');
        console.log(`障害物数: ${obstacles.length}`);
        
        obstacles.forEach((obs, idx) => {
            console.log(`\n障害物 ${idx + 1}:`);
            console.log(`  ID: ${obs.id}`);
            console.log(`  名前: ${obs.name}`);
            console.log(`  面積: ${obs.area.toFixed(2)}m²`);
            console.log(`  頂点数: ${obs.vertices ? obs.vertices.length : 0}`);
            
            if (obs.vertices) {
                console.log('  頂点座標:');
                obs.vertices.forEach((v, vIdx) => {
                    console.log(`    ${vIdx}: (${v.lat.toFixed(6)}, ${v.lng.toFixed(6)})`);
                });
            }
            
            // Google Maps APIでテストポイントをチェック
            if (obs.polygon) {
                const testPoint = this.mapManager.map.getCenter();
                const isInside = google.maps.geometry.poly.containsLocation(
                    testPoint,
                    obs.polygon
                );
                console.log(`  マップ中心点が障害物内: ${isInside}`);
            }
        });
        
        console.log('\n=== テスト計算 ===');
        const area = this.mapManager.calculateTotalArea();
        console.log(`総面積: ${area.toFixed(2)}m²`);
        
        // テストケースを実行
        this.runObstacleTest();
    }
    
    // 障害物テスト
    runObstacleTest() {
        console.log('\n=== 障害物テスト ===');
        
        const monitors = this.mapManager.getMonitors();
        const obstacles = this.mapManager.obstacleManager.getObstacles();
        
        if (monitors.length === 0 || obstacles.length === 0) {
            console.log('テストを実行するにはモニターと障害物が必要です');
            return;
        }
        
        // モニターの中心からいくつかのテストポイントを生成
        const monitor = monitors[0];
        const testPoints = [];
        
        // モニターの中心
        testPoints.push({
            name: 'モニター中心',
            point: monitor.position
        });
        
        // モニターの前方（視認範囲内）
        const frontPoint = google.maps.geometry.spherical.computeOffset(
            new google.maps.LatLng(monitor.position.lat, monitor.position.lng),
            monitor.viewRadius / 2,
            monitor.direction
        );
        testPoints.push({
            name: 'モニター前方',
            point: { lat: frontPoint.lat(), lng: frontPoint.lng() }
        });
        
        // 各テストポイントをチェック
        testPoints.forEach(test => {
            console.log(`\nテストポイント: ${test.name}`);
            console.log(`  座標: (${test.point.lat.toFixed(6)}, ${test.point.lng.toFixed(6)})`);
            
            // 視認範囲内かチェック
            const startAngle = monitor.direction - (APP_CONFIG.VIEW_AREA.VIEW_ANGLE / 2);
            const endAngle = monitor.direction + (APP_CONFIG.VIEW_AREA.VIEW_ANGLE / 2);
            const inViewArea = ViewArea.isPointInSector(test.point, monitor.position, monitor.viewRadius, startAngle, endAngle);
            console.log(`  視認範囲内: ${inViewArea ? '○' : '×'}`);
            
            // 各障害物内かチェック
            obstacles.forEach(obstacle => {
                if (obstacle.polygon) {
                    const inObstacle = google.maps.geometry.poly.containsLocation(
                        new google.maps.LatLng(test.point.lat, test.point.lng),
                        obstacle.polygon
                    );
                    console.log(`  障害物${obstacle.id}内: ${inObstacle ? '○' : '×'}`);
                }
            });
        });
    }
}
// グローバルに公開
window.UIManager = UIManager;
