// Dane logiczne gry - niezależne od sposobu renderowania.
export const fieldHalfWidth = 1.6; // połowa szerokości pasa (zgodna z drawRow)
export const playerLimitX = 1.75;  // skrajne pole, na które może wejść gracz (siatka co 0.25)
export const carEdge = 1.9;        // za tą krawędzią auto wraca na drugą stronę

export const rows = [
    { type: 'grass', z: 1.40 },
    { type: 'grass', z: 0.70 },
    { type: 'road', z: 0.00 },
    { type: 'road', z: -0.70 },
    { type: 'grass', z: -1.40 },
    { type: 'grass', z: -2.10, color: [0.21, 0.70, 0.29] }
];

export const laneDividers = [
    {z: -0.35}
];

export const scene = {
    player: { position: [0.0, 0.0, 0.70] },
    cars: [
        { position: [-0.6, 0.0, 0.0], color: [0.92, 0.12, 0.13], model: 'car1', speed: 0.32 },
        { position: [0.40, 0.0, -0.0], color: [0.92, 0.5, 0.8], model: 'car2', speed: 0.32 },
        { position: [0.50, 0.0, -0.7], color: [0.12, 0.30, 0.90], model: 'car2', speed: -0.42 },
        {position: [-0.30, 0.0, -0.7], color: [0.95, 0.55, 0.1], model: 'car1', speed: -0.42 }
        
    ],
    trees: [
        { position: [-1.30, 0.0, 0.70], model: 'tree' },
        { position: [1.30, 0.0, 0.70], model: 'pinetree' }
    ],
    autumnTrees: [
        { position: [1.30, 0.0, -1.3]},
    ]
};