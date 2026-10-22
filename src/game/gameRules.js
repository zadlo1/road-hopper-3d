import { rows, scene } from './sceneData.js';

export const gameState = {
    status: 'playing', // playing, lost lub won
    score: 0,
    bestLane: 0
};

const startPlayer = [...scene.player.position];
const startCars = scene.cars.map(car => [...car.position]);
const lanes = rows.map(row => row.z).sort((a, b) => b - a);

export function checkCollision() {
    const player = scene.player.position;
    const halfPlayerX = 0.09;
    const halfCarX = 0.20;
    const halfPlayerZ = 0.09;
    const halfCarZ = 0.11;
    return scene.cars.some(car => {
        const dx = Math.abs(player[0] - car.position[0]);
        const dz = Math.abs(player[2] - car.position[2]);
        return dx < halfPlayerX + halfCarX && dz < halfPlayerZ + halfCarZ;
    });
}

export function updateGameState() {
    if (gameState.status !== 'playing') return;
    if (checkCollision()) {
        gameState.status = 'lost';
        return;
    }
    const lane = lanes.findIndex(z =>
        Math.abs(z - scene.player.position[2]) < 0.001
    );
    if (lane > gameState.bestLane) {
        gameState.score += (lane - gameState.bestLane) * 10;
        gameState.bestLane = lane;
    }
    if (lane === lanes.length - 1) {
        gameState.status = 'won';
    }
}

// Przywraca początkowy układ sceny i zeruje stan gry.
export function restartGame() {
    scene.player.position[0] = startPlayer[0];
    scene.player.position[1] = startPlayer[1];
    scene.player.position[2] = startPlayer[2];
    scene.cars.forEach((car, i) => {
        car.position[0] = startCars[i][0];
        car.position[1] = startCars[i][1];
        car.position[2] = startCars[i][2];
    });
    gameState.status = 'playing';
    gameState.score = 0;
    gameState.bestLane = 0;
}