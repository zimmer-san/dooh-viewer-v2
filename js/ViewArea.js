// 視認エリア計算クラス
class ViewArea {
    // グリッド方式で複数モニターの総面積を計算
    static calculateTotalArea(monitors, gridSize = 0.15, obstacles = []) {
        console.log('[ViewArea] calculateTotalArea called with:', {
            monitors: monitors.length,
            gridSize: gridSize,
            obstacles: obstacles.length
        });
        
        if (monitors.length === 0) return 0;
        
        // 単一モニターでも障害物がある場合はグリッド計算を使用
        if (monitors.length === 1 && obstacles.length === 0) {
            const monitor = monitors[0];
            const radius = monitor.viewRadius;
            const angleRad = ((window.APP_CONFIG ? window.APP_CONFIG.VIEW_AREA.VIEW_ANGLE : 120) * Math.PI) / 180;
            const area = (radius * radius * angleRad) / 2;
            console.log('[ViewArea] Single monitor without obstacles, area:', area.toFixed(2));
            return area;
        }
        
        // 障害物がある場合または複数モニターの場合はグリッド方式で計算
        return this.calculateAreaWithGrid(monitors, gridSize, obstacles);
    }
    
    // 点が扇形内にあるか判定
    static isPointInSector(point, sectorCenter, sectorRadius, startAngle, endAngle) {
        // 中心からの距離をチェック
        const distance = utils.calculateDistance(point, sectorCenter);
        if (distance > sectorRadius) return false;
        
        // 角度をチェック
        if (typeof google === 'undefined' || !google.maps || !google.maps.geometry) {
            console.warn('Google Maps API is not loaded yet');
            return false;
        }
        const angle = google.maps.geometry.spherical.computeHeading(
            new google.maps.LatLng(sectorCenter.lat, sectorCenter.lng),
            new google.maps.LatLng(point.lat, point.lng)
        );
        
        const normalizedAngle = utils.normalizeAngle(angle);
        const normalizedStart = utils.normalizeAngle(startAngle);
        const normalizedEnd = utils.normalizeAngle(endAngle);
        
        // 角度範囲内かチェック
        if (normalizedStart <= normalizedEnd) {
            return normalizedAngle >= normalizedStart && normalizedAngle <= normalizedEnd;
        } else {
            // 0度をまたぐ場合
            return normalizedAngle >= normalizedStart || normalizedAngle <= normalizedEnd;
        }
    }
    
