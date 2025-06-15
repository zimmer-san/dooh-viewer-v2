// config.js - Google Mapsに依存しない設定ファイル
console.log('[Config] Loading configuration...');

window.APP_CONFIG = {
    // 基本的な数値設定
    DEFAULT_ZOOM: 17,
    MIN_ZOOM: 10,
    MAX_ZOOM: 21,
    DEFAULT_CENTER: { lat: 35.6812, lng: 139.7671 }, // 東京駅
    
    // マップタイプ（文字列として保存）
    MAP_TYPE_ROADMAP: 'roadmap',
    MAP_TYPE_SATELLITE: 'satellite',
    MAP_TYPE_HYBRID: 'hybrid',
    MAP_TYPE_TERRAIN: 'terrain',
    
    // 視認エリアの基本設定
    VIEW_AREA: {
        MULTIPLIER: 7,
        VIEW_ANGLE: 120,
        FILL_COLOR: '#2196F3',
        FILL_OPACITY: 0.3,
        STROKE_COLOR: '#1976D2',
        STROKE_OPACITY: 0.8,
        STROKE_WEIGHT: 2,
        SELECTED_FILL_COLOR: '#4CAF50',
        SELECTED_STROKE_COLOR: '#388E3C',
        OVERLAP_FILL_COLOR: '#FF9800',
        OVERLAP_STROKE_COLOR: '#F57C00',
        // モニターごとの色（最大10色）
        MONITOR_COLORS: [
            '#2196F3', // Blue
            '#4CAF50', // Green
            '#FF9800', // Orange
            '#9C27B0', // Purple
            '#F44336', // Red
            '#00BCD4', // Cyan
            '#FFEB3B', // Yellow
            '#795548', // Brown
            '#607D8B', // Blue Grey
            '#E91E63'  // Pink
        ]
    },
    
    // モニターの基本設定
    MONITOR: {
        DEFAULT_WIDTH: 2, // m
        DEFAULT_HEIGHT: 1, // m
        DEFAULT_DIRECTION: 0,
        MARKER_SCALE: 10,
        MARKER_COLOR: '#F44336',
        HANDLE_COLOR: '#FFFFFF',
        TEMP_MARKER_COLOR: '#FFC107'
    },
    
    // 障害物の基本設定
    OBSTACLE: {
        FILL_COLOR: '#424242',
        FILL_OPACITY: 0.6,
        STROKE_COLOR: '#212121',
        STROKE_OPACITY: 0.8,
        STROKE_WEIGHT: 2
    },
    
    // 計算設定
    CALCULATION: {
        GRID_SIZES: [0.05, 0.1, 0.15, 0.2],
        DEFAULT_GRID_SIZE: 0.1,
        MAX_GRID_COUNT: 2000000,
        PROGRESS_UPDATE_INTERVAL: 100
    },
    
    // ストレージ設定
    STORAGE: {
        PROJECT_PREFIX: 'dooh_project_',
        SETTINGS_KEY: 'dooh_settings',
        MAX_PROJECTS: 50
    },
    
    // UI設定
    UI: {
        ANIMATION_DURATION: 300,
        TOAST_DURATION: 3000,
        AUTO_SAVE_INTERVAL: 30000
    },
    
    // Google Maps定数の数値（API読み込み前でも使用可能）
    SYMBOL_PATH: {
        CIRCLE: 0,
        FORWARD_CLOSED_ARROW: 1,
        FORWARD_OPEN_ARROW: 2,
        BACKWARD_CLOSED_ARROW: 3,
        BACKWARD_OPEN_ARROW: 4
    },
    
    ANIMATION: {
        BOUNCE: 1,
        DROP: 2
    },
    
    MAP_TYPE_CONTROL_STYLE: {
        DEFAULT: 0,
        HORIZONTAL_BAR: 1,
        DROPDOWN_MENU: 2
    },
    
    CONTROL_POSITION: {
        TOP_LEFT: 1,
        TOP_CENTER: 2,
        TOP_RIGHT: 3,
        LEFT_CENTER: 4,
        LEFT_TOP: 5,
        LEFT_BOTTOM: 6,
        RIGHT_TOP: 7,
        RIGHT_CENTER: 8,
        RIGHT_BOTTOM: 9,
        BOTTOM_LEFT: 10,
        BOTTOM_CENTER: 11,
        BOTTOM_RIGHT: 12
    }
};

