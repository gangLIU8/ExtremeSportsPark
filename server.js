const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

// 配置上传存储
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'models/');
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        cb(null, 'video_' + Date.now() + ext);
    }
});

const upload = multer({ 
    storage: storage,
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['video/mp4', 'video/webm', 'video/ogg'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('只支持视频文件'));
        }
    }
});

// 静态文件
app.use(express.static('..'));
app.use(express.json());

// 获取视频列表
app.get('/api/videos', (req, res) => {
    const modelsDir = path.join(__dirname, 'models');
    fs.readdir(modelsDir, (err, files) => {
        if (err) {
            return res.json({ videos: [] });
        }
        const videos = files.filter(f => f.endsWith('.mp4') || f.endsWith('.webm'));
        res.json({ videos });
    });
});

// 上传视频
app.post('/api/upload', upload.single('video'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: '没有上传文件' });
    }
    res.json({ 
        success: true, 
        filename: req.file.filename,
        message: '上传成功'
    });
});

// 删除视频
app.delete('/api/videos/:filename', (req, res) => {
    const filepath = path.join(__dirname, 'models', req.params.filename);
    fs.unlink(filepath, (err) => {
        if (err) {
            return res.status(500).json({ error: '删除失败' });
        }
        res.json({ success: true, message: '删除成功' });
    });
});

// 获取视频配置
app.get('/api/config', (req, res) => {
    const configPath = path.join(__dirname, 'video-config.json');
    if (fs.existsSync(configPath)) {
        const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        res.json(config);
    } else {
        res.json({ screen: 'models/football2.mp4', screen001: 'models/football2.mp4' });
    }
});

// 设置视频配置
app.post('/api/config', (req, res) => {
    const { screen, screen001 } = req.body;
    const configPath = path.join(__dirname, 'video-config.json');
    fs.writeFileSync(configPath, JSON.stringify({ screen, screen001 }));
    res.json({ success: true, message: '配置已保存' });
});

