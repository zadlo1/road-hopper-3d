import { rows, scene, carEdge, playerLimitX } from './sceneData.js';
export function updateCars(dt) {
    const edge = carEdge;
    for (const car of scene.cars) {
        car.position[0] += car.speed * dt;
        if (car.speed > 0 && car.position[0] > edge) {
            car.position[0] = -edge;
        } else if (car.speed < 0 && car.position[0] < -edge) {
            car.position[0] = edge;
        }
    }
}

// Pole zajmuje drzewo, jeśli stoi na tej samej kolumnie (pół kroku) i tym samym pasie.
export function isBlockedByTree(x, z) {
 const trees = [...scene.trees, ...scene.autumnTrees];
 return trees.some(t => Math.abs(t.position[0] - x) < 0.125 && Math.abs(t.position[2] - z) < 0.35);
}

export function movePlayer(key) {
 const p = scene.player.position;
 const stepX = 0.25;
 const limitX = playerLimitX;
 if (key === 'ArrowLeft') {
 const x = Math.max(-limitX, p[0] - stepX);
 if (!isBlockedByTree(x, p[2])) p[0] = x;
 }
 if (key === 'ArrowRight') {
 const x = Math.min(limitX, p[0] + stepX);
 if (!isBlockedByTree(x, p[2])) p[0] = x;
 }
 const lanes = rows.map(row => row.z).sort((a, b) => b - a);
 const index = lanes.findIndex(z => Math.abs(z - p[2]) < 0.001);
 if (key === 'ArrowUp' && index >= 0 && index < lanes.length - 1) {
 const z = lanes[index + 1];
 if (!isBlockedByTree(p[0], z)) p[2] = z;
 }
 if (key === 'ArrowDown' && index > 0) {
 const z = lanes[index - 1];
 if (!isBlockedByTree(p[0], z)) p[2] = z;
 }
}