    // グリッドベースの面積計算
    static calculateAreaWithGrid(monitors, gridSize, obstacles = []) {
        if (monitors.length === 0) return 0;
        
        console.log(`[ViewArea] Calculating area with grid size: ${gridSize}m`);
        console.log(`[ViewArea] Obstacles passed to calculation:`, obstacles);
        
        // 障害物の詳細をログ出力
        if (obstacles.length > 0) {
            obstacles.forEach((obs, idx) => {
                console.log(`[ViewArea] Obstacle ${idx}:`);
                console.log(`  - id: ${obs.id}`);
                console.log(`  - name: ${obs.name}`);
                console.log(`  - area: ${obs.area}`);
                console.log(`  - vertices:`, obs.vertices);
            });
        }
        
        // すべてのモニターを含む境界を計算
        const bounds = this.calculateBounds(monitors);
        if (!bounds) return 0;
        
        // グリッドの範囲を計算
        const latRange = bounds.north - bounds.south;
        const lngRange = bounds.east - bounds.west;
        
        // グリッドのサイズ（緯度経度）
        const latGridSize = gridSize / 111111; // 1度 ≈ 111km
        const lngGridSize = gridSize / (111111 * Math.cos(bounds.center.lat * Math.PI / 180));
        
        // グリッド数を計算（上限を設定）
        const maxGridPerSide = 1000; // 最大1000×1000グリッド
        const latGridCount = Math.min(Math.ceil(latRange / latGridSize), maxGridPerSide);
        const lngGridCount = Math.min(Math.ceil(lngRange / lngGridSize), maxGridPerSide);
        
        console.log(`[ViewArea] Grid count: ${latGridCount} x ${lngGridCount}`);
        
        // 各グリッドをチェック
        let coveredGrids = 0;
        let totalGridsChecked = 0;
        let gridsInViewArea = 0;
        let gridsInObstacle = 0;
        let debugCounter = 0;
        const maxDebugPoints = 10; // 最初の10ポイントだけデバッグ
        
        // モニターごとのカバー率を追跡
        const monitorCoverage = new Map();
        const overlapMap = new Map(); // 重複をカウント
        monitors.forEach(monitor => {
            monitorCoverage.set(monitor.id, 0);
        });
        
        for (let i = 0; i < latGridCount; i++) {
            for (let j = 0; j < lngGridCount; j++) {
                totalGridsChecked++;
                
                // グリッドの中心点
                const gridLat = bounds.south + (i + 0.5) * latGridSize;
                const gridLng = bounds.west + (j + 0.5) * lngGridSize;
                const gridPoint = { lat: gridLat, lng: gridLng };
                
                // いずれかのモニターの視認エリア内かチェック
                let inAnyViewArea = false;
                const monitorsContainingPoint = [];
                
                for (const monitor of monitors) {
                    const startAngle = monitor.direction - (window.APP_CONFIG.VIEW_AREA.VIEW_ANGLE / 2);
                    const endAngle = monitor.direction + (window.APP_CONFIG.VIEW_AREA.VIEW_ANGLE / 2);
                    
                    if (this.isPointInSector(gridPoint, monitor.position, monitor.viewRadius, startAngle, endAngle)) {
                        inAnyViewArea = true;
                        monitorsContainingPoint.push(monitor.id);
                    }
                }
                
                // 重複をカウント
                if (monitorsContainingPoint.length > 1) {
                    const overlapKey = monitorsContainingPoint.sort().join('-');
                    overlapMap.set(overlapKey, (overlapMap.get(overlapKey) || 0) + 1);
                }
                
                if (inAnyViewArea) {
                    gridsInViewArea++;
                    
                    // 障害物チェック
                    let inObstacle = false;
                    
                    if (obstacles && obstacles.length > 0) {
                        // このグリッドポイントがどのモニターの視認範囲にあるか特定
                        let sourceMonitor = null;
                        for (const monitor of monitors) {
                            const startAngle = monitor.direction - (window.APP_CONFIG.VIEW_AREA.VIEW_ANGLE / 2);
                            const endAngle = monitor.direction + (window.APP_CONFIG.VIEW_AREA.VIEW_ANGLE / 2);
                            if (this.isPointInSector(gridPoint, monitor.position, monitor.viewRadius, startAngle, endAngle)) {
                                sourceMonitor = monitor;
                                break;
                            }
                        }
                        
                        if (!sourceMonitor) continue; // ソースモニターが特定できない場合はスキップ
                        
                        // ソースモニターの扇形境界を取得
                        const sectorBounds = this.getSectorBounds(
                            sourceMonitor.position,
                            sourceMonitor.viewRadius,
                            sourceMonitor.direction - (window.APP_CONFIG.VIEW_AREA.VIEW_ANGLE / 2),
                            sourceMonitor.direction + (window.APP_CONFIG.VIEW_AREA.VIEW_ANGLE / 2)
                        );
                        
                        for (const obstacle of obstacles) {
                            // polygonが存在するか確認
                            if (!obstacle.polygon) {
                                console.warn(`[ViewArea] Obstacle ${obstacle.id} has no polygon!`);
                                continue;
                            }
                            
                            // 障害物の境界を取得
                            const obstacleBounds = this.getPolygonBounds(obstacle.polygon);
                            
                            // 境界ボックスが交差していない場合はスキップ
                            if (!this.boundsIntersect(sectorBounds, obstacleBounds)) {
                                if (debugCounter < 3) {
                                    console.log(`[ViewArea] Obstacle ${obstacle.id} does not intersect with sector bounds, skipping`);
                                    debugCounter++;
                                }
                                continue;
                            }
                            
                            try {
                                // Google Maps APIの内外判定を使用
                                const latLng = new google.maps.LatLng(gridPoint.lat, gridPoint.lng);
                                const isInside = google.maps.geometry.poly.containsLocation(latLng, obstacle.polygon);
                                
                                if (isInside) {
                                    inObstacle = true;
                                    gridsInObstacle++;
                                    
                                    // 最初の障害物内ポイントをログ
                                    if (gridsInObstacle <= 5) {
                                        console.log(`[ViewArea] ✅ Point (${gridPoint.lat.toFixed(6)}, ${gridPoint.lng.toFixed(6)}) is INSIDE obstacle ${obstacle.id}`);
                                    }
                                    break;
                                }
                            } catch (error) {
                                console.error(`[ViewArea] Error checking obstacle ${obstacle.id}:`, error);
                            }
                        }
                    }
                    
                    if (!inObstacle) {
                        coveredGrids++;
                        // モニターごとのカバー率を更新
                        monitorsContainingPoint.forEach(monitorId => {
                            monitorCoverage.set(monitorId, monitorCoverage.get(monitorId) + 1);
                        });
                    }
                }
            }
        }
        
        // 面積を計算
        const area = coveredGrids * gridSize * gridSize;
        
        // デバッグ情報を出力
        console.log('[ViewArea] === 視認エリア計算詳細 ===');
        console.log(`総グリッドポイント数: ${totalGridsChecked}`);
        console.log(`視認エリア内のポイント数: ${gridsInViewArea}`);
        console.log(`障害物内のポイント数: ${gridsInObstacle}`);
        console.log(`有効ポイント数: ${coveredGrids}`);
        console.log(`面積: ${area.toFixed(2)}m²`);
        console.log(`障害物数: ${obstacles.length}`);
        
        // モニターごとのカバー率を表示
        console.log('各モニターカバー率:');
        monitors.forEach(monitor => {
            const points = monitorCoverage.get(monitor.id);
            console.log(`  ${monitor.name || `モニター${monitor.id}`}: ${points}ポイント`);
        });
        
        // 重複情報を表示
        if (overlapMap.size > 0) {
            console.log('重複エリア:');
            overlapMap.forEach((count, key) => {
                console.log(`  モニター${key}: ${count}ポイント`);
            });
        } else {
            console.log('重複エリア: なし');
        }
        if (obstacles.length > 0) {
            obstacles.forEach((obs, idx) => {
                console.log(`  障害物${idx + 1}: ${obs.area.toFixed(2)}m²`);
            });
        }
        console.log('[ViewArea] ================');
        
        // 障害物が正しく除外されていない場合のフォールバック
        if (obstacles.length > 0 && gridsInObstacle === 0) {
            console.warn('[ViewArea] No obstacle points detected.');
            // 障害物が視認エリアと交差しているか確認
            let hasIntersectingObstacles = false;
            for (const obstacle of obstacles) {
                if (!obstacle.polygon) continue;
                const obstacleBounds = this.getPolygonBounds(obstacle.polygon);
                if (!obstacleBounds) continue;
                
                for (const monitor of monitors) {
                    const sectorBounds = this.getSectorBounds(
                        monitor.position,
                        monitor.viewRadius,
                        monitor.direction - (window.APP_CONFIG.VIEW_AREA.VIEW_ANGLE / 2),
                        monitor.direction + (window.APP_CONFIG.VIEW_AREA.VIEW_ANGLE / 2)
                    );
                    
                    if (this.boundsIntersect(sectorBounds, obstacleBounds)) {
                        hasIntersectingObstacles = true;
                        break;
                    }
                }
                if (hasIntersectingObstacles) break;
            }
            
            if (!hasIntersectingObstacles) {
                console.log('[ViewArea] No obstacles intersect with view areas. Returning full area.');
                return area; // 障害物が視認エリアと交差していない場合は全面積を返す
            }
        }
        
        return area;
    }
    