// Google Maps関連の設定を取得する関数（Google Maps API読み込み後に使用）
APP_CONFIG.getMapOptions = function() {
    return {
        zoom: this.DEFAULT_ZOOM,
        center: this.DEFAULT_CENTER,
        mapTypeId: this.MAP_TYPE_ROADMAP,
        disableDefaultUI: false,
        zoomControl: true,
        mapTypeControl: true,
        scaleControl: true,
        streetViewControl: true,
        rotateControl: false,
        fullscreenControl: true,
        // インドアマップを有効化
        indoorPicker: true,
        mapTypeControlOptions: {
            style: this.MAP_TYPE_CONTROL_STYLE.HORIZONTAL_BAR,
            position: this.CONTROL_POSITION.TOP_RIGHT,
            mapTypeIds: [this.MAP_TYPE_ROADMAP, this.MAP_TYPE_SATELLITE, this.MAP_TYPE_HYBRID]
        },
        styles: [
            {
                featureType: 'poi.business',
                elementType: 'labels',
                stylers: [{ visibility: 'on' }]
            },
            // インドアマップを強調表示
            {
                featureType: 'indoor',
                elementType: 'geometry',
                stylers: [{ visibility: 'on' }]
            },
            {
                featureType: 'indoor',
                elementType: 'labels',
                stylers: [{ visibility: 'on' }]
            }
        ]
    };
};

// マーカーアイコン設定を取得する関数
APP_CONFIG.getMarkerIcon = function(type, color) {
    if (!type) type = 'monitor';
    
    const baseIcon = {
        scale: this.MONITOR.MARKER_SCALE,
        fillOpacity: 1,
        strokeWeight: 2
    };
    
    switch (type) {
        case 'monitor':
            return {
                path: this.SYMBOL_PATH.CIRCLE,
                scale: baseIcon.scale,
                fillColor: color || this.MONITOR.MARKER_COLOR,
                fillOpacity: baseIcon.fillOpacity,
                strokeColor: '#ffffff',
                strokeWeight: baseIcon.strokeWeight
            };
        case 'handle':
            return {
                path: this.SYMBOL_PATH.CIRCLE,
                scale: 8,
                fillColor: this.MONITOR.HANDLE_COLOR,
                fillOpacity: baseIcon.fillOpacity,
                strokeColor: '#666666',
                strokeWeight: baseIcon.strokeWeight
            };
        case 'temp':
            return {
                path: this.SYMBOL_PATH.CIRCLE,
                scale: 8,
                fillColor: this.MONITOR.TEMP_MARKER_COLOR,
                fillOpacity: 0.8,
                strokeColor: '#F57C00',
                strokeWeight: baseIcon.strokeWeight
            };
        case 'search':
            return {
                path: this.SYMBOL_PATH.BACKWARD_CLOSED_ARROW,
                scale: 6,
                fillColor: '#4285F4',
                fillOpacity: 1,
                strokeColor: '#ffffff',
                strokeWeight: 2,
                anchor: { x: 0, y: 6 }
            };
        default:
            return baseIcon;
    }
};

// アニメーション設定を取得する関数
APP_CONFIG.getAnimation = function(type) {
    if (!type) type = 'bounce';
    
    switch (type) {
        case 'bounce':
            return this.ANIMATION.BOUNCE;
        case 'drop':
            return this.ANIMATION.DROP;
        default:
            return null;
    }
};

// ポリゴン設定を取得する関数
APP_CONFIG.getPolygonOptions = function(type, isSelected) {
    if (!type) type = 'viewArea';
    
    const options = {
        strokeWeight: this.VIEW_AREA.STROKE_WEIGHT,
        strokeOpacity: this.VIEW_AREA.STROKE_OPACITY,
        fillOpacity: this.VIEW_AREA.FILL_OPACITY,
        clickable: true,
        draggable: false,
        editable: false
    };
    
    if (type === 'viewArea') {
        if (isSelected) {
            options.fillColor = this.VIEW_AREA.SELECTED_FILL_COLOR;
            options.strokeColor = this.VIEW_AREA.SELECTED_STROKE_COLOR;
        } else {
            options.fillColor = this.VIEW_AREA.FILL_COLOR;
            options.strokeColor = this.VIEW_AREA.STROKE_COLOR;
        }
    } else if (type === 'obstacle') {
        options.fillColor = this.OBSTACLE.FILL_COLOR;
        options.strokeColor = this.OBSTACLE.STROKE_COLOR;
        options.fillOpacity = this.OBSTACLE.FILL_OPACITY;
        options.strokeOpacity = this.OBSTACLE.STROKE_OPACITY;
        options.draggable = true;
        options.editable = true;
    }
    
    return options;
};

console.log('[Config] Configuration loaded successfully');
console.log('[Config] window.APP_CONFIG available:', window.APP_CONFIG !== undefined);