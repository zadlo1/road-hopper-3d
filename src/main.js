import * as THREE from 'three';
import { updateCars, movePlayer } from './game/gameLogic.js';
import { rows, scene } from './game/sceneData.js';
import { gameState, updateGameState, updateCrash, restartGame, getSpeedMultiplier } from './game/gameRules.js';
import { loadTemplate, makeInstance } from './three/modelLoader.js';
import { createBasicObjects, addModels, syncObjects, setPlayerDirection } from './three/objects.js';

const canvas = document.querySelector('#gameCanvas');

const scoreLabel = document.querySelector('#score');
const bestLabel = document.querySelector('#best');
const livesLabel = document.querySelector('#lives');
const speedLabel = document.querySelector('#speed');
const lanesLabel = document.querySelector('#lanes');
const carsLabel = document.querySelector('#cars');
const statusLabel = document.querySelector('#status');

const scene3D = new THREE.Scene();
scene3D.background = new THREE.Color(0x141b26);
createBasicObjects(scene3D);

const renderer3D = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer3D.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

const camera3D = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
camera3D.position.set(0, 3.6, 5.6);
camera3D.lookAt(0, -0.4, -0.6);

// Kamera podąża za graczem wzdłuż osi Z, zachowując początkowe przesunięcie.
const eyeOffsetZ = camera3D.position.z - scene.player.position[2];
const targetOffsetZ = -0.6 - scene.player.position[2];
let cameraZ = scene.player.position[2];

scene3D.add(new THREE.AmbientLight(0xffffff, 1.5));
const light = new THREE.DirectionalLight(0xffffff, 2.0);
light.position.set(-2, 5, 4);
scene3D.add(light);

const testBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 0.25, 0.25),
    new THREE.MeshBasicMaterial({ color: 0xffbf20 })
);
testBox.position.set(0, -0.25, 0.70);
scene3D.add(testBox);

function render() {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    renderer3D.setSize(w, h, false);
    camera3D.position.z = cameraZ + eyeOffsetZ;
    camera3D.lookAt(0, -0.4, cameraZ + targetOffsetZ);
    camera3D.aspect = w / h;
    camera3D.updateProjectionMatrix();
    syncObjects();
    renderer3D.render(scene3D, camera3D);
}

function updateHud() {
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

let previousTime = null;
let paused = false;
function frame(time) {
    const dt = previousTime === null
        ? 0
        : Math.min((time - previousTime) / 1000, 0.05);
    previousTime = time;
    if (!paused) {
        if (gameState.status === 'playing') {
            updateCars(dt * getSpeedMultiplier());
            updateGameState();
        } else if (gameState.status === 'crashed') {
            updateCrash(dt);
        }
    }
    cameraZ += (scene.player.position[2] - cameraZ) * Math.min(1, dt * 6);
    render();
    updateHud();
    requestAnimationFrame(frame);
}
const carTemplate = await loadTemplate('/models/car1.glb');
const previewCar = makeInstance(carTemplate, 0.40);
previewCar.position.set(0, -0.45, 0);
scene3D.add(previewCar);
scene3D.remove(testBox);

const treeTemplate = await loadTemplate('/models/tree.glb');
const previewTree = makeInstance(treeTemplate, 0.70);
previewCar.position.x = -0.45;
previewTree.position.set(0.45, -0.45, 0);
scene3D.add(previewTree);

scene3D.remove(previewCar, previewTree);
const playerTemplate = await loadTemplate('/models/scooter.glb');
const [car2Template, car3Template, pineTreeTemplate] = await Promise.all([
    loadTemplate('/models/car2.glb'),
    loadTemplate('/models/car3.glb'),
    loadTemplate('/models/pinetree.glb')
]);
addModels(scene3D, {
    car1: carTemplate,
    car2: car2Template,
    car3: car3Template,
    tree: treeTemplate,
    pinetree: pineTreeTemplate
}, playerTemplate);

requestAnimationFrame(frame);

window.addEventListener('keydown', event => {
    if (event.key.toLowerCase() === 'r') {
        if (!event.repeat) {
            restartGame();
            cameraZ = scene.player.position[2];
            setPlayerDirection('ArrowUp');
            paused = false;
        }
        return;
    }
    if (event.code === 'Space') {
        if (!event.repeat) paused = !paused;
        return;
    }
    if (!event.key.startsWith('Arrow')) return;
    event.preventDefault();
    if (event.repeat || paused || gameState.status !== 'playing') return;
    movePlayer(event.key);
    setPlayerDirection(event.key);
});