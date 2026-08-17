/**
 * 功能区点击跳转 + 信息面板
 * 不修改原 main.js / labels.js / car.js
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

// 每个区的详细介绍
const zoneDetails = {
    'wanchi': {
        title: '🏄 碗池',
        desc: '模拟碗状曲面，滑板选手可借此做出各种腾空、旋转动作，是极限运动的经典场地。',
        tips: '适合滑板、轮滑、小轮车'
    },
    'panyan': {
        title: '🧗 攀岩墙',
        desc: '不同难度等级的攀岩路线，考验力量与技巧，适合从新手到高手的各路选手。',
        tips: '请佩戴安全装备，量力而行'
    },
    'huaban': {
        title: '🛹 滑板广场',
        desc: '开阔的滑板练习区域，设有台阶、斜坡、扶手等街式障碍，自由发挥创意。',
        tips: '建议佩戴护具，注意周边行人'
    },
    'uxingchi': {
        title: '🏂 U型池',
        desc: '经典U型赛道，选手在两端来回滑行并做出空中技巧，冬奥会正式项目。',
        tips: '需具备一定基础技巧'
    },
    'bmx': {
        title: '🚴 BMX赛道',
        desc: '起伏不平的赛道，BMX小轮车选手可进行跳跃、飙速等竞速与花式表演。',
        tips: '竞赛区域，请注意安全'
    },
    'xiuxi': {
        title: '🪑 休息区',
        desc: '舒适的休息区域，配有遮阳伞和长椅，是补充能量、社交聊天的好去处。',
        tips: '免费WiFi · 充电插座'
    },
    'rukou': {
        title: '🚪 入口',
        desc: '公园主入口，售票处、服务中心、寄存柜一应俱全，开启你的极限之旅！',
        tips: '营业时间 09:00 - 22:00'
    },
    'bengchuang': {
        title: '🤸 蹦床',
        desc: '超大弹跳面积，让你尽情腾空，体验失重的快感，适合各年龄段。',
        tips: '一次限一人，禁止翻跟头'
    },
    'paoku': {
        title: '🏃 跑酷',
        desc: '专业的跑酷训练场地，设有各种障碍物，挑战你的敏捷与体能极限。',
        tips: '建议先热身，循序渐进'
    },
    'wutai': {
        title: '🎭 自由舞台',
        desc: '开放表演空间，音乐、舞蹈、街头艺术…… 这里欢迎所有才华的绽放！',
        tips: '不定期有演出活动'
    }
};

// 存储对外暴露的引用
let sceneRef = null;
let cameraRef = null;
let controlsRef = null;
let isAnimating = false;

// 保存初始视角（用于 ESC 复位）
let initialCamPos = null;
let initialCamTarget = null;

// 区域主题色
const zoneColors = {
    'wanchi': '#ff6b6b', 'panyan': '#ff6b6b', 'huaban': '#ffd93d',
    'uxingchi': '#6bcb77', 'bmx': '#4d96ff', 'xiuxi': '#ff9f43',
    'rukou': '#a29bfe', 'bengchuang': '#fd79a8', 'paoku': '#e17055',
    'wutai': '#00cec9'
};

// 创建信息面板 DOM
function createInfoPanel() {
    const panel = document.createElement('div');
    panel.id = 'zone-panel';
    panel.style.cssText = `
        position: fixed;
        right: -380px;
        top: 50%;
        transform: translateY(-50%);
        width: 320px;
        background: rgba(10, 10, 30, 0.85);
        backdrop-filter: blur(16px);
        border-radius: 16px;
        border: 1px solid rgba(255,255,255,0.15);
        padding: 28px 24px;
        color: white;
        font-family: "Microsoft YaHei","Segoe UI",Arial,sans-serif;
        transition: right 0.5s cubic-bezier(0.22, 1, 0.36, 1);
        z-index: 100;
        box-shadow: 0 20px 60px rgba(0,0,0,0.5);
        pointer-events: auto;
    `;
    panel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:16px;">
            <h2 id="panel-title" style="margin:0;font-size:24px;font-weight:700;"></h2>
            <button id="panel-close" style="
                background:none;border:none;color:rgba(255,255,255,0.5);
                font-size:24px;cursor:pointer;padding:4px 8px;
                border-radius:8px;transition:all 0.2s;
                pointer-events:auto;
            ">✕</button>
        </div>
        <div style="width:100%;height:2px;background:linear-gradient(90deg,var(--panel-color),transparent);margin-bottom:16px;border-radius:1px;"></div>
        <p id="panel-desc" style="margin:0 0 16px 0;font-size:14px;line-height:1.8;color:rgba(255,255,255,0.85);"></p>
        <div id="panel-tips" style="
            display:inline-block;
            background:rgba(255,255,255,0.08);
            padding:8px 14px;
            border-radius:8px;
            font-size:13px;
            color:rgba(255,255,255,0.7);
        "></div>
        <div style="margin-top:20px;padding-top:16px;border-top:1px solid rgba(255,255,255,0.08);font-size:12px;color:rgba(255,255,255,0.4);">
            🖱️ 点击其他标签切换 · 拖拽继续浏览
        </div>
    `;
    document.body.appendChild(panel);

    // 关闭按钮
    document.getElementById('panel-close').addEventListener('click', () => {
        hidePanel();
    });

    return panel;
}

let panelCreated = false;

function showPanel(key) {
    if (!panelCreated) {
        createInfoPanel();
        panelCreated = true;
    }
    const detail = zoneDetails[key];
    if (!detail) return;

    const panel = document.getElementById('zone-panel');
    const title = document.getElementById('panel-title');
    const desc = document.getElementById('panel-desc');
    const tips = document.getElementById('panel-tips');

    title.textContent = detail.title;
    desc.textContent = detail.desc;
    tips.textContent = '💡 ' + detail.tips;

    // 设置主题色
    const color = zoneColors[key] || '#ffffff';
    panel.style.setProperty('--panel-color', color);
    title.style.color = color;
    panel.style.borderColor = color + '44';

    panel.style.right = '24px';
}

function hidePanel() {
    const panel = document.getElementById('zone-panel');
    if (panel) panel.style.right = '-380px';
}

/**
 * 相机飞向目标位置
 */
