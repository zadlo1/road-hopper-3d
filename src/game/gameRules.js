import { rows, scene } from './sceneData.js';

export const gameState = {
    status: 'playing', // playing, lost lub won
    score: 0,
    bestLane: 0,
    lives: 3,
    crashTimer: 0 // czas (w sekundach) do powrotu na start po kolizji
};

const crashDelay = 1.0;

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
        gameState.lives--;
        if (gameState.lives <= 0) {
            gameState.status = 'lost';
        } else {
            // Scena zostaje zatrzymana, żeby kolizja była widoczna.
            gameState.status = 'crashed';
            gameState.crashTimer = crashDelay;
        }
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

export function updateCrash(dt) {
    if (gameState.status !== 'crashed') return;
    gameState.crashTimer -= dt;
    if (gameState.crashTimer <= 0) {
        gameState.crashTimer = 0;
        scene.player.position.splice(0, 3, ...startPlayer);
        gameState.status = 'playing';
    }
}

export function restartGame() {
    scene.player.position.splice(0, 3, ...startPlayer);
    scene.cars.forEach((car, index) => {
        car.position.splice(0, 3, ...startCars[index]);
    });
    gameState.status = 'playing';
    gameState.score = 0;
    gameState.bestLane = 0;
    gameState.lives = 3;
    gameState.crashTimer = 0;
}