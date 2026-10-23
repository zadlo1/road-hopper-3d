import * as THREE from 'three';
import { rows, scene as gameScene, carEdge } from '../game/sceneData.js';
import { makeInstance } from './modelLoader.js';

export const GROUND_Y = -0.45;

export const objects = {
    playerRoot: null,
    rows: [],
    cars: [],
    trees: []
};

// Szerokość pasa obejmuje cały tor jazdy aut (od -carEdge do carEdge).
const rowGeometry = new THREE.BoxGeometry(carEdge * 2, 0.04, 0.65);
const roadMaterial = new THREE.MeshBasicMaterial({ color: 0x30323a });
const grassMaterial = new THREE.MeshBasicMaterial({ color: 0x2ba344 });

let sceneRef = null;
let carTemplateRef = null;
let treeTemplateRef = null;

export function createBasicObjects(scene3D) {
    sceneRef = scene3D;

    const playerRoot = new THREE.Group();
    const yellow = new THREE.MeshBasicMaterial({ color: 0xffbf20 });

    const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.24, 0.18),
        yellow
    );
    const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.13, 0.13, 0.13),
        yellow
    );

    body.position.y = 0.12;
    head.position.y = 0.30;

    playerRoot.add(body, head);
    scene3D.add(playerRoot);
    objects.playerRoot = playerRoot;
}

const PLAYER_ROTATION_Y = Math.PI;
const PLAYER_SIZE = 0.30;

export function addModels(scene3D, carTemplate, treeTemplate, playerTemplate) {
    sceneRef = scene3D;
    carTemplateRef = carTemplate;
    treeTemplateRef = treeTemplate;

    // Zastąpienie prostej postaci z brył modelem 3D.
    scene3D.remove(objects.playerRoot);
    const playerRoot = makeInstance(playerTemplate, PLAYER_SIZE);
    playerRoot.rotation.y = PLAYER_ROTATION_Y;
    scene3D.add(playerRoot);
    objects.playerRoot = playerRoot;
}

// Dopasowuje liczbę obiektów Three.js do liczby obiektów w danych gry
// (świat jest generowany i usuwany w trakcie gry).
function resizePool(pool, count, create) {
    while (pool.length < count) {
        const obj = create();
        sceneRef.add(obj);
        pool.push(obj);
    }
    while (pool.length > count) {
        sceneRef.remove(pool.pop());
    }
}

export function syncObjects() {
    // Pozycja gracza
    const p = gameScene.player.position;
    objects.playerRoot.position.set(p[0], GROUND_Y + p[1], p[2]);

    // Pasy trawy i drogi
    resizePool(objects.rows, rows.length, () => new THREE.Mesh(rowGeometry, grassMaterial));
    rows.forEach((row, i) => {
        const mesh = objects.rows[i];
        mesh.material = row.type === 'road' ? roadMaterial : grassMaterial;
        mesh.position.set(0, GROUND_Y - 0.02, row.z);
    });

    // Samochody
    resizePool(objects.cars, gameScene.cars.length, () => makeInstance(carTemplateRef, 0.40));
    gameScene.cars.forEach((car, i) => {
        const v = car.position;
        objects.cars[i].position.set(v[0], GROUND_Y + v[1], v[2]);
        objects.cars[i].rotation.y = car.speed > 0 ? -Math.PI / 2 : Math.PI / 2;
    });

    // Drzewa
    resizePool(objects.trees, gameScene.trees.length, () => makeInstance(treeTemplateRef, 0.70));
    gameScene.trees.forEach((tree, i) => {
        const v = tree.position;
        objects.trees[i].position.set(v[0], GROUND_Y + v[1], v[2]);
    });
}