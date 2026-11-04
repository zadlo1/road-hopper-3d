import { rows, laneDividers, scene, carEdge, playerLimitX } from './sceneData.js';

// Generator nieskończonej planszy. Pasy numerujemy od 0 (pole startowe)
// w głąb sceny. Teren składa się z sekcji: strefa trawy (checkpoint,
// dwa pasy), a za nią coraz więcej pasów jezdni: 2, 3, 4, ... (maksymalnie 6).
export const startZ = 0.70;
export const laneSpacing = 0.70;
export const lookAhead = 10;

const maxRoadsInSection = 6;
const grassZoneRows = 2;
const lightGrass = [0.21, 0.70, 0.29];
// Na każdym pasie trawy pojawia się od minTreesPerRow do maxTreesPerRow drzew
// (czyli 4-8 na strefę trawy z dwóch pasów) w losowych kolumnach siatki (co 0.25).
// Drzewa blokują ruch gracza, ale jedna kolumna (freeColumn) jest w całej strefie
// zawsze wolna, więc przejście na kolejny pas nigdy nie jest zablokowane.
const columnStep = 0.25;
const columnsEachSide = Math.round(playerLimitX / columnStep);
const minTreesPerRow = 2;
const maxTreesPerRow = 4;
// Minimalny odstęp między drzewami na jednym pasie (w kolumnach, 3 kolumny = 0.75),
// żeby korony drzew nie nachodziły na siebie.
const minColumnGap = 3;
let freeColumn = 0;
let zonePlan = [];
let zoneRow = 0;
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

// Losowanie modelu z wagami, np. policyjny samochód (car3) jest rzadki.
const carModels = [['car1', 45], ['car2', 45], ['car3', 10]];
const treeModels = [['tree', 55], ['pinetree', 45]];
const autumnChance = 0.15;

function pickModel(options) {
    const total = options.reduce((sum, [, weight]) => sum + weight, 0);
    let roll = Math.random() * total;
    for (const [name, weight] of options) {
        roll -= weight;
        if (roll < 0) return name;
    }
    return options[0][0];
}

function random(min, max) {
    return min + Math.random() * (max - min);
}

const initial = structuredClone({
    rows,
    laneDividers,
    cars: scene.cars,
    trees: scene.trees,
    autumnTrees: scene.autumnTrees
});

// Sekcja 0 (2 pasy jezdni i strefa trawy za nimi) jest zapisana w sceneData.js,
// generowanie zaczyna się od jezdni sekcji 1.
let nextIndex;
let section;
let roadsLeft;
let grassLeft;

function resetState() {
    nextIndex = Math.max(...initial.rows.map(row => laneIndex(row.z))) + 1;
    section = 1;
    roadsLeft = roadsInSection(section);
    grassLeft = 0;
}

function addCars(z, index) {
    // Wszystkie auta na pasie jadą z tą samą prędkością i są równo rozstawione,
    // dzięki czemu nigdy się nie nakładają.
    const direction = index % 2 === 1 ? 1 : -1;
    const speed = direction * random(0.22, 0.45);
    const count = section >= 3 ? 3 : 2;
    const width = carEdge * 2;
    for (let i = 0; i < count; i++) {
        scene.cars.push({
            position: [-carEdge + (i + 0.5) * width / count + random(-0.1, 0.1), 0.0, z],
            color: carColors[Math.floor(Math.random() * carColors.length)],
            model: pickModel(carModels),
            speed
        });
    }
}

// Losuje kolumny drzew dla jednego pasa: pomija wolną kolumnę oraz kolumny
// zajęte na sąsiednim pasie strefy, a drzewa na pasie leżą co najmniej minColumnGap od siebie.
function pickTreeColumns(count, avoid) {
    const candidates = [];
    for (let i = -columnsEachSide; i <= columnsEachSide; i++) {
        if (i !== freeColumn && !avoid.includes(i)) candidates.push(i);
    }
    // Gdyby wylosowanie żądanej liczby drzew się nie udało, bierzemy o jedno mniej.
    for (let target = count; target >= minTreesPerRow; target--) {
        for (let attempt = 0; attempt < 50; attempt++) {
            candidates.sort(() => Math.random() - 0.5);
            const chosen = [];
            for (const column of candidates) {
                if (chosen.every(c => Math.abs(c - column) >= minColumnGap)) chosen.push(column);
                if (chosen.length === target) return chosen;
            }
        }
    }
    return [];
}

function planZoneTrees() {
    zonePlan = [];
    let previous = [];
    for (let row = 0; row < grassZoneRows; row++) {
        const count = minTreesPerRow + Math.floor(Math.random() * (maxTreesPerRow - minTreesPerRow + 1));
        previous = pickTreeColumns(count, previous);
        zonePlan.push(previous);
    }
    zoneRow = 0;
}

function addTrees(z) {
    for (const column of zonePlan[zoneRow] ?? []) {
        const tree = { position: [column * columnStep, 0.0, z], model: pickModel(treeModels) };
        if (Math.random() < autumnChance) scene.autumnTrees.push(tree);
        else scene.trees.push(tree);
    }
    zoneRow++;
}

function addGrass(z) {
    const lighter = grassLeft === 1;
    rows.push(lighter ? { type: 'grass', z, color: lightGrass } : { type: 'grass', z });
    addTrees(z);
}

function addRow() {
    const index = nextIndex++;
    const z = laneZ(index);
    if (grassLeft > 0) {
        addGrass(z);
        grassLeft--;
    } else if (roadsLeft > 0) {
        const previous = rows[rows.length - 1];
        rows.push({ type: 'road', z });
        if (previous && previous.type === 'road') {
            laneDividers.push({ z: Number(((previous.z + z) / 2).toFixed(3)) });
        }
        addCars(z, index);
        roadsLeft--;
    } else {
        // Początek nowej sekcji: strefa trawy, potem więcej pasów jezdni.
        section++;
        roadsLeft = roadsInSection(section);
        grassLeft = grassZoneRows;
        freeColumn = Math.floor(random(-columnsEachSide, columnsEachSide + 1));
        planZoneTrees();
        addGrass(z);
        grassLeft--;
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