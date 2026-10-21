// Kod GLSL jest tekstem, który WebGL przekazuje do kompilatora GPU.
export const vertexShaderSource = `#version 300 es

in vec3 aPosition;
uniform vec3 uPosition;
uniform vec3 uScale;
uniform float uAspect;

void main() {
    vec3 p = aPosition * uScale + uPosition;
    float screenX = p.x - p.z * 0.22;
    float screenY = p.y * 0.8 + p.z * 0.35 + 0.15;
    float depth = p.z * 0.25 - p.y * 0.15;
    gl_Position = vec4(screenX / uAspect, screenY, depth, 1.0);
}
`;
