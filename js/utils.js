// ユーティリティ関数

// mmからmに変換
function mmToM(mm) {
    return mm / 1000;
}

// mからmmに変換
function mToMm(m) {
    return m * 1000;
}

// 角度を正規化（0-360度）
function normalizeAngle(angle) {
    angle = angle % 360;
    if (angle < 0) angle += 360;
    return angle;
}

// 2点間の距離を計算（緯度経度）
function calculateDistance(point1, point2) {
    // Google Maps APIが読み込まれていない場合は0を返す
    if (typeof google === 'undefined' || !google.maps || !google.maps.geometry) {
        console.warn('Google Maps API is not loaded yet');
        return 0;
    }
    return google.maps.geometry.spherical.computeDistanceBetween(
        new google.maps.LatLng(point1.lat, point1.lng),
        new google.maps.LatLng(point2.lat, point2.lng)
    );
}

// 日時フォーマット
function formatDateTime(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    
    return `${year}${month}${day}_${hours}${minutes}${seconds}`;
}

// ファイル名を生成
function generateFileName(prefix, extension) {
    const timestamp = formatDateTime();
    return `${prefix}_${timestamp}.${extension}`;
}

// デバウンス関数
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// トースト通知
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.add('show');
    }, 10);
    
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            document.body.removeChild(toast);
        }, window.APP_CONFIG ? window.APP_CONFIG.UI.ANIMATION_DURATION : 300);
    }, window.APP_CONFIG ? window.APP_CONFIG.UI.TOAST_DURATION : 3000);
}

// プログレス表示
class ProgressIndicator {
    constructor(title = '処理中...') {
        this.container = document.createElement('div');
        this.container.className = 'progress-container';
        this.container.innerHTML = `
            <div class="progress-title">${title}</div>
            <div class="progress-bar">
                <div class="progress-fill" style="width: 0%"></div>
            </div>
            <div class="progress-text">0%</div>
        `;
        document.body.appendChild(this.container);
    }
    
    update(percent, text = null) {
        const fill = this.container.querySelector('.progress-fill');
        const progressText = this.container.querySelector('.progress-text');
        
        fill.style.width = `${percent}%`;
        progressText.textContent = text || `${Math.round(percent)}%`;
    }
    
    close() {
        this.container.remove();
    }
}

// ローカルストレージ操作
const Storage = {
    save(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (e) {
            console.error('ローカルストレージへの保存に失敗しました:', e);
            return false;
        }
    },
    
    load(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (e) {
            console.error('ローカルストレージからの読み込みに失敗しました:', e);
            return null;
        }
    },
    
    remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (e) {
            console.error('ローカルストレージからの削除に失敗しました:', e);
            return false;
        }
    },
    
    list(prefix) {
        const items = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key.startsWith(prefix)) {
                items.push(key);
            }
        }
        return items;
    }
};

// エクスポート（ES6モジュールを使用しない場合のグローバル公開）
window.utils = {
    mmToM,
    mToMm,
    normalizeAngle,
    calculateDistance,
    formatDateTime,
    generateFileName,
    debounce,
    showToast,
    ProgressIndicator,
    Storage
};