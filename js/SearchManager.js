// 場所検索管理クラス
class SearchManager {
    constructor(map) {
        this.map = map;
        this.searchBox = null;
        this.autocomplete = null;
        this.markers = [];
        
        this.initializeSearch();
    }
    
    // 検索機能を初期化
    initializeSearch() {
        const input = document.getElementById('placeSearch');
        const searchButton = document.getElementById('searchButton');
        
        // Google Places Autocomplete
        if (typeof google !== 'undefined' && google.maps && google.maps.places) {
            this.autocomplete = new google.maps.places.Autocomplete(input, {
                componentRestrictions: { country: 'jp' }, // 日本に限定
                fields: ['place_id', 'geometry', 'name', 'formatted_address']
            });
            
            // 地図の表示範囲に基づいてオートコンプリートの検索範囲を設定
            this.autocomplete.bindTo('bounds', this.map);
        } else {
            console.error('Google Places API is not loaded');
            return;
        }
        
        // オートコンプリート選択時
        this.autocomplete.addListener('place_changed', () => {
            this.handlePlaceSelect();
        });
        
        // 検索ボタンクリック時
        searchButton.addEventListener('click', () => {
            this.searchPlace(input.value);
        });
        
        // エンターキーで検索
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                this.searchPlace(input.value);
            }
        });
        
        // 現在地ボタン
        const currentLocationBtn = document.getElementById('currentLocationBtn');
        currentLocationBtn.addEventListener('click', () => {
            this.showCurrentLocation();
        });
    }
    
    // オートコンプリートで場所が選択されたとき
    handlePlaceSelect() {
        const place = this.autocomplete.getPlace();
        
        if (!place.geometry || !place.geometry.location) {
            utils.showToast('場所の情報を取得できませんでした', 'error');
            return;
        }
        
        // 地図を移動
        this.moveToLocation(place.geometry.location, place.name);
    }
    
    // テキスト検索
    searchPlace(query) {
        if (!query.trim()) {
            utils.showToast('検索キーワードを入力してください', 'warning');
            return;
        }
        
        if (typeof google === 'undefined' || !google.maps || !google.maps.places) {
            utils.showToast('Google Maps APIが読み込まれていません', 'error');
            return;
        }
        
        const service = new google.maps.places.PlacesService(this.map);
        const request = {
            query: query,
            fields: ['name', 'geometry'],
            locationBias: this.map.getCenter()
        };
        
        service.textSearch(request, (results, status) => {
            if (status === (google.maps.places ? google.maps.places.PlacesServiceStatus.OK : 'OK') && results.length > 0) {
                const place = results[0];
                this.moveToLocation(place.geometry.location, place.name);
            } else {
                utils.showToast('検索結果が見つかりませんでした', 'warning');
            }
        });
    }
    
    // 指定位置に地図を移動
    moveToLocation(location, name = '') {
        // 地図をスムーズに移動
        this.map.panTo(location);
        this.map.setZoom(18);
        
        // 既存の検索マーカーを削除
        this.clearSearchMarkers();
        
        // 新しいマーカーを追加
        if (typeof google === 'undefined' || !google.maps) {
            console.error('Google Maps API is not loaded');
            return;
        }
        
        const marker = new google.maps.Marker({
            position: location,
            map: this.map,
            title: name,
            icon: APP_CONFIG.getMarkerIcon('search'),
            animation: APP_CONFIG.getAnimation('drop')
        });
        
        this.markers.push(marker);
        
        // 情報ウィンドウを表示
        if (name) {
            const infoWindow = new google.maps.InfoWindow({
                content: `<div style="padding: 8px;"><strong>${name}</strong></div>`
            });
            infoWindow.open(this.map, marker);
            
            // 3秒後に情報ウィンドウを閉じる
            setTimeout(() => {
                infoWindow.close();
            }, 3000);
        }
        
        utils.showToast(`${name || '指定位置'}に移動しました`, 'success');
    }
    
    // 現在地を表示
    showCurrentLocation() {
        if (!navigator.geolocation) {
            utils.showToast('お使いのブラウザは位置情報に対応していません', 'error');
            return;
        }
        
        const progress = new utils.ProgressIndicator('現在地を取得中...');
        
        navigator.geolocation.getCurrentPosition(
            (position) => {
                progress.close();
                const location = typeof google !== 'undefined' && google.maps ? 
                    new google.maps.LatLng(
                        position.coords.latitude,
                        position.coords.longitude
                    ) : {
                        lat: () => position.coords.latitude,
                        lng: () => position.coords.longitude
                    };
                this.moveToLocation(location, '現在地');
            },
            (error) => {
                progress.close();
                let message = '現在地を取得できませんでした';
                switch (error.code) {
                    case error.PERMISSION_DENIED:
                        message = '位置情報の使用が許可されていません';
                        break;
                    case error.POSITION_UNAVAILABLE:
                        message = '位置情報を取得できませんでした';
                        break;
                    case error.TIMEOUT:
                        message = '位置情報の取得がタイムアウトしました';
                        break;
                }
                utils.showToast(message, 'error');
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            }
        );
    }
    
    // 検索マーカーをクリア
    clearSearchMarkers() {
        this.markers.forEach(marker => {
            marker.setMap(null);
        });
        this.markers = [];
    }
    
    // 検索候補を取得（将来の拡張用）
    getSuggestions(input) {
        if (typeof google === 'undefined' || !google.maps || !google.maps.places) {
            return Promise.reject('Google Maps API is not loaded');
        }
        
        const service = new google.maps.places.AutocompleteService();
        return new Promise((resolve, reject) => {
            service.getPlacePredictions({
                input: input,
                componentRestrictions: { country: 'jp' },
                locationBias: this.map.getBounds()
            }, (predictions, status) => {
                if (status === google.maps.places.PlacesServiceStatus.OK) {
                    resolve(predictions);
                } else {
                    reject(status);
                }
            });
        });
    }
}
// グローバルに公開
window.SearchManager = SearchManager;
