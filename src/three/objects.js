import * as THREE from 'three';
import { rows, laneDividers, scene as gameScene, carEdge, terrainEdge } from '../game/sceneData.js';
import { makeInstance } from './modelLoader.js';

const GROUND_Y = -0.45;

const objects = {
    playerRoot: null,
    rows: [],
    dividers: [],
    cars: new Map(),
    trees: new Map(),
    autumnTrees: new Map()
};

// Teren jest szerszy niż pola dostępne dla gracza (playerLimitX), a auta
// wjeżdżają i znikają dopiero za jego krawędzią (carEdge > terrainEdge).
const rowGeometry = new THREE.BoxGeometry(terrainEdge * 2, 0.04, 0.65);
// Pasy jezdni mają pełną głębokość (0.70), żeby dwa pasy ruchu tworzyły ciągłą drogę.
const roadGeometry = new THREE.BoxGeometry(terrainEdge * 2, 0.04, 0.70);
const roadMaterial = new THREE.MeshStandardMaterial({ color: 0x30323a, roughness: 1 });
const dashMaterial = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 1 });
const dashGeometry = new THREE.BoxGeometry(0.2, 0.01, 0.04);
const grassMaterial = new THREE.MeshStandardMaterial({ color: 0x2ba344, roughness: 1 });

let sceneRef = null;
let templates = {};

// Wszystkie części modelu rzucają cień.
function enableShadows(root) {
    root.traverse(part => {
        if (part.isMesh) part.castShadow = true;
    });
    return root;
}

// Efekt kolizji: miganie modelu gracza i czerwone podświetlenie jego materiałów.
const hitColor = new THREE.Color(1.0, 0.1, 0.1);
let playerMaterials = null; // materiał -> oryginalny kolor emisji

export function setPlayerVisible(visible) {
    if (objects.playerRoot) objects.playerRoot.visible = visible;
}

// amount: 0 = normalny wygląd, 1 = pełne czerwone podświetlenie.
export function setPlayerHit(amount) {
    const root = objects.playerRoot;
    if (!root) return;
    if (!playerMaterials) {
        playerMaterials = new Map();
        root.traverse(part => {
            if (part.isMesh && part.material.emissive) {
                playerMaterials.set(part.material, part.material.emissive.clone());
            }
        });
    }
    for (const [material, base] of playerMaterials) {
        material.emissive.copy(base).lerp(hitColor, amount * 0.8);
    }
}

// Orientacja modelu gracza - jeśli patrzy w złą stronę, zmień kąt (w radianach).
const PLAYER_ROTATION_Y = 0;
const PLAYER_SIZE = 0.30;

// Szybkość obrotu gracza (im większa wartość, tym szybsze dojście do kąta docelowego).
const TURN_SMOOTHING = 15;

// Animacja skoku: przesunięcie między polami (lerp w X i Z) oraz łuk w osi Y (sinus).
const JUMP_DURATION = 0.25;   // czas skoku w sekundach
const JUMP_HEIGHT = 0.12;     // maksymalna wysokość łuku
let jumpTime = 0;             // pozostały czas animacji
let jumpFromX = 0;
let jumpFromZ = 0;
let jumpToX = null;           // pole, do którego model aktualnie skacze (null = brak, ustaw bez animacji)
let jumpToZ = null;

// Kończy animację i ustawia model dokładnie na pozycji logicznej gracza
// (restart gry, powrót na checkpoint po utracie życia).
export function resetPlayerAnimation() {
    jumpTime = 0;
    jumpToX = null;
    jumpToZ = null;
}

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

    const playerRoot = enableShadows(makeInstance(playerTemplate, PLAYER_SIZE));
    playerRoot.rotation.y = targetYaw;
    const start = gameScene.player.position;
    playerRoot.position.set(start[0], GROUND_Y + start[1], start[2]);
    scene3D.add(playerRoot);
    objects.playerRoot = playerRoot;
}

// Poprawka orientacji: modele car2 i car3 są w pliku GLB zwrócone odwrotnie niż car1.
const CAR_YAW_OFFSET = { car1: 0, car2: Math.PI, car3: Math.PI };

function createCar(car) {
    return enableShadows(makeInstance(templates[car.model ?? 'car1'], 0.40));
}

function createTree(tree) {
    return enableShadows(makeInstance(templates[tree.model ?? 'tree'], 0.70));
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
    const count = Math.floor((terrainEdge * 2) / step);
    for (let i = 0; i < count; i++) {
        const dash = new THREE.Mesh(dashGeometry, dashMaterial);
        dash.receiveShadow = true;
        dash.position.x = -terrainEdge + (i + 0.5) * step;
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
    if (jumpToX === null) {
        // Pierwsza klatka lub reset - bez animacji.
        root.position.set(p[0], GROUND_Y + p[1], p[2]);
        jumpToX = p[0];
        jumpToZ = p[2];
    } else if (p[0] !== jumpToX || p[2] !== jumpToZ) {
        // Gracz przeszedł na nowe pole: skok startuje z aktualnego położenia modelu,
        // także gdy poprzedni skok jeszcze się nie zakończył.
        jumpFromX = root.position.x;
        jumpFromZ = root.position.z;
        jumpToX = p[0];
        jumpToZ = p[2];
        jumpTime = JUMP_DURATION;
    }
    if (jumpTime > 0) {
        jumpTime = Math.max(0, jumpTime - dt);
        const progress = 1 - jumpTime / JUMP_DURATION;
        root.position.x = THREE.MathUtils.lerp(jumpFromX, jumpToX, progress);
        root.position.z = THREE.MathUtils.lerp(jumpFromZ, jumpToZ, progress);
        root.position.y = GROUND_Y + p[1] + Math.sin(progress * Math.PI) * JUMP_HEIGHT;
    } else {
        root.position.set(jumpToX, GROUND_Y + p[1], jumpToZ);
    }

    // Płynny obrót po najkrótszej drodze w stronę docelowego kąta.
    const angle = root.rotation.y;
    const difference = Math.atan2(Math.sin(targetYaw - angle), Math.cos(targetYaw - angle));
    root.rotation.y = THREE.MathUtils.lerp(angle, angle + difference, 1 - Math.exp(-TURN_SMOOTHING * dt));

    // Pasy trawy i drogi
    resizePool(objects.rows, rows.length, () => {
        const mesh = new THREE.Mesh(rowGeometry, grassMaterial);
        mesh.receiveShadow = true;
        return mesh;
    });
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