    // 簡易的な障害物除外計算（フォールバック）
    static calculateAreaWithSimpleSubtraction(monitors, obstacles) {
        // モニターの総面積を計算
        let totalArea = 0;
        monitors.forEach(monitor => {
            const radius = monitor.viewRadius;
            const angleRad = ((window.APP_CONFIG ? window.APP_CONFIG.VIEW_AREA.VIEW_ANGLE : 120) * Math.PI) / 180;
            const area = (radius * radius * angleRad) / 2;
            totalArea += area;
        });
        
        // 障害物の総面積を減算
        let obstacleArea = 0;
        obstacles.forEach(obstacle => {
            if (obstacle.area) {
                obstacleArea += obstacle.area;
            }
        });
        
        const finalArea = Math.max(0, totalArea - obstacleArea);
        console.log(`[ViewArea] Fallback calculation: ${totalArea.toFixed(2)} - ${obstacleArea.toFixed(2)} = ${finalArea.toFixed(2)}m²`);
        
        return finalArea;
    }
    
    // ポリゴンの境界を取得
    static getPolygonBounds(polygon) {
        if (!polygon || !polygon.getPath) return null;
        
        const bounds = new google.maps.LatLngBounds();
        const path = polygon.getPath();
        
        for (let i = 0; i < path.getLength(); i++) {
            bounds.extend(path.getAt(i));
        }
        
        return {
            north: bounds.getNorthEast().lat(),
            south: bounds.getSouthWest().lat(),
            east: bounds.getNorthEast().lng(),
            west: bounds.getSouthWest().lng()
        };
    }
    
