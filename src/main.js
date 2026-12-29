import * as THREE from 'three';
import { updateCars, movePlayer } from './game/gameLogic.js';
import { rows, scene } from './game/sceneData.js';
import { gameState, updateGameState, updateCrash, restartGame, getSpeedMultiplier } from './game/gameRules.js';
import { loadTemplate } from './three/modelLoader.js';
import { addModels, syncObjects, setPlayerDirection, resetPlayerAnimation, setPlayerVisible, setPlayerHit } from './three/objects.js';

const canvas = document.querySelector('#gameCanvas');

const scoreLabel = document.querySelector('#score');
const bestLabel = document.querySelector('#best');
const livesLabel = document.querySelector('#lives');
const speedLabel = document.querySelector('#speed');
const lanesLabel = document.querySelector('#lanes');
const carsLabel = document.querySelector('#cars');
const statusLabel = document.querySelector('#status');
const pauseOverlay = document.querySelector('#pauseOverlay');
const loadErrorOverlay = document.querySelector('#loadErrorOverlay');
const loadErrorMessage = document.querySelector('#loadErrorMessage');
const notifications = document.querySelector('#notifications');

const scene3D = new THREE.Scene();
scene3D.background = new THREE.Color(0x141b26);

const renderer3D = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer3D.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer3D.shadowMap.enabled = true;

const camera3D = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
camera3D.position.set(0, 3.6, 5.6);
camera3D.lookAt(0, -0.4, -0.6);
const cameraBaseY = camera3D.position.y;

// Efekt kolizji: miganie gracza i drgnięcie kamery (czasy w sekundach).
const FLASH_TIME = 0.9;
const SHAKE_TIME = 0.35;
const SHAKE_STRENGTH = 0.12;
let flashRemaining = 0;
let shakeRemaining = 0;

// Kamera podąża za graczem wzdłuż osi Z, zachowując początkowe przesunięcie.
const eyeOffsetZ = camera3D.position.z - scene.player.position[2];
const targetOffsetZ = -0.6 - scene.player.position[2];
let cameraZ = scene.player.position[2];

scene3D.add(new THREE.AmbientLight(0xffffff, 1.5));
const light = new THREE.DirectionalLight(0xffffff, 2.0);
// Położenie światła względem punktu, na który świeci (kierunek cieni jest stały).
const lightOffset = new THREE.Vector3(-2, 5, 4);
light.position.copy(lightOffset);
scene3D.add(light);
scene3D.add(light.target);

// Cienie: kamera cieni obejmuje tylko fragment planszy wokół gracza,
// a w każdej klatce przesuwamy ją razem z kamerą gry (plansza jest nieskończona).
light.castShadow = true;
light.shadow.mapSize.set(2048, 2048);
light.shadow.camera.left = -5;
light.shadow.camera.right = 5;
light.shadow.camera.top = 6;
light.shadow.camera.bottom = -6;
light.shadow.camera.near = 0.5;
light.shadow.camera.far = 20;
light.shadow.bias = -0.0004;
light.shadow.normalBias = 0.02;
const shadowCenterOffsetZ = targetOffsetZ - 1.5;

function updateShadowLight() {
    const centerZ = cameraZ + shadowCenterOffsetZ;
    light.target.position.set(0, 0, centerZ);
    light.position.set(lightOffset.x, lightOffset.y, centerZ + lightOffset.z);
}

function render() {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    renderer3D.setSize(w, h, false);
    camera3D.position.z = cameraZ + eyeOffsetZ;
    // Drgnięcie kamery po kolizji słabnie wraz z upływem czasu; na pauzie kamera stoi.
    const shake = paused ? 0 : shakeRemaining / SHAKE_TIME;
    camera3D.position.x = (Math.random() - 0.5) * SHAKE_STRENGTH * shake;
    camera3D.position.y = cameraBaseY + (Math.random() - 0.5) * SHAKE_STRENGTH * shake;
    camera3D.lookAt(0, -0.4, cameraZ + targetOffsetZ);
    camera3D.aspect = w / h;
    camera3D.updateProjectionMatrix();
    updateShadowLight();
    syncObjects();
    renderer3D.render(scene3D, camera3D);
}

function updateHud() {
    pauseOverlay.hidden = !paused;
    notifications.classList.toggle('paused', paused);
    scoreLabel.textContent = `Punkty: ${gameState.score}`;
    bestLabel.textContent = `Rekord: ${gameState.bestScore}`;
    livesLabel.textContent = `Życia: ${gameState.lives}`;
    speedLabel.textContent = `Prędkość aut: x${getSpeedMultiplier().toFixed(2)}`;
    lanesLabel.textContent = `Aktywne pasy: ${rows.length}`;
    carsLabel.textContent = `Samochody: ${scene.cars.length}`;
    if (gameState.status === 'lost') {
        statusLabel.textContent = 'Koniec żyć! Naciśnij R.';
    } else if (gameState.status === 'crashed') {
        statusLabel.textContent = 'Kolizja! Wracasz do checkpointu.';
    } else {
        statusLabel.textContent = 'Pasy trawy to checkpointy.';
    }
}

