// 初期化ラッパー
console.log('[Init] Loading init.js...');

// グローバル初期化フラグ
window.DOOH_VIEWER_INITIALIZED = false;

// API読み込み完了後に実行される関数
window.initApp = function() {
    console.log('[Init] initApp called, Google Maps API loaded');
    
    // Google Mapsが読み込まれていることを確認
    if (typeof google === 'undefined' || !google.maps) {
        console.error('[Init] Google Maps not loaded');
        alert('Google Maps APIの読み込みに失敗しました。');
        return;
    }
    
    // APP_CONFIGが存在することを確認
    if (typeof window.APP_CONFIG === 'undefined') {
        console.error('[Init] APP_CONFIG not loaded');
        alert('設定ファイルの読み込みに失敗しました。');
        return;
    }
    
    console.log('[Init] All dependencies loaded, starting initialization...');
    
    try {
        // 必要なクラスが存在するか確認
        const requiredClasses = ['MapManager', 'UIManager', 'Monitor', 'ViewArea', 'SearchManager', 'ProjectManager', 'ObstacleManager', 'IndoorControl'];
        const missingClasses = [];
        
        for (const className of requiredClasses) {
            if (typeof window[className] === 'undefined') {
                missingClasses.push(className);
                console.error(`[Init] Class ${className} not found`);
            } else {
                console.log(`[Init] Class ${className} loaded successfully`);
            }
        }
        
        if (missingClasses.length > 0) {
            throw new Error(`Required classes not loaded: ${missingClasses.join(', ')}`);
        }
        
        console.log('[Init] All required classes loaded');
        
        // 地図マネージャーを初期化
        const mapManager = new MapManager();
        mapManager.initialize('map');
        
        // UIマネージャーを初期化
        const uiManager = new UIManager(mapManager);
        
        // グローバルに公開（デバッグ用）
        window.mapManager = mapManager;
        window.uiManager = uiManager;
        window.DOOH_VIEWER_INITIALIZED = true;
        
        console.log('[Init] DOOH視認エリア計算ツールが正常に初期化されました');
        
        // 初期メッセージ
        if (typeof utils !== 'undefined' && utils.showToast) {
            utils.showToast('アプリケーションを起動しました', 'success');
            
            setTimeout(() => {
                utils.showToast('地図をクリックしてモニターを配置してください', 'info');
            }, 2000);
        }
        
    } catch (error) {
        console.error('[Init] Initialization error:', error);
        console.error('[Init] Stack trace:', error.stack);
        alert('アプリケーションの起動に失敗しました。\n\nError: ' + error.message);
    }
};

// エラーハンドリング
window.addEventListener('error', (event) => {
    console.error('[Global Error]', {
        message: event.message,
        source: event.filename,
        line: event.lineno,
        column: event.colno,
        error: event.error
    });
});

// ページ離脱時の確認
window.addEventListener('beforeunload', (event) => {
    if (window.DOOH_VIEWER_INITIALIZED && window.mapManager) {
        const monitors = window.mapManager.getMonitors ? window.mapManager.getMonitors() : [];
        if (monitors.length > 0) {
            event.preventDefault();
            event.returnValue = '編集中のデータがあります。ページを離れますか？';
        }
    }
});

console.log('[Init] init.js loaded successfully');