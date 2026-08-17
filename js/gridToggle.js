/**
 * 地平面网格：默认隐藏，按 G 键切换显示/隐藏
 * 不修改原有文件
 */
export function initGridToggle(gridHelper) {
    if (!gridHelper) return;

    // 默认隐藏
    gridHelper.visible = false;

    // G 键切换
    document.addEventListener('keydown', (e) => {
        if (e.key === 'g' || e.key === 'G') {
            gridHelper.visible = !gridHelper.visible;
            console.log(`网格 ${gridHelper.visible ? '显示' : '隐藏'}`);
        }
    });
}