// Animowane komunikaty: każdy trafia do osobnego elementu, więc kilka zdarzeń
// w krótkim odstępie ustawia się jeden pod drugim, a stary znika po zakończeniu animacji.
const MAX_NOTIFICATIONS = 3;

function showNotification(message, type = 'info') {
    const item = document.createElement('div');
    item.className = `notification ${type}`;
    item.textContent = message;
    item.addEventListener('animationend', () => item.remove());
    notifications.appendChild(item);
    while (notifications.children.length > MAX_NOTIFICATIONS) {
        notifications.firstElementChild.remove();
    }
}

let runStartBest = gameState.bestScore;
let recordAnnounced = false;
let lastMilestone = 0;
let lastCheckpointShown = 0;

// Sprawdza, czy w danych gry wydarzyło się coś, o czym warto poinformować gracza.
function checkNotifications() {
    if (!recordAnnounced && runStartBest > 0 && gameState.score > runStartBest) {
        recordAnnounced = true;
        showNotification('Nowy rekord!', 'record');
    }
    const milestone = Math.floor(gameState.score / 100);
    if (milestone > lastMilestone) {
        lastMilestone = milestone;
        showNotification(`${milestone * 100} punktów!`, 'score');
    }
    // Strefa trawy ma dwa pasy, więc komunikat pokazujemy tylko przy pierwszym z nich.
    if (gameState.checkpointLane - lastCheckpointShown >= 2) {
        lastCheckpointShown = gameState.checkpointLane;
        showNotification('Checkpoint!', 'checkpoint');
    }
}

function resetNotifications() {
    runStartBest = gameState.bestScore;
    recordAnnounced = false;
    lastMilestone = 0;
    lastCheckpointShown = 0;
    notifications.replaceChildren();
}

let previousTime = null;
let paused = false;
let previousStatus = gameState.status;
function frame(time) {
    const dt = previousTime === null
        ? 0
        : Math.min((time - previousTime) / 1000, 0.05);
    previousTime = time;
    const livesBefore = gameState.lives;
    if (!paused) {
        if (gameState.status === 'playing') {
            updateCars(dt * getSpeedMultiplier());
            updateGameState();
        } else if (gameState.status === 'crashed') {
            updateCrash(dt);
        }
    }
    // Utrata życia uruchamia efekt kolizji.
    if (gameState.lives < livesBefore) {
        flashRemaining = FLASH_TIME;
        shakeRemaining = SHAKE_TIME;
        showNotification(
            gameState.lives > 0 ? `Kolizja! Pozostało żyć: ${gameState.lives}` : `Koniec gry! Wynik: ${gameState.score}`,
            'life'
        );
    }
    checkNotifications();
    if (!paused) {
        flashRemaining = Math.max(0, flashRemaining - dt);
        shakeRemaining = Math.max(0, shakeRemaining - dt);
    }
    setPlayerVisible(flashRemaining === 0 || Math.floor(flashRemaining * 12) % 2 === 0);
    setPlayerHit(flashRemaining / FLASH_TIME);
    // Po utracie życia gracz wraca na checkpoint - kończymy animację skoku.
    if (previousStatus === 'crashed' && gameState.status === 'playing') resetPlayerAnimation();
    previousStatus = gameState.status;
    cameraZ += (scene.player.position[2] - cameraZ) * Math.min(1, dt * 6);
    render();
    updateHud();
    requestAnimationFrame(frame);
}
// Bez kompletu modeli gra nie startuje - zamiast pustego ekranu gracz widzi komunikat.
try {
    const [car1, car2, car3, tree, pinetree, player] = await Promise.all([
        loadTemplate('/models/car1.glb'),
        loadTemplate('/models/car2.glb'),
        loadTemplate('/models/car3.glb'),
        loadTemplate('/models/tree.glb'),
        loadTemplate('/models/pinetree.glb'),
        loadTemplate('/models/scooter.glb')
    ]);
    addModels(scene3D, { car1, car2, car3, tree, pinetree }, player);
    requestAnimationFrame(frame);
} catch (error) {
    console.error(error);
    loadErrorMessage.textContent = error.message;
    loadErrorOverlay.hidden = false;
}

window.addEventListener('keydown', event => {
    if (event.key.toLowerCase() === 'r') {
        if (!event.repeat) {
            restartGame();
            resetPlayerAnimation();
            flashRemaining = 0;
            shakeRemaining = 0;
            setPlayerVisible(true);
            setPlayerHit(0);
            resetNotifications();
            cameraZ = scene.player.position[2];
            setPlayerDirection('ArrowUp');
            paused = false;
        }
        return;
    }
    if (event.code === 'Space') {
        // Po przegranej nie ma czego wstrzymywać.
        if (!event.repeat && gameState.status !== 'lost') paused = !paused;
        return;
    }
    if (!event.key.startsWith('Arrow')) return;
    event.preventDefault();
    if (event.repeat || paused || gameState.status !== 'playing') return;
    movePlayer(event.key);
    setPlayerDirection(event.key);
});