import { rows, scene, playerLimitX } from './sceneData.js';
import { isBlockedByTree } from './gameLogic.js';
import {
    laneZ, laneIndex, lookAhead, ensureWorld, cullWorld, resetWorld
} from './worldGenerator.js';

const bestScoreStorageKey = 'road-hopper-3d-best-score';
const storedBestScore = localStorage.getItem(bestScoreStorageKey);
const parsedBestScore = storedBestScore === null ? 0 : Number(storedBestScore);

export const gameState = {
    status: 'playing', // playing, crashed lub lost
    score: 0,
    bestScore: Number.isSafeInteger(parsedBestScore) && parsedBestScore >= 0
        ? parsedBestScore
        : 0, // najlepszy wynik - nie jest zerowany przy restarcie
    bestLane: 0,
    lives: 3,
    checkpointLane: 0, // ostatni zaliczony pas trawy
    crashTimer: 0 // czas (w sekundach) do powrotu na checkpoint po kolizji
};

const crashDelay = 1.0;
const startPlayer = [...scene.player.position];

// Mnożnik prędkości aut rośnie z wynikiem (kierunek jazdy się nie zmienia).
export function getSpeedMultiplier() {
    return Math.min(1 + gameState.score * 0.004, 2.5);
}

// Najbliższa środka wolna kolumna na danym pasie (żeby nie odrodzić się w drzewie).
function findFreeX(z) {
    const step = 0.25;
    const maxSteps = Math.round(playerLimitX / step);
    for (let i = 0; i <= maxSteps; i++) {
        for (const x of [i * step, -i * step]) {
            if (!isBlockedByTree(x, z)) return x;
        }
    }
    return startPlayer[0];
}

function respawnAtCheckpoint() {
    const z = laneZ(gameState.checkpointLane);
    scene.player.position.splice(0, 3, findFreeX(z), startPlayer[1], z);
}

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
    const lane = laneIndex(scene.player.position[2]);
    if (lane > gameState.bestLane) {
        gameState.score += (lane - gameState.bestLane) * 10;
        gameState.bestLane = lane;
        if (gameState.score > gameState.bestScore) {
            gameState.bestScore = gameState.score;
            localStorage.setItem(bestScoreStorageKey, String(gameState.bestScore));
        }
    }
    // Pas trawy zaliczony po raz pierwszy staje się nowym checkpointem.
    const row = rows.find(r => Math.abs(r.z - scene.player.position[2]) < 0.001);
    if (row && row.type === 'grass' && lane > gameState.checkpointLane) {
        gameState.checkpointLane = lane;
    }
    ensureWorld(lane + lookAhead);
    cullWorld(gameState.checkpointLane - 3);
}

export function updateCrash(dt) {
    if (gameState.status !== 'crashed') return;
    gameState.crashTimer -= dt;
    if (gameState.crashTimer <= 0) {
        gameState.crashTimer = 0;
        respawnAtCheckpoint();
        gameState.status = 'playing';
    }
}

export function restartGame() {
    resetWorld();
    scene.player.position.splice(0, 3, ...startPlayer);
    gameState.status = 'playing';
    gameState.score = 0;
    gameState.bestLane = 0;
    gameState.lives = 3;
    gameState.checkpointLane = 0;
    gameState.crashTimer = 0;
}