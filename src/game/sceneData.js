// Dane logiczne gry - niezależne od sposobu renderowania.
export const rows = [
    { type: 'grass', z: 0.70 },
    { type: 'road', z: 0.00 },
    {type: 'road', z: -0.70 },
    { type: 'grass', z: -1.40 },
    { type: 'grass', z: -2.10, color: [0.90, 0.70, 0.35] }
];

export const laneDividers = [
    {z: -0.35}
];

export const scene = {
    player: { position: [0.0, 0.0, 0.70] },
    cars: [
        { position: [-0.6, 0.0, 0.0], color: [0.92, 0.12, 0.13], speed: 0.32 },
        { position: [0.40, 0.0, -0.0], color: [0.92, 0.5, 0.8], speed: 0.25 },
        { position: [0.50, 0.0, -0.7], color: [0.12, 0.30, 0.90], speed: -0.42 },
        {position: [-0.30, 0.0, -0.7], color: [0.95, 0.55, 0.1], speed: -0.25}
        
    ],
    trees: [
        { position: [-0.66, 0.0, 0.70] },
        { position: [0.66, 0.0, 0.70] }
    ],
    autumnTrees: [
        { position: [-0.0, 0.0, -0.70]},
    ]
};
