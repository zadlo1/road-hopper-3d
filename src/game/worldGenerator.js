import { rows, laneDividers, scene } from './sceneData.js';

// Generator nieskończonej planszy. Pasy numerujemy od 0 (pole startowe)
// w głąb sceny. Teren składa się z sekcji: pas trawy (checkpoint),
// a za nim coraz więcej pasów jezdni: 2, 3, 4, ... (maksymalnie 6).
export const startZ = 0.70;
export const laneSpacing = 0.70;
export const lookAhead = 10;

const maxRoadsInSection = 6;
const checkpointColor = [0.90, 0.70, 0.35];
const carColors = [
    [0.92, 0.12, 0.13], [0.92, 0.50, 0.80], [0.12, 0.30, 0.90],
    [0.95, 0.55, 0.10], [0.60, 0.20, 0.80], [0.10, 0.70, 0.70],
    [0.95, 0.90, 0.20]
];

export function laneZ(index) {
    return Number((startZ - index * laneSpacing).toFixed(2));
}

export function laneIndex(z) {
    return Math.round((startZ - z) / laneSpacing);
}

function roadsInSection(section) {
    return Math.min(section + 2, maxRoadsInSection);
}

function random(min, max) {
    return min + Math.random() * (max - min);
}

// Kopia danych z sceneData.js - do niej wracamy przy restarcie.
const initial = structuredClone({
    rows,
    laneDividers,
    cars: scene.cars,
    trees: scene.trees,
    autumnTrees: scene.autumnTrees
});

// Sekcja 0 (2 pasy jezdni) jest zapisana w sceneData.js,
// generowanie zaczyna się od kolejnego checkpointu (sekcja 1).
let nextIndex;
let section;
let roadsLeft;

function resetState() {
    nextIndex = initial.rows.length;
    section = 1;
    roadsLeft = roadsInSection(section);
}

function addCars(z, index) {
    const direction = index % 2 === 1 ? 1 : -1;
    const count = section >= 3 ? 3 : 2;
    const width = 2.5;
    for (let i = 0; i < count; i++) {
        scene.cars.push({
            position: [-1.25 + (i + random(0.2, 0.8)) * width / count, 0.0, z],
            color: carColors[Math.floor(Math.random() * carColors.length)],
            speed: direction * random(0.22, 0.45)
        });
    }
}

function addTrees(z) {
    const count = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
        const side = Math.random() < 0.5 ? -1 : 1;
        const tree = { position: [side * random(0.60, 0.85), 0.0, z] };
        if (Math.random() < 0.35) scene.autumnTrees.push(tree);
        else scene.trees.push(tree);
    }
}

function addRow() {
    const index = nextIndex++;
    const z = laneZ(index);
    if (roadsLeft > 0) {
        const previous = rows[rows.length - 1];
        rows.push({ type: 'road', z });
        if (previous && previous.type === 'road') {
            laneDividers.push({ z: Number(((previous.z + z) / 2).toFixed(3)) });
        }
        addCars(z, index);
        roadsLeft--;
    } else {
        rows.push({ type: 'grass', z, color: checkpointColor });
        addTrees(z);
        section++;
        roadsLeft = roadsInSection(section);
    }
}

export function ensureWorld(maxLane) {
    while (nextIndex <= maxLane) addRow();
}

function removeBehind(list, limit) {
    for (let i = list.length - 1; i >= 0; i--) {
        const z = Array.isArray(list[i].position) ? list[i].position[2] : list[i].z;
        if (z > limit) list.splice(i, 1);
    }
}

// Usuwa obiekty leżące za pasem minLane, żeby scena nie rosła w nieskończoność.
export function cullWorld(minLane) {
    const limit = laneZ(minLane) + 0.001;
    removeBehind(rows, limit);
    removeBehind(laneDividers, limit);
    removeBehind(scene.cars, limit);
    removeBehind(scene.trees, limit + 0.2);
    removeBehind(scene.autumnTrees, limit + 0.2);
}

// Przywraca pierwotną planszę, tablice zostają te same obiekty w pamięci.
export function resetWorld() {
    const copy = structuredClone(initial);
    rows.splice(0, rows.length, ...copy.rows);
    laneDividers.splice(0, laneDividers.length, ...copy.laneDividers);
    scene.cars.splice(0, scene.cars.length, ...copy.cars);
    scene.trees.splice(0, scene.trees.length, ...copy.trees);
    scene.autumnTrees.splice(0, scene.autumnTrees.length, ...copy.autumnTrees);
    resetState();
    ensureWorld(lookAhead);
}

resetState();
ensureWorld(lookAhead);