import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Ścieżki modeli są względem katalogu gry, więc działa ona także z podkatalogu (np. GitHub Pages).
const loader = new GLTFLoader().setPath(import.meta.env.BASE_URL);

export async function loadTemplate(path) {
    try {
        const gltf = await loader.loadAsync(path);
        return gltf.scene;
    } catch (cause) {
        throw new Error(`Nie udało się wczytać modelu: ${path}`, { cause });
    }
}

export function makeInstance(template, targetSize) {
    const model = template.clone(true);
    let box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const largest = Math.max(size.x, size.y, size.z);
    if (largest <= 0) throw new Error('Pusty model 3D');
    model.scale.multiplyScalar(targetSize / largest);
    model.updateMatrixWorld(true);

    box = new THREE.Box3().setFromObject(model);
    model.position.x -= (box.min.x + box.max.x) / 2;
    model.position.y -= box.min.y;
    model.position.z -= (box.min.z + box.max.z) / 2;

    const root = new THREE.Group();
    root.add(model);
    return root; // zwrócenie punktu odniesienia hierarchii całej grupy
}