function flyToTarget(targetPos, lookAtPos, duration = 1200) {
    if (isAnimating) return;
    isAnimating = true;

    // 禁用轨道控制
    controlsRef.enabled = false;

    const startPos = cameraRef.position.clone();
    const startTarget = controlsRef.target.clone();
    const endPos = targetPos.clone();
    const endTarget = lookAtPos.clone();

    const startTime = performance.now();

    function animateFly() {
        const elapsed = performance.now() - startTime;
        const t = Math.min(elapsed / duration, 1);
        // easeInOutCubic
        const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

        cameraRef.position.lerpVectors(startPos, endPos, ease);
        controlsRef.target.lerpVectors(startTarget, endTarget, ease);
        controlsRef.update();

        if (t < 1) {
            requestAnimationFrame(animateFly);
        } else {
            controlsRef.enabled = true;
            isAnimating = false;
        }
    }
    animateFly();
}

/**
 * 初始化跳转功能
 * @param {Object} tagPositions - 各标签的世界坐标 { key: Vector3 }
 * @param {THREE.Scene} scene
 * @param {THREE.PerspectiveCamera} camera
 * @param {OrbitControls} controls
 * @param {Array} labelObjects - 场景中所有标签 CSS2DObject 数组
 */
export function initZoneTeleport(tagPositions, scene, camera, controls, labelObjects) {
    sceneRef = scene;
    cameraRef = camera;
    controlsRef = controls;

    // 关闭阻尼，解决标签漂移
    controls.enableDamping = false;
    controls.update();

    // 保存初始视角
    initialCamPos = camera.position.clone();
    initialCamTarget = controls.target.clone();

    // ESC 键复位
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            hidePanel();
            if (initialCamPos) {
                flyToTarget(initialCamPos, initialCamTarget, 1000);
            }
        }
    });

    // 给每个标签添加点击事件
    labelObjects.forEach(label => {
        const el = label.element;
        el.style.cursor = 'pointer';
        el.style.pointerEvents = 'auto';
        el.style.transition = 'transform 0.2s, box-shadow 0.2s';

        el.addEventListener('mouseenter', () => {
            el.style.transform = 'scale(1.1)';
            const key = label.userData?.zoneKey;
            const color = zoneColors[key] || '#ffffff';
            el.style.boxShadow = `0 0 24px ${color}`;
        });
        el.addEventListener('mouseleave', () => {
            el.style.transform = 'scale(1)';
            el.style.boxShadow = 'none';
        });

        el.addEventListener('click', (e) => {
            e.stopPropagation();
            const key = label.userData?.zoneKey;
            if (!key || !tagPositions[key]) return;

            // 获取目标位置
            const targetPos = tagPositions[key].clone();
            const lookAtPos = targetPos.clone();

            // 计算相机飞到的位置（在目标斜上方）
            const offset = new THREE.Vector3(4, 3, 4);
            const camTarget = targetPos.clone().add(offset);

            flyToTarget(camTarget, lookAtPos);

            // 显示信息面板
            showPanel(key);
        });
    });

    // 每帧刷新标签位置，防止漂移
    function refreshPositions() {
        labelObjects.forEach(label => {
            const key = label.userData?.zoneKey;
            if (key && tagPositions[key]) {
                const p = tagPositions[key];
                label.position.set(p.x, p.y + 1.5, p.z);
            }
        });
        requestAnimationFrame(refreshPositions);
    }
    refreshPositions();
}

/**
 * 在标签上附加 zoneKey 信息（在 labels.js 中调用）
 */
export function attachZoneKey(label, key) {
    label.userData = label.userData || {};
    label.userData.zoneKey = key;
}
