// Dane logiczne gry - niezależne od sposobu renderowania.
export const playerLimitX = 1.75;  // skrajne pole, na które może wejść gracz (siatka co 0.25)
<<<<<<< HEAD
export const terrainEdge = 1.9;    // połowa szerokości pasów drogi i trawy
export const carEdge = 1.9;        // za tą krawędzią auto wraca na drugą stronę
=======
export const terrainEdge = 1.9;    // połowa szerokości pasów drogi i trawy (jak na początku)
export const carEdge = terrainEdge;  // za tą krawędzią auto wraca na drugą stronę
>>>>>>> 9d4153f473c2ef2871a278363e771a7b7fb5e7a6

export const rows = [];

export function createLaneCars(z, index, count) {
    const direction = index % 2 === 1 ? 1 : -1;
    const speed = direction * (index % 2 === 1
        ? 0.22 + Math.random() * 0.10
        : 0.34 + Math.random() * 0.11);
    const spacing = (carEdge * 2) / count;
    const offset = Math.random() * spacing;

    return Array.from({ length: count }, (_, i) => ({
        position: [-carEdge + offset + i * spacing, 0.0, z],
        speed
    }));
}

export const laneDividers = [];

export const scene = {
    player: { position: [0.0, 0.0, 0.70] },
    cars: [],
    trees: [],
    autumnTrees: []
};