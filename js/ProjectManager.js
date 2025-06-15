// プロジェクト管理クラス（基本実装）
class ProjectManager {
    constructor() {
        this.currentProject = null;
    }
    
    // プロジェクトを作成
    createProject(name) {
        return {
            id: Date.now().toString(),
            name: name,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            author: 'ユーザー', // TODO: ユーザー管理
            monitors: [],
            obstacles: [],
            settings: {
                gridSize: APP_CONFIG.calculation.defaultGridSize
            }
        };
    }
    
    // プロジェクトを保存
    saveProject(name, mapManager) {
        const project = this.createProject(name);
        
        // モニターデータを収集
        const monitors = mapManager.getMonitors();
        project.monitors = monitors.map(monitor => ({
            id: monitor.id,
            name: monitor.name,
            position: monitor.position,
            widthMm: monitor.widthMm,
            heightMm: monitor.heightMm,
            direction: monitor.direction
        }));
        
        // TODO: 障害物データを収集
        
        // 設定を保存
        const gridSize = document.getElementById('gridSize').value;
        project.settings.gridSize = parseFloat(gridSize);
        
        // ローカルストレージに保存
        const key = APP_CONFIG.storage.projectPrefix + project.id;
        utils.Storage.save(key, project);
        
        this.currentProject = project;
        return project;
    }
    
    // プロジェクトを読み込み
    loadProject(projectId, mapManager) {
        const key = APP_CONFIG.STORAGE.PROJECT_PREFIX + projectId;
        const project = utils.Storage.load(key);
        
        if (!project) {
            throw new Error('プロジェクトが見つかりません');
        }
        
        // 既存のデータをクリア
        mapManager.clearAll();
        
        // モニターを復元
        project.monitors.forEach(monitorData => {
            mapManager.addMonitor(
                monitorData.position,
                monitorData.name,
                monitorData.widthMm,
                monitorData.heightMm,
                monitorData.direction
            );
        });
        
        // TODO: 障害物を復元
        
        // 設定を復元
        if (project.settings.gridSize) {
            document.getElementById('gridSize').value = project.settings.gridSize;
        }
        
        this.currentProject = project;
        return project;
    }
    
    // プロジェクト一覧を取得
    listProjects() {
        const keys = utils.Storage.list(APP_CONFIG.storage.projectPrefix);
        const projects = [];
        
        keys.forEach(key => {
            const project = utils.Storage.load(key);
            if (project) {
                projects.push({
                    id: project.id,
                    name: project.name,
                    createdAt: project.createdAt,
                    updatedAt: project.updatedAt,
                    monitorCount: project.monitors.length
                });
            }
        });
        
        // 更新日時でソート（新しい順）
        projects.sort((a, b) => {
            return new Date(b.updatedAt) - new Date(a.updatedAt);
        });
        
        return projects;
    }
    
    // プロジェクトを削除
    deleteProject(projectId) {
        const key = APP_CONFIG.STORAGE.PROJECT_PREFIX + projectId;
        return utils.Storage.remove(key);
    }
    
    // プロジェクトをエクスポート（JSON）
    exportProject(project) {
        const dataStr = JSON.stringify(project, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
        
        const fileName = utils.generateFileName(project.name, 'json');
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', fileName);
        linkElement.click();
    }
    
    // プロジェクトをインポート（JSON）
    importProject(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = (e) => {
                try {
                    const project = JSON.parse(e.target.result);
                    // バリデーション
                    if (!project.name || !project.monitors) {
                        throw new Error('無効なプロジェクトファイルです');
                    }
                    resolve(project);
                } catch (error) {
                    reject(error);
                }
            };
            
            reader.onerror = () => {
                reject(new Error('ファイルの読み込みに失敗しました'));
            };
            
            reader.readAsText(file);
        });
    }
}
// グローバルに公開
window.ProjectManager = ProjectManager;
