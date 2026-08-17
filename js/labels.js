import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

export const zoneConfig = {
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

export function createLabel(text, color = '#ffffff') {
    const div = document.createElement('div');
    div.textContent = text;
    div.style.color = color;
    div.style.fontSize = '14px';
    div.style.fontWeight = 'bold';
    div.style.fontFamily = '"Microsoft YaHei","Segoe UI",Arial,sans-serif';
    div.style.textShadow = '0 2px 8px rgba(0,0,0,0.8)';
    div.style.background = 'rgba(0,0,0,0.5)';
    div.style.padding = '4px 12px';
    div.style.borderRadius = '12px';
    div.style.border = '1px solid rgba(255,255,255,0.2)';
    div.style.backdropFilter = 'blur(4px)';
    return new CSS2DObject(div);
}

export function placeTagLabels(model, scene) {
    const tagPositions = {};
    const labelObjects = [];
    model.traverse((child) => {
        if (child.isMesh && child.name.startsWith('tag_')) {
            const key = child.name.replace('tag_', '').toLowerCase();
            const config = zoneConfig[key];
            if (config) {
                const wp = new THREE.Vector3();
                child.getWorldPosition(wp);
                tagPositions[key] = wp.clone();
                wp.y += 1.5;
                const label = createLabel(config.text, config.color);
                label.position.copy(wp);
                label.userData = { zoneKey: key };
                scene.add(label);
                labelObjects.push(label);
            }
        }
    });
    return { tagPositions, labelObjects };
}

export function placeRestLabel(tagPositions, scene) {
    if (tagPositions['uxingchi'] && tagPositions['huaban']) {
        const mid = new THREE.Vector3()
            .addVectors(tagPositions['uxingchi'], tagPositions['huaban'])
            .multiplyScalar(0.5);
        mid.x += 5; mid.y += 1.5; mid.z += 6;
        const label = createLabel('🪑 休息区', '#ff9f43');
        label.position.copy(mid);
        scene.add(label);
    }
}