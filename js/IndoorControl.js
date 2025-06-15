// インドアマップコントロールクラス
class IndoorControl {
    constructor(map) {
        this.map = map;
        this.controlDiv = null;
        this.floorButtons = [];
        this.currentBuilding = null;
        this.isVisible = false;
        
        this.createControl();
        this.setupEventListeners();
    }
    
    // コントロールを作成
    createControl() {
        // コントロールのコンテナを作成
        this.controlDiv = document.createElement('div');
        this.controlDiv.className = 'indoor-control';
        this.controlDiv.style.cssText = `
            background-color: white;
            box-shadow: 0 2px 6px rgba(0,0,0,.3);
            border-radius: 3px;
            margin: 10px;
            padding: 10px;
            display: none;
            max-height: 300px;
            overflow-y: auto;
        `;
        
        // タイトル
        const title = document.createElement('div');
        title.style.cssText = `
            font-weight: bold;
            margin-bottom: 8px;
            padding-bottom: 8px;
            border-bottom: 1px solid #e0e0e0;
        `;
        title.textContent = '階の選択';
        this.controlDiv.appendChild(title);
        
        // フロアボタンのコンテナ
        this.floorsContainer = document.createElement('div');
        this.floorsContainer.style.cssText = `
            display: flex;
            flex-direction: column;
            gap: 4px;
        `;
        this.controlDiv.appendChild(this.floorsContainer);
        
        // 地図にコントロールを追加
        this.controlDiv.index = 1;
        // ControlPosition.RIGHT_TOP = 7
        this.map.controls[7].push(this.controlDiv);
    }
    
    // イベントリスナーを設定
    setupEventListeners() {
        console.log('[IndoorControl] Setting up event listeners');
        
        // インドアマップの表示が変更されたとき
        this.map.addListener('indoor_changed', () => {
            console.log('[IndoorControl] Indoor changed event received');
            this.updateControl();
        });
        
        // ズーム変更時にもチェック
        this.map.addListener('zoom_changed', () => {
            const zoom = this.map.getZoom();
            if (zoom >= 18) {
                setTimeout(() => {
                    this.updateControl();
                }, 500);
            }
        });
    }
    
    // コントールを更新
    updateControl() {
        console.log('[IndoorControl] Updating control');
        const indoorDisplay = this.map.getIndoorDisplay();
        
        if (!indoorDisplay) {
            console.log('[IndoorControl] No indoor display');
            this.hide();
            return;
        }
        
        const building = indoorDisplay.getBuilding();
        
        if (!building) {
            console.log('[IndoorControl] No building');
            this.hide();
            return;
        }
        
        console.log('[IndoorControl] Building found:', building.name || 'Unknown');
        
        // 建物が変わった場合のみ更新
        if (this.currentBuilding !== building) {
            this.currentBuilding = building;
            this.updateFloorButtons();
        }
        
        this.show();
        this.updateActiveFloor();
    }
    
    // フロアボタンを更新
    updateFloorButtons() {
        // 既存のボタンをクリア
        this.floorsContainer.innerHTML = '';
        this.floorButtons = [];
        
        const indoorDisplay = this.map.getIndoorDisplay();
        const levels = this.currentBuilding.levels;
        
        // レベルを逆順でソート（上の階から表示）
        const sortedLevels = levels.sort((a, b) => b.level - a.level);
        
        sortedLevels.forEach(level => {
            const button = document.createElement('button');
            button.style.cssText = `
                padding: 8px 16px;
                border: 1px solid #dadce0;
                background-color: white;
                cursor: pointer;
                border-radius: 4px;
                transition: all 0.2s;
                font-size: 14px;
            `;
            
            // ボタンのテキスト
            button.textContent = level.shortName || level.name || `${level.level}F`;
            
            // ホバー効果
            button.addEventListener('mouseenter', () => {
                if (!button.classList.contains('active')) {
                    button.style.backgroundColor = '#f5f5f5';
                }
            });
            
            button.addEventListener('mouseleave', () => {
                if (!button.classList.contains('active')) {
                    button.style.backgroundColor = 'white';
                }
            });
            
            // クリックイベント
            button.addEventListener('click', () => {
                indoorDisplay.setLevel(level);
            });
            
            button.levelNumber = level.level;
            this.floorButtons.push(button);
            this.floorsContainer.appendChild(button);
        });
    }
    
    // アクティブな階を更新
    updateActiveFloor() {
        const indoorDisplay = this.map.getIndoorDisplay();
        const currentLevel = indoorDisplay.getLevel();
        
        this.floorButtons.forEach(button => {
            if (currentLevel && button.levelNumber === currentLevel.level) {
                button.classList.add('active');
                button.style.backgroundColor = '#1976D2';
                button.style.color = 'white';
                button.style.borderColor = '#1976D2';
            } else {
                button.classList.remove('active');
                button.style.backgroundColor = 'white';
                button.style.color = 'black';
                button.style.borderColor = '#dadce0';
            }
        });
    }
    
    // コントロールを表示
    show() {
        if (!this.isVisible) {
            this.controlDiv.style.display = 'block';
            this.isVisible = true;
        }
    }
    
    // コントロールを非表示
    hide() {
        if (this.isVisible) {
            this.controlDiv.style.display = 'none';
            this.isVisible = false;
            this.currentBuilding = null;
        }
    }
}

// グローバルに公開
window.IndoorControl = IndoorControl;