// 管理后台页面
app.get('/admin', (req, res) => {
    res.send(`
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate">
    <meta http-equiv="Pragma" content="no-cache">
    <meta http-equiv="Expires" content="0">
    <title>视频管理后台</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: "Microsoft YaHei", Arial, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 40px 20px;
        }
        .container {
            max-width: 800px;
            margin: 0 auto;
            background: white;
            border-radius: 20px;
            padding: 40px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
        }
        h1 {
            color: #333;
            margin-bottom: 30px;
            text-align: center;
        }
        .upload-section {
            border: 2px dashed #667eea;
            border-radius: 12px;
            padding: 30px;
            text-align: center;
            margin-bottom: 30px;
            background: #f8f9ff;
        }
        .upload-section input[type="file"] {
            display: none;
        }
        .upload-section label {
            display: inline-block;
            padding: 12px 30px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border-radius: 8px;
            cursor: pointer;
            font-size: 16px;
            transition: transform 0.2s;
        }
        .upload-section label:hover {
            transform: translateY(-2px);
        }
        .upload-section p {
            margin-top: 15px;
            color: #666;
            font-size: 14px;
        }
        .video-list {
            margin-top: 30px;
        }
        .video-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 15px;
            background: #f8f9fa;
            border-radius: 8px;
            margin-bottom: 10px;
        }
        .video-item video {
            width: 200px;
            height: 120px;
            border-radius: 6px;
        }
        .video-info {
            flex: 1;
            margin-left: 20px;
        }
        .video-info p {
            color: #333;
            font-weight: 500;
            margin-bottom: 5px;
        }
        .video-info small {
            color: #999;
        }
        .btn-delete {
            padding: 8px 16px;
            background: #ff6b6b;
            color: white;
            border: none;
            border-radius: 6px;
            cursor: pointer;
            font-size: 14px;
        }
        .btn-delete:hover {
            background: #ff5252;
        }
        .message {
            padding: 12px;
            border-radius: 8px;
            margin-bottom: 20px;
            text-align: center;
        }
        .message.success {
            background: #d4edda;
            color: #155724;
        }
        .message.error {
            background: #f8d7da;
            color: #721c24;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🎬 视频管理后台</h1>
        
        <div id="message"></div>
        
        <div class="upload-section">
            <input type="file" id="videoFile" accept="video/*">
            <label for="videoFile">📤 上传视频</label>
            <p>支持 MP4、WebM 格式</p>
        </div>
        
        <div class="video-list" id="videoList">
            <h2 style="color: #333; margin-bottom: 15px;">📹 视频列表</h2>
            <div id="videos">加载中...</div>
        </div>

        <div class="config-section" style="margin-top: 30px; padding: 20px; background: #f8f9fa; border-radius: 12px;">
            <h2 style="color: #333; margin-bottom: 15px;">⚙️ 屏幕视频配置</h2>
            <div id="configPanel">
                <p style="color: #666; margin-bottom: 10px;">选择视频分配给哪个屏幕：</p>
                <div id="configList">加载中...</div>
            </div>
        </div>
    </div>

    <script>
        const messageDiv = document.getElementById('message');
        const videoFile = document.getElementById('videoFile');
        const videosDiv = document.getElementById('videos');

        function showMessage(text, type) {
            messageDiv.className = 'message ' + type;
            messageDiv.textContent = text;
            setTimeout(() => {
                messageDiv.className = 'message';
            }, 3000);
        }

        // 上传视频
        videoFile.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const formData = new FormData();
            formData.append('video', file);

            try {
                const res = await fetch('/api/upload', {
                    method: 'POST',
                    body: formData
                });
                const data = await res.json();
                
                if (data.success) {
                    showMessage('上传成功！', 'success');
                    loadVideos();
                } else {
                    showMessage(data.error || '上传失败', 'error');
                }
            } catch (err) {
                showMessage('上传失败：' + err.message, 'error');
            }
            
            videoFile.value = '';
        });

        // 删除视频
        async function deleteVideo(filename) {
            if (!confirm('确定删除 ' + filename + '？')) return;
            
            try {
                const res = await fetch('/api/videos/' + filename, {
                    method: 'DELETE'
                });
                const data = await res.json();
                
                if (data.success) {
                    showMessage('删除成功！', 'success');
                    loadVideos();
                } else {
                    showMessage(data.error || '删除失败', 'error');
                }
            } catch (err) {
                showMessage('删除失败：' + err.message, 'error');
            }
        }

        // 加载视频列表
        async function loadVideos() {
            try {
                const res = await fetch('/api/videos');
                const data = await res.json();
                
                if (data.videos.length === 0) {
                    videosDiv.innerHTML = '<p style="color: #999; text-align: center; padding: 40px;">暂无视频</p>';
                    return;
                }
                
                videosDiv.innerHTML = data.videos.map(video => 
                    '<div class="video-item">' +
                        '<video src="models/' + video + '" controls></video>' +
                        '<div class="video-info">' +
                            '<p>' + video + '</p>' +
                            '<small>点击播放预览</small>' +
                        '</div>' +
                        '<button class="btn-delete" onclick="deleteVideo(\'' + video + '\')">删除</button>' +
                    '</div>'
                ).join('');
            } catch (err) {
                videosDiv.innerHTML = '<p style="color: #ff6b6b;">加载失败</p>';
            }
        }

        // 加载视频配置
        async function loadConfig() {
            try {
                const res = await fetch('/api/config');
                if (!res.ok) throw new Error('配置接口返回错误 ' + res.status);
                const config = await res.json();
                await renderConfigPanel(config);
            } catch (err) {
                console.error('加载配置失败:', err);
                document.getElementById('configList').innerHTML = '<p style="color: #ff6b6b;">❌ 加载配置失败：' + err.message + '<br><small>请按 F12 查看控制台详情</small></p>';
            }
        }

        // 渲染配置面板
        function renderConfigPanel(config) {
            const configList = document.getElementById('configList');
            
            // 获取视频列表
            fetch('/api/videos')
                .then(function(res) { return res.json(); })
                .then(function(data) {
                    const videos = data.videos;
                    if (videos.length === 0) {
                        configList.innerHTML = '<p style="color: #999;">暂无视频</p>';
                        return;
                    }

                    const screens = [
                        { key: 'screen', name: '屏幕 1 (screen)' },
                        { key: 'screen001', name: '屏幕 2 (screen001)' }
                    ];

                    let html = '';
                    screens.forEach(function(screen) {
                        const currentVideo = config[screen.key] || '';
                        const options = videos.map(function(v) { 
                            return '<option value="models/' + v + '" ' + (currentVideo === 'models/' + v ? 'selected' : '') + '>' + v + '</option>';
                        }).join('');

                        html += 
                            '<div style="margin-bottom: 15px;">' +
                                '<label style="display: block; color: #333; font-weight: 500; margin-bottom: 5px;">' + screen.name + '</label>' +
                                '<select id="select-' + screen.key + '" style="width: 100%; padding: 8px; border-radius: 6px; border: 1px solid #ddd; font-size: 14px;">' +
                                    '<option value="">-- 选择视频 --</option>' +
                                    options +
                                '</select>' +
                            '</div>';
                    });

                    html += '<button onclick="saveConfig()" style="width: 100%; padding: 12px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border: none; border-radius: 8px; cursor: pointer; font-size: 16px; margin-top: 10px;">💾 保存配置</button>';

                    configList.innerHTML = html;
                });
        }

        // 保存配置
        async function saveConfig() {
            const screen = document.getElementById('select-screen').value;
            const screen001 = document.getElementById('select-screen001').value;

            try {
                const res = await fetch('/api/config', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ screen, screen001 })
                });
                const data = await res.json();
                
                if (data.success) {
                    showMessage('配置已保存！刷新 3D 页面即可看到效果', 'success');
                } else {
                    showMessage(data.error || '保存失败', 'error');
                }
            } catch (err) {
                showMessage('保存失败：' + err.message, 'error');
            }
        }

        loadVideos();
        loadConfig();
    </script>
</body>
</html>
    `);
});

app.listen(PORT, () => {
    console.log('🚀 管理后台运行在 http://localhost:' + PORT + '/admin');
    console.log('📁 视频目录：' + path.join(__dirname, 'models'));
});