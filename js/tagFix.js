/**
 * 修复标签漂移：把标签挂到模型 tag_ 节点上，随模型一起动
 * 不修改原有文件
 */
export function fixTagDrift(model, scene) {
    const labels = [];
    model.traverse((child) => {
        if (child.isMesh && child.name.startsWith('tag_')) {
            const key = child.name.replace('tag_', '').toLowerCase();
            // 找到场景中对应的 CSS2D 标签
            scene.children.forEach((sc) => {
                if (sc.isCSS2DObject && sc.userData?.zoneKey === key) {
                    // 把标签从场景移除，挂到茶壶上
                    scene.remove(sc);
                    const wp = new THREE.Vector3();
                    child.getWorldPosition(wp);
                    sc.position.set(0, 1.5, 0);
                    child.add(sc);
                    labels.push(sc);
                }
            });
        }
    });
    return labels;
}