    // 扇形の境界を取得
    static getSectorBounds(center, radius, startAngle, endAngle) {
        const points = [];
        points.push(center); // 中心点
        
        // 扇形の円弧上の点を計算
        const steps = 8;
        for (let i = 0; i <= steps; i++) {
            const angle = startAngle + (endAngle - startAngle) * (i / steps);
            const point = google.maps.geometry.spherical.computeOffset(
                new google.maps.LatLng(center.lat, center.lng),
                radius,
                angle
            );
            points.push({ lat: point.lat(), lng: point.lng() });
        }
        
        // 境界を計算
        let north = -90, south = 90, east = -180, west = 180;
        points.forEach(point => {
            north = Math.max(north, point.lat);
            south = Math.min(south, point.lat);
            east = Math.max(east, point.lng);
            west = Math.min(west, point.lng);
        });
        
        return { north, south, east, west };
    }
    
    // 2つの境界が交差しているかチェック
    static boundsIntersect(bounds1, bounds2) {
        if (!bounds1 || !bounds2) return false;
        
        return !(
            bounds1.north < bounds2.south ||
            bounds1.south > bounds2.north ||
            bounds1.east < bounds2.west ||
            bounds1.west > bounds2.east
        );
    }
    
    // 点がポリゴン内にあるかチェック（Ray Casting Algorithm）
    static isPointInPolygon(point, vertices) {
        if (!vertices || vertices.length < 3) {
            console.warn('[ViewArea] Invalid polygon vertices');
            return false;
        }
        
        // デバッグ用：最初の数点だけログ出力
        if (Math.random() < 0.001) { // 0.1%の確率でログ
            console.log(`[ViewArea] Checking point (${point.lat.toFixed(6)}, ${point.lng.toFixed(6)}) against polygon with ${vertices.length} vertices`);
        }
        
        let inside = false;
        const x = point.lng;
        const y = point.lat;
        
        // エプシロン値（浮動小数点誤差対策）
        const epsilon = 1e-10;
        
        for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
            const xi = vertices[i].lng;
            const yi = vertices[i].lat;
            const xj = vertices[j].lng;
            const yj = vertices[j].lat;
            
            // 点が辺上にあるかチェック
            if (this.isPointOnLineSegment(point, vertices[i], vertices[j], epsilon)) {
                return true; // 辺上の点は内部とみなす
            }
            
            // Ray Casting
            const intersect = ((yi > y) !== (yj > y)) &&
                (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
            
            if (intersect) inside = !inside;
        }
        
        return inside;
    }
    
    // 点が線分上にあるかチェック
    static isPointOnLineSegment(point, lineStart, lineEnd, epsilon = 1e-10) {
        const x = point.lng;
        const y = point.lat;
        const x1 = lineStart.lng;
        const y1 = lineStart.lat;
        const x2 = lineEnd.lng;
        const y2 = lineEnd.lat;
        
        // 線分の長さ
        const lineLength = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1));
        if (lineLength < epsilon) return false;
        
        // 点から線分までの距離
        const distance = Math.abs((y2 - y1) * x - (x2 - x1) * y + x2 * y1 - y2 * x1) / lineLength;
        if (distance > epsilon) return false;
        
        // 点が線分の範囲内にあるかチェック
        const dotProduct = ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / (lineLength * lineLength);
        return dotProduct >= -epsilon && dotProduct <= 1 + epsilon;
    }
    
    // モニターを含む境界を計算
    static calculateBounds(monitors) {
        if (monitors.length === 0) return null;
        
        let north = -90, south = 90, east = -180, west = 180;
        
        monitors.forEach(monitor => {
            // 扇形の境界を考慮
            const radius = monitor.viewRadius;
            const center = monitor.position;
            
            // メートルを緯度経度に変換
            const latOffset = radius / 111111;
            const lngOffset = radius / (111111 * Math.cos(center.lat * Math.PI / 180));
            
            north = Math.max(north, center.lat + latOffset);
            south = Math.min(south, center.lat - latOffset);
            east = Math.max(east, center.lng + lngOffset);
            west = Math.min(west, center.lng - lngOffset);
        });
        
        // マージンを追加
        const margin = 0.0001; // 約11m
        north += margin;
        south -= margin;
        east += margin;
        west -= margin;
        
        return {
            north: north,
            south: south,
            east: east,
            west: west,
            center: {
                lat: (north + south) / 2,
                lng: (east + west) / 2
            }
        };
    }
}

// グローバルに公開
window.ViewArea = ViewArea;