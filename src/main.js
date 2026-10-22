import { mat4 } from 'gl-matrix';
import { updateCars, movePlayer } from './game/gameLogic.js';
import { rows, laneDividers, scene } from './game/sceneData.js';
import { gameState, updateGameState, updateCrash, restartGame, getSpeedMultiplier } from './game/gameRules.js';
import {
    createProgram, vertexShaderSource, fragmentShaderSource,
    createMesh, planeGeometry, cubeGeometry,
    drawRow, drawLaneDivider, drawPlayer, drawCar, drawTree, drawAutumnTree
} from './webgl/index.js';

const canvas = document.querySelector('#gameCanvas');
const gl = canvas.getContext('webgl2');
if (!gl) throw new Error('Ta przeglądarka nie udostępnia WebGL2.');

const scoreLabel = document.querySelector('#score');
const bestLabel = document.querySelector('#best');
const livesLabel = document.querySelector('#lives');
const speedLabel = document.querySelector('#speed');
const statusLabel = document.querySelector('#status');

const program = createProgram(gl, vertexShaderSource, fragmentShaderSource);
gl.useProgram(program);

const uniforms = {
    model: gl.getUniformLocation(program, 'uModel'),
    view: gl.getUniformLocation(program, 'uView'),
    projection: gl.getUniformLocation(program, 'uProjection'),
    color: gl.getUniformLocation(program, 'uColor')
};


// Każda geometria trafia do GPU tylko raz.
const planeMesh = createMesh(gl, program, planeGeometry);
const cubeMesh = createMesh(gl, program, cubeGeometry);

const camera = {
    eye: [0.0, 3.6, 5.6],        // Gdzie stoi kamera? (za graczem, nad planszą)
    target: [0.0, -0.4, -0.6],   // Na co patrzy? (w głąb planszy)
    up: [0, 1, 0],               // Gdzie jest góra obrazu?
    fov: 35                      // Pionowy kąt widzenia w stopniach
};

// Kamera podąża za graczem wzdłuż osi Z, zachowując początkowe przesunięcie.
const eyeOffsetZ = camera.eye[2] - scene.player.position[2];
const targetOffsetZ = camera.target[2] - scene.player.position[2];
let cameraZ = scene.player.position[2];

function resizeCanvas() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
}

function render() {
    resizeCanvas();
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0.075, 0.10, 0.15, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(program);
    const aspect = canvas.width / canvas.height;
    const view = mat4.create();
    const eye = [camera.eye[0], camera.eye[1], cameraZ + eyeOffsetZ];
    const target = [camera.target[0], camera.target[1], cameraZ + targetOffsetZ];
    mat4.lookAt(view, eye, target, camera.up);
    const projection = mat4.create();
    mat4.perspective(projection, camera.fov * Math.PI / 180, aspect, 0.1, 100);
    gl.uniformMatrix4fv(uniforms.view, false, view);
    gl.uniformMatrix4fv(uniforms.projection, false, projection);


    for (const row of rows) drawRow(gl, planeMesh, uniforms, row);
    drawPlayer(gl, cubeMesh, uniforms, scene.player);
    for (const car of scene.cars) drawCar(gl, cubeMesh, uniforms, car);
    for (const tree of scene.trees) drawTree(gl, cubeMesh, uniforms, tree);
    for (const tree of scene.autumnTrees) drawAutumnTree(gl, cubeMesh, uniforms, tree);
    for (const divider of laneDividers) drawLaneDivider(gl, planeMesh, uniforms, divider);
}

function updateHud() {
    scoreLabel.textContent = `Punkty: ${gameState.score}`;
    bestLabel.textContent = `Rekord: ${gameState.bestScore}`;
    livesLabel.textContent = `Życia: ${gameState.lives}`;
    speedLabel.textContent = `Prędkość aut: x${getSpeedMultiplier().toFixed(2)}`;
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
requestAnimationFrame(frame);
window.addEventListener('resize', render);

window.addEventListener('keydown', event => {
    if (event.key.toLowerCase() === 'r') {
        if (!event.repeat) {
            restartGame();
            cameraZ = scene.player.position[2];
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
});