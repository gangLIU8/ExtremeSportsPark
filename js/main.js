import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { placeTagLabels, placeRestLabel, createLabel } from './labels.js';
import { createCar, updateCar } from './car.js';
import { initGridToggle } from './gridToggle.js';
import { initZoneTeleport } from './zoneTeleport.js';


// --- 场景、相机、渲染器 ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB);
scene.fog = new THREE.Fog(0x87CEEB, 200, 500);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
document.getElementById('container').appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(window.innerWidth, window.innerHeight);
labelRenderer.domElement.style.position = 'absolute';
labelRenderer.domElement.style.top = '0px';
labelRenderer.domElement.style.left = '0px';
labelRenderer.domElement.style.pointerEvents = 'none';
document.getElementById('container').appendChild(labelRenderer.domElement);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 500);
camera.position.set(30, 20, 30);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI / 2.1;
controls.minDistance = 0.5;
controls.maxDistance = 200;
controls.target.set(0, 0, 0);

// --- 灯光 ---
const ambientLight = new THREE.AmbientLight(0x404060, 0.5);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xffeedd, 2);
sunLight.position.set(30, 30, 20);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 2048;
sunLight.shadow.mapSize.height = 2048;
sunLight.shadow.camera.near = 0.5;
sunLight.shadow.camera.far = 200;
sunLight.shadow.camera.left = -80;
sunLight.shadow.camera.right = 80;
sunLight.shadow.camera.top = 80;
sunLight.shadow.camera.bottom = -80;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0x8888ff, 0.3);
fillLight.position.set(-20, 10, -20);
scene.add(fillLight);

const hemiLight = new THREE.HemisphereLight(0x87CEEB, 0x3a7d44, 0.6);
scene.add(hemiLight);

// --- 地面 ---
const groundGeometry = new THREE.CircleGeometry(200, 64);
const groundMaterial = new THREE.MeshStandardMaterial({
    color: 0x4a7c59, roughness: 0.8, metalness: 0.1
});
const ground = new THREE.Mesh(groundGeometry, groundMaterial);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.1;
ground.receiveShadow = true;
scene.add(ground);

const gridHelper = new THREE.GridHelper(200, 40, 0x3a6b49, 0x2a5b39);
gridHelper.position.y = 0;
scene.add(gridHelper);

// --- 功能区配置 ---
const zoneConfig = {
    'wanchi':    { text: '🏄 碗池',     color: '#ff6b6b' },
    'panyan':    { text: '🧗 攀岩墙',   color: '#ff6b6b' },
    'huaban':    { text: '🛹 滑板广场', color: '#ffd93d' },
    'uxingchi':  { text: '🏂 U型池',    color: '#6bcb77' },
    'bmx':       { text: '🚴 BMX赛道',  color: '#4d96ff' },
    'xiuxi':     { text: '🪑 休息区',   color: '#ff9f43' },
    'rukou':     { text: '🚪 入口',     color: '#a29bfe' },
    'bengchuang':{ text: '🤸 蹦床',     color: '#fd79a8' },
    'paoku':     { text: '🏃 跑酷',     color: '#e17055' },
    'wutai':     { text: '🎭 自由舞台', color: '#00cec9' },
};

// ========== 创建天气小窗 ==========
function createWeatherWidget() {
    const widget = document.createElement('div');
    widget.id = 'weather-widget';
    widget.innerHTML = `
        <div class="weather-icon">🌤️</div>
        <div class="weather-info">
            <div class="weather-date"></div>
            <div class="weather-temp">--°C</div>
            <div class="weather-desc">加载中...</div>
            <div class="weather-details">
                <span>💧 --%</span>
                <span>💨 --km/h</span>
            </div>
        </div>
    `;
    document.body.appendChild(widget);

    // 显示当前日期
    const now = new Date();
    const dateStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
    widget.querySelector('.weather-date').textContent = dateStr;

    // 获取真实天气数据（使用 wttr.in 免费 API）
    fetch('https://wttr.in/Beijing?format=j1')
        .then(res => res.json())
        .then(data => {
            const current = data.current_condition[0];
            const temp = current.temp_C;
            const desc = current.weatherDesc[0].value;
            const humidity = current.humidity;
            const windSpeed = current.windspeedKmph;

            widget.querySelector('.weather-temp').textContent = `${temp}°C`;
            widget.querySelector('.weather-desc').textContent = desc;
            widget.querySelector('.weather-details').innerHTML = `
                <span>💧 ${humidity}%</span>
                <span>💨 ${windSpeed}km/h</span>
            `;

            // 根据天气状况更换图标
            const iconMap = {
                'Sunny': '☀️', 'Clear': '🌙',
                'Partly cloudy': '⛅', 'Cloudy': '☁️',
                'Overcast': '☁️', 'Mist': '🌫️',
                'Rain': '🌧️', 'Light rain': '🌦️',
                'Snow': '❄️', 'Thunderstorm': '⛈️'
            };
            const weatherIcon = iconMap[desc] || '🌤️';
            widget.querySelector('.weather-icon').textContent = weatherIcon;
        })
        .catch(err => {
            console.warn('天气加载失败:', err);
            widget.querySelector('.weather-temp').textContent = '--°C';
            widget.querySelector('.weather-desc').textContent = '暂无数据';
        });
}
createWeatherWidget();

// ========== 加载模型 ==========
const loader = new GLTFLoader();
let carData = null;

const loadingLabel = createLabel('加载模型中...', '#ffffff');
loadingLabel.position.set(0, 5, 0);
scene.add(loadingLabel);

function loadModel(retryCount = 0) {
    loader.load(
        'models/sportspark.glb',
        (gltf) => {
            const model = gltf.scene;
            scene.add(model);

        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        controls.target.copy(center);

        const maxDim = Math.max(size.x, size.y, size.z);
        const camDist = maxDim * 0.6;
        camera.position.set(center.x + camDist * 0.6, center.y + camDist * 0.5, center.z + camDist * 0.8);
        controls.update();

        const ss = maxDim * 3;
        sunLight.shadow.camera.left = -ss; sunLight.shadow.camera.right = ss;
        sunLight.shadow.camera.top = ss; sunLight.shadow.camera.bottom = -ss;
        sunLight.shadow.camera.far = maxDim * 5;
        sunLight.shadow.camera.updateProjectionMatrix();

                        const { tagPositions, labelObjects } = placeTagLabels(model, scene);

                                // 初始化功能区点击跳转
                                initZoneTeleport(tagPositions, scene, camera, controls, labelObjects);
        
        // 创建视频纹理
        function createVideo(src) {
            const v = document.createElement('video');
            v.src = src;
            v.loop = true; v.muted = true;
            v.playsInline = true; v.crossOrigin = 'anonymous';
            v.preload = 'auto';
            v.addEventListener('canplay', () => {
                console.log(`✅ ${src} 可以播放`);
                v.play().catch(e => console.warn(`${src} 播放失败:`, e));
            });
            v.addEventListener('error', () => console.error(`❌ ${src} 加载错误`));
            v.load();
            return v;
        }

        function makeVideoMat(video) {
            const tex = new THREE.VideoTexture(video);
            tex.minFilter = THREE.LinearFilter;
            tex.magFilter = THREE.LinearFilter;
            tex.colorSpace = THREE.SRGBColorSpace;
            return new THREE.MeshStandardMaterial({
                map: tex, emissive: 0xffffff,
                emissiveMap: tex, emissiveIntensity: 0.2,
                side: THREE.DoubleSide,
            });
        }

        const screens = [];
        const screenVideos = {};

        // 从 localStorage 读取配置
        let videoConfig = { screen: 'models/football2.mp4', screen001: 'models/football2.mp4' };
        try {
            const saved = localStorage.getItem('videoConfig');
            if (saved) { videoConfig = JSON.parse(saved); console.log('📹 配置已加载:', videoConfig); }
        } catch(e) {}

        model.traverse((child) => {
            if (child.isMesh && (child.name === 'screen' || child.name === 'screen001')) {
                const pos = new THREE.Vector3();
                child.getWorldPosition(pos);
                child.visible = false;

                // 从配置中读取视频路径
                const src = videoConfig[child.name] || 'models/football2.mp4';
                const video = createVideo(src);
                const mat = makeVideoMat(video);
                screenVideos[child.name] = video;

                const geo = new THREE.PlaneGeometry(4.6, 2.4);
                const screen = new THREE.Mesh(geo, mat);
                screen.position.copy(pos);
                screen.rotation.y = -Math.PI / 2;
                screen.userData.isScreen = true;
                screen.userData.name = child.name;
                scene.add(screen);
                screens.push(screen);
                console.log(`✅ ${child.name} 视频屏幕已创建 (${src})`);
            }

            // 给 box001 加金属材质
            if (child.isMesh && child.name === 'box001') {
                child.material = new THREE.MeshStandardMaterial({
                    color: 0xcccccc,
                    roughness: 0.2,
                    metalness: 0.9,
                });
            }
        });

        // --- 屏幕交互 ---
        const raycaster = new THREE.Raycaster();
        const pointer = new THREE.Vector2();
        let hoveredScreen = null;

        renderer.domElement.addEventListener('pointermove', (e) => {
            pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
            pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
            raycaster.setFromCamera(pointer, camera);
            const intersects = raycaster.intersectObjects(screens);

            if (intersects.length > 0) {
                const hit = intersects[0].object;
                if (hoveredScreen !== hit) {
                    if (hoveredScreen) {
                        hoveredScreen.material.emissiveIntensity = 0.2;
                    }
                    hoveredScreen = hit;
                    hoveredScreen.material.emissiveIntensity = 0.8;
                    renderer.domElement.style.cursor = 'pointer';
                }
            } else {
                if (hoveredScreen) {
                    hoveredScreen.material.emissiveIntensity = 0.2;
                    hoveredScreen = null;
                    renderer.domElement.style.cursor = 'default';
                }
            }
        });

        renderer.domElement.addEventListener('click', () => {
            if (hoveredScreen) {
                const name = hoveredScreen.userData.name;
                const video = screenVideos[name];
                if (video) {
                    if (video.paused) video.play();
                    else video.pause();
                }
            }
        });

                        placeRestLabel(tagPositions, scene);
        carData = createCar(scene, center, maxDim);
        scene.remove(loadingLabel);

        // 初始化网格隐藏/切换（默认隐藏，按 G 键切换）
        initGridToggle(gridHelper);
    },
    undefined,
    (error) => {
        console.error('模型加载失败:', error);
        if (retryCount < 3) {
            console.log(`第 ${retryCount + 1} 次重试...`);
            setTimeout(() => loadModel(retryCount + 1), 1000);
        } else {
            scene.remove(loadingLabel);
            const errLabel = createLabel('模型加载失败，请检查 models/sportspark.glb', '#ff6b6b');
            errLabel.position.set(0, 5, 0);
            scene.add(errLabel);
        }
    }
);
}
loadModel();

// --- 动画循环 ---
const clock = new THREE.Clock();
function animate() {
    requestAnimationFrame(animate);
    controls.update();
    if (carData) updateCar(carData, clock.getElapsedTime());
    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);
}
animate();

// --- 窗口自适应 ---
window.addEventListener('resize', () => {
    const w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setSize(w, h); labelRenderer.setSize(w, h);
});

// ========== 保存/读取场景功能 ==========
const saveBtn = document.getElementById('save-scene-btn');
const loadBtn = document.getElementById('load-scene-btn');

// 自动恢复上次保存的视角
try {
    const saved = localStorage.getItem('savedScene');
    if (saved) {
        const data = JSON.parse(saved);
        camera.position.set(data.camX, data.camY, data.camZ);
        controls.target.set(data.targetX, data.targetY, data.targetZ);
        controls.update();
        console.log('✅ 已恢复上次保存的视角');
    }
} catch(e) {}

if (saveBtn) {
    saveBtn.addEventListener('click', () => {
        const data = {
            camX: camera.position.x,
            camY: camera.position.y,
            camZ: camera.position.z,
            targetX: controls.target.x,
            targetY: controls.target.y,
            targetZ: controls.target.z,
            timestamp: Date.now()
        };
        localStorage.setItem('savedScene', JSON.stringify(data));
        
        // 点击反馈
        saveBtn.textContent = '✅ 已保存';
        setTimeout(() => {
            saveBtn.textContent = '💾 保存';
        }, 1500);
        
        console.log('💾 场景已保存:', data);
    });
}

if (loadBtn) {
    loadBtn.addEventListener('click', () => {
        try {
            const saved = localStorage.getItem('savedScene');
            if (saved) {
                const data = JSON.parse(saved);
                camera.position.set(data.camX, data.camY, data.camZ);
                controls.target.set(data.targetX, data.targetY, data.targetZ);
                controls.update();
                
                // 点击反馈
                loadBtn.textContent = '✅ 已读取';
                setTimeout(() => {
                    loadBtn.textContent = '📂 读取';
                }, 1500);
                
                console.log('📂 场景已读取:', data);
            } else {
                loadBtn.textContent = '⚠️ 无保存';
                setTimeout(() => {
                    loadBtn.textContent = '📂 读取';
                }, 1500);
            }
        } catch(e) {
            console.error('读取场景失败:', e);
        }
    });
}

// ========== 分享场景功能（URL 参数） ==========
const shareBtn = document.getElementById('share-scene-btn');

// 从 URL 读取场景参数
function loadSceneFromURL() {
    const params = new URLSearchParams(window.location.search);
    const sceneData = params.get('scene');
    if (sceneData) {
        try {
            const data = JSON.parse(atob(sceneData));
            camera.position.set(data.camX, data.camY, data.camZ);
            controls.target.set(data.targetX, data.targetY, data.targetZ);
            controls.update();
            console.log('🔗 从 URL 加载场景:', data);
            
            // 清除 URL 参数（可选）
            // window.history.replaceState({}, '', window.location.pathname);
        } catch(e) {
            console.error('URL 场景数据解析失败:', e);
        }
    }
}

// 生成分享链接
function generateShareLink() {
    const data = {
        camX: camera.position.x,
        camY: camera.position.y,
        camZ: camera.position.z,
        targetX: controls.target.x,
        targetY: controls.target.y,
        targetZ: controls.target.z,
        timestamp: Date.now()
    };
    
    // 编码为 Base64
    const sceneStr = btoa(JSON.stringify(data));
    const shareUrl = `${window.location.origin}${window.location.pathname}?scene=${sceneStr}`;
    
    // 复制到剪贴板
    navigator.clipboard.writeText(shareUrl).then(() => {
        shareBtn.textContent = '✅ 已复制';
        setTimeout(() => {
            shareBtn.textContent = '🔗 分享';
        }, 1500);
        console.log('🔗 分享链接已复制:', shareUrl);
    }).catch(err => {
        console.error('复制失败:', err);
        // 降级方案：显示链接
        prompt('复制分享链接:', shareUrl);
    });
}

// 页面加载时从 URL 读取场景
loadSceneFromURL();

if (shareBtn) {
    shareBtn.addEventListener('click', generateShareLink);
}

// ========== 横屏切换功能 ==========
const rotateBtn = document.getElementById('rotate-btn');
if (rotateBtn) {
    rotateBtn.addEventListener('click', async () => {
        try {
            // 尝试使用 Screen Orientation API
            if (screen.orientation && screen.orientation.lock) {
                await screen.orientation.lock('landscape');
                console.log('✅ 已切换到横屏模式');
            } else {
                // 不支持 API，提示用户手动旋转
                alert('请手动旋转手机到横屏模式');
            }
        } catch (err) {
            console.error('横屏切换失败:', err);
            alert('请手动旋转手机到横屏模式');
        }
    });
}
