import * as THREE from 'three';
import { rows, laneDividers, scene as gameScene, carEdge } from '../game/sceneData.js';
import { makeInstance } from './modelLoader.js';

export const GROUND_Y = -0.45;

export const objects = {
    playerRoot: null,
    rows: [],
    dividers: [],
    cars: new Map(),
    trees: new Map(),
    autumnTrees: new Map()
};

// Szerokość pasa obejmuje cały tor jazdy aut (od -carEdge do carEdge).
const rowGeometry = new THREE.BoxGeometry(carEdge * 2, 0.04, 0.65);
// Pasy jezdni mają pełną głębokość (0.70), żeby dwa pasy ruchu tworzyły ciągłą drogę.
const roadGeometry = new THREE.BoxGeometry(carEdge * 2, 0.04, 0.70);
const roadMaterial = new THREE.MeshBasicMaterial({ color: 0x30323a });
const dashMaterial = new THREE.MeshBasicMaterial({ color: 0xf2f2f2 });
const dashGeometry = new THREE.BoxGeometry(0.2, 0.01, 0.04);
const grassMaterial = new THREE.MeshBasicMaterial({ color: 0x2ba344 });

let sceneRef = null;
let templates = {};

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

// Orientacja modelu gracza - jeśli patrzy w złą stronę, zmień kąt (w radianach).
const PLAYER_ROTATION_Y = 0;
const PLAYER_SIZE = 0.30;

// Płynność animacji gracza (im większa wartość, tym szybsze dojście do celu).
const MOVE_SMOOTHING = 20;
const TURN_SMOOTHING = 18;

// Lekki skos podczas ruchu do przodu i do tyłu (w radianach, 0.5 ≈ 29°) - dzięki
// niemu wąski model wygląda na szerszy i lepiej wypełnia pole.
const FORWARD_TILT = 0.5;

// Kąt obrotu względem kierunku "do przodu" (w głąb planszy, -Z) dla każdej strzałki.
const DIRECTION_ANGLES = {
    ArrowUp: FORWARD_TILT,
    ArrowLeft: Math.PI / 2,
    ArrowDown: Math.PI + FORWARD_TILT,
    ArrowRight: -Math.PI / 2
};

let targetYaw = PLAYER_ROTATION_Y + FORWARD_TILT;
let lastSyncTime = performance.now();

export function setPlayerDirection(key) {
    if (!(key in DIRECTION_ANGLES)) return;
    targetYaw = PLAYER_ROTATION_Y + DIRECTION_ANGLES[key];
}

// templates: { car1, car2, car3, tree, pinetree } - wczytane wzorce modeli.
export function addModels(scene3D, loadedTemplates, playerTemplate) {
    sceneRef = scene3D;
    templates = loadedTemplates;

    // Zastąpienie prostej postaci z brył modelem 3D.
    scene3D.remove(objects.playerRoot);
    const playerRoot = makeInstance(playerTemplate, PLAYER_SIZE);
    playerRoot.rotation.y = targetYaw;
    const start = gameScene.player.position;
    playerRoot.position.set(start[0], GROUND_Y + start[1], start[2]);
    scene3D.add(playerRoot);
    objects.playerRoot = playerRoot;
}

// Poprawka orientacji: modele car2 i car3 są w pliku GLB zwrócone odwrotnie niż car1.
const CAR_YAW_OFFSET = { car1: 0, car2: Math.PI, car3: Math.PI };

function createCar(car) {
    return makeInstance(templates[car.model ?? 'car1'], 0.40);
}

function createTree(tree) {
    return makeInstance(templates[tree.model ?? 'tree'], 0.70);
}

// Drzewo jesienne: kopia modelu drzewa z przebarwionymi materiałami.
function createAutumnTree(tree) {
    const root = createTree(tree);
    root.traverse(part => {
        if (!part.isMesh) return;
        part.material = part.material.clone();
        part.material.color.multiply(new THREE.Color(1.0, 0.55, 0.25));
    });
    return root;
}

// Przerywana linia oddzielająca dwa pasy ruchu.
function createDivider() {
    const group = new THREE.Group();
    const step = 0.35;
    const count = Math.floor((carEdge * 2) / step);
    for (let i = 0; i < count; i++) {
        const dash = new THREE.Mesh(dashGeometry, dashMaterial);
        dash.position.x = -carEdge + (i + 0.5) * step;
        group.add(dash);
    }
    return group;
}

// Każdy obiekt danych gry ma przypisany własny obiekt Three.js (Map), więc
// usunięcie obiektu z początku listy nie zmienia modelu pozostałych.
function syncKeyed(map, list, create, update) {
    const alive = new Set(list);
    for (const [data, obj] of map) {
        if (!alive.has(data)) {
            sceneRef.remove(obj);
            map.delete(data);
        }
    }
    for (const data of list) {
        let obj = map.get(data);
        if (!obj) {
            obj = create(data);
            sceneRef.add(obj);
            map.set(data, obj);
        }
        update(obj, data);
    }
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
    const now = performance.now();
    const dt = Math.min((now - lastSyncTime) / 1000, 0.05);
    lastSyncTime = now;

    const p = gameScene.player.position;
    const root = objects.playerRoot;
    const dx = p[0] - root.position.x;
    const dy = GROUND_Y + p[1] - root.position.y;
    const dz = p[2] - root.position.z;
    if (Math.hypot(dx, dy, dz) > 1.2) {
        // Duży skok (powrót na checkpoint, restart) - bez płynnego dojazdu.
        root.position.set(p[0], GROUND_Y + p[1], p[2]);
    } else {
        const k = 1 - Math.exp(-dt * MOVE_SMOOTHING);
        root.position.x += dx * k;
        root.position.y += dy * k;
        root.position.z += dz * k;
    }

    // Obrót po najkrótszej drodze w stronę docelowego kąta.
    let diff = targetYaw - root.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    root.rotation.y += diff * (1 - Math.exp(-dt * TURN_SMOOTHING));

    // Pasy trawy i drogi
    resizePool(objects.rows, rows.length, () => new THREE.Mesh(rowGeometry, grassMaterial));
    rows.forEach((row, i) => {
        const mesh = objects.rows[i];
        const isRoad = row.type === 'road';
        mesh.geometry = isRoad ? roadGeometry : rowGeometry;
        mesh.material = isRoad ? roadMaterial : grassMaterial;
        mesh.position.set(0, GROUND_Y - 0.02, row.z);
    });

    // Linie podziału między pasami ruchu
    resizePool(objects.dividers, laneDividers.length, createDivider);
    laneDividers.forEach((divider, i) => {
        objects.dividers[i].position.set(0, GROUND_Y + 0.005, divider.z);
    });

    // Samochody
    syncKeyed(objects.cars, gameScene.cars, createCar, (obj, car) => {
        const v = car.position;
        obj.position.set(v[0], GROUND_Y + v[1], v[2]);
        const base = car.speed > 0 ? -Math.PI / 2 : Math.PI / 2;
        obj.rotation.y = base + (CAR_YAW_OFFSET[car.model ?? 'car1'] ?? 0);
    });

    // Drzewa
    const placeTree = (obj, tree) => {
        const v = tree.position;
        obj.position.set(v[0], GROUND_Y + v[1], v[2]);
    };
    syncKeyed(objects.trees, gameScene.trees, createTree, placeTree);
    syncKeyed(objects.autumnTrees, gameScene.autumnTrees, createAutumnTree, placeTree);
}