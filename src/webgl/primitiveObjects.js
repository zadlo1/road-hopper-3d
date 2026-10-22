import { drawMesh } from './renderer.js';

const GROUND_Y = -0.45;

// Ta sama płaszczyzna przedstawia drogę lub trawę.
export function drawRow(gl, planeMesh, uniforms, row) {
    const color = row.color ?? (row.type === 'road'
        ? [0.19, 0.19, 0.21]
        : [0.17, 0.64, 0.25]);

    drawMesh(gl, planeMesh, uniforms, {
        position: [0.0, GROUND_Y, row.z],
        scale: [3.2, 1.0, 0.65], // szerokość pola gry
        color
    });
}

export function drawLaneDivider(gl, planeMesh, uniforms, divider) {
    const dashCount = 11;
    const dashLength = 0.14;
    const spacing = 0.3;

    for (let i = 0; i < dashCount; i++) {
        const x = (i - (dashCount - 1) / 2) * spacing;
        drawMesh(gl, planeMesh, uniforms, {
            position: [x, GROUND_Y + 0.003, divider.z],
            scale: [dashLength, 1.0, 0.07],
            color: [0.92, 0.92, 0.92]
        });
    }
}

// Gracz: ciało + głowa (2 razy cubeMesh).
export function drawPlayer(gl, cubeMesh, uniforms, player) {
    const [x, , z] = player.position;

    drawMesh(gl, cubeMesh, uniforms, {
        position: [x, GROUND_Y + 0.12, z],
        scale: [0.18, 0.24, 0.18],
        color: [1.0, 0.72, 0.10]
    });
    drawMesh(gl, cubeMesh, uniforms, {
        position: [x, GROUND_Y + 0.30, z],
        scale: [0.13, 0.13, 0.13],
        color: [1.0, 0.85, 0.25]
    });
}

// Samochód: nadwozie + dach (2 razy cubeMesh).
export function drawCar(gl, cubeMesh, uniforms, car) {
    const [x, , z] = car.position;

    drawMesh(gl, cubeMesh, uniforms, {
        position: [x, GROUND_Y + 0.11, z],
        scale: [0.40, 0.20, 0.22],
        color: car.color
    });
    drawMesh(gl, cubeMesh, uniforms, {
        position: [x, GROUND_Y + 0.24, z],
        scale: [0.22, 0.10, 0.18],
        color: car.color
    });
}

// Drzewo: pień + korona (2 razy cubeMesh).
export function drawTree(gl, cubeMesh, uniforms, tree) {
    const [x, , z] = tree.position;

    drawMesh(gl, cubeMesh, uniforms, {
        position: [x, GROUND_Y + 0.17, z],
        scale: [0.10, 0.34, 0.10],
        color: [0.43, 0.23, 0.09]
    });
    drawMesh(gl, cubeMesh, uniforms, {
        position: [x, GROUND_Y + 0.46, z],
        scale: [0.34, 0.34, 0.34],
        color: [0.10, 0.54, 0.18]
    });
}

export function drawAutumnTree(gl, cubeMesh, uniforms, tree) {
    const [x, , z] = tree.position;
    
    drawMesh(gl, cubeMesh, uniforms, {
        position: [x, GROUND_Y + 0.25, z],
        scale: [0.10, 0.50, 0.10],
        color: [0.43, 0.23, 0.09]
    });
    drawMesh(gl, cubeMesh, uniforms, {
        position: [x, GROUND_Y + 0.62, z],
        scale: [0.34, 0.34, 0.34],
        color: [0.80, 0.20, 0.10]
    });
}