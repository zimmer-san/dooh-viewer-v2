// エラーハンドリングとデバッグ
(function() {
    console.log('[Error Handler] Loading error handler...');
    
    // APP_CONFIGの存在を確認
    if (typeof window.APP_CONFIG === 'undefined') {
        console.warn('[Error Handler] APP_CONFIG not loaded yet');
    }
    
    // グローバルエラーハンドラー
    window.addEventListener('error', function(event) {
        console.error('[Global Error]', {
            message: event.message,
            source: event.filename,
            line: event.lineno,
            column: event.colno,
            error: event.error,
            stack: event.error ? event.error.stack : 'No stack trace'
        });
        
        // config.js関連のエラーを特定
        if (event.filename && event.filename.includes('config.js')) {
            console.error('[Config Error] Error in config.js at line', event.lineno);
            console.error('[Config Error] Full error:', event.error);
        }
    });
    
    // 未処理のPromiseエラー
    window.addEventListener('unhandledrejection', function(event) {
        console.error('[Unhandled Promise Rejection]', event.reason);
    });
    
    // スクリプト読み込み状況を追跡
    const scripts = document.querySelectorAll('script');
    scripts.forEach((script, index) => {
        if (script.src) {
            script.addEventListener('load', function() {
                console.log(`[Script Loaded] ${script.src}`);
            });
            script.addEventListener('error', function() {
                console.error(`[Script Error] Failed to load: ${script.src}`);
            });
        }
    });
    
    console.log('[Error Handler] Error handler loaded successfully');
})();