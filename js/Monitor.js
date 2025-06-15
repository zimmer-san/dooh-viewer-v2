// モニタークラス（将来の拡張用）
class Monitor {
    constructor(options) {
        this.id = options.id;
        this.name = options.name || `モニター${options.id}`;
        this.position = options.position;
        this.widthMm = options.widthMm;
        this.heightMm = options.heightMm;
        this.direction = options.direction || 0;
        
        // 計算値
        this.widthM = utils.mmToM(this.widthMm);
        this.heightM = utils.mmToM(this.heightMm);
        this.viewRadius = this.calculateViewRadius();
        
        // 地図要素
        this.marker = null;
        this.viewArea = null;
        this.directionHandle = null;
        
        // 状態
        this.isSelected = false;
        this.isEditing = false;
    }
    
    // 視認半径を計算
    calculateViewRadius() {
        // 幅(m) × 高さ(m) × 7 = 視認半径(m)
        const widthM = this.widthMm / 1000;
        const heightM = this.heightMm / 1000;
        return widthM * heightM * (window.APP_CONFIG ? window.APP_CONFIG.VIEW_AREA.MULTIPLIER : 7);
    }
    
    // 視認エリアの面積を計算
    calculateArea() {
        const angleRad = ((window.APP_CONFIG ? window.APP_CONFIG.VIEW_AREA.VIEW_ANGLE : 120) * Math.PI) / 180;
        return (this.viewRadius * this.viewRadius * angleRad) / 2;
    }
    
    // 扇形の頂点を取得
    getSectorPoints(steps = 30) {
        const points = [this.position];
        const viewAngle = window.APP_CONFIG ? window.APP_CONFIG.VIEW_AREA.VIEW_ANGLE : 120;
        const startAngle = this.direction - (viewAngle / 2);
        const endAngle = this.direction + (viewAngle / 2);
        
        for (let i = 0; i <= steps; i++) {
            const angle = startAngle + (endAngle - startAngle) * (i / steps);
            if (typeof google === 'undefined' || !google.maps || !google.maps.geometry) {
                console.warn('Google Maps API is not loaded yet');
                return [];
            }
            const point = google.maps.geometry.spherical.computeOffset(
                new google.maps.LatLng(this.position.lat, this.position.lng),
                this.viewRadius,
                angle
            );
            points.push({
                lat: point.lat(),
                lng: point.lng()
            });
        }
        
        points.push(this.position);
        return points;
    }
    
    // 方向を更新
    updateDirection(newDirection) {
        this.direction = utils.normalizeAngle(newDirection);
    }
    
    // 位置を更新
    updatePosition(newPosition) {
        this.position = newPosition;
    }
    
    // サイズを更新
    updateSize(widthMm, heightMm) {
        this.widthMm = widthMm;
        this.heightMm = heightMm;
        this.widthM = utils.mmToM(widthMm);
        this.heightM = utils.mmToM(heightMm);
        this.viewRadius = this.calculateViewRadius();
    }
    
    // データをエクスポート
    toJSON() {
        return {
            id: this.id,
            name: this.name,
            position: this.position,
            widthMm: this.widthMm,
            heightMm: this.heightMm,
            direction: this.direction
        };
    }
    
    // データからインポート
    static fromJSON(data) {
        return new Monitor(data);
    }
}
// グローバルに公開
window.Monitor = Monitor;
