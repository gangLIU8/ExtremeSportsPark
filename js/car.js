import * as THREE from 'three';

export function createCar(scene, center, maxDim) {
    const car = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xff4444, roughness: 0.4, metalness: 0.6 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.4, 0.8), bodyMat);
    body.position.y = 0.4; body.castShadow = true;
    car.add(body);

    const top = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.35, 0.7),
        new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.3, metalness: 0.3 })
    );
    top.position.set(-0.1, 0.75, 0); top.castShadow = true;
    car.add(top);

    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 });
    const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.15, 16);
    const wheels = [];
    const wheelPos = [[0.55, 0.22, 0.42], [0.55, 0.22, -0.42], [-0.55, 0.22, 0.42], [-0.55, 0.22, -0.42]];
    wheelPos.forEach((p) => {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.rotation.x = Math.PI / 2; w.position.set(p[0], p[1], p[2]); w.castShadow = true;
        car.add(w); wheels.push(w);
    });

    const lightMat = new THREE.MeshStandardMaterial({ color: 0xffffaa, emissive: 0xffff66, emissiveIntensity: 0.8 });
    const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.15, 0.2), lightMat);
    headlight.position.set(0.82, 0.4, 0.25); car.add(headlight);
    const headlight2 = headlight.clone(); headlight2.position.z = -0.25; car.add(headlight2);

    scene.add(car);

    const radius = maxDim * 0.35;
    const speed = 0.4;
    const height = center.y + 0.1;

    return { car, wheels, radius, speed, height, cx: center.x, cz: center.z, angle: 0 };
}

export function updateCar(data, time) {
    const { car, wheels, radius, speed, height, cx, cz } = data;
    data.angle = time * speed;
    const x = cx + Math.cos(data.angle) * radius;
    const z = cz + Math.sin(data.angle) * radius;
    car.position.set(x, height, z);
    car.rotation.y = -data.angle + Math.PI / 2;
    wheels.forEach((w) => { w.rotation.y = time * 5; });
}