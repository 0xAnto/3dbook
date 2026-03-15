export const vertexShader = /* glsl */`
  attribute vec3 position;
  attribute vec3 normal;

  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;
  uniform mat3 normalMatrix;

  varying vec3 vNormal;
  varying vec3 vPosition;

  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vPosition = mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const fragmentShader = /* glsl */`
  precision highp float;

  uniform vec3 uColor;
  uniform vec3 uLightDir1;
  uniform vec3 uLightDir2;
  uniform vec3 uAmbient;

  varying vec3 vNormal;
  varying vec3 vPosition;

  void main() {
    vec3 normal = normalize(vNormal);

    // Two directional lights + ambient
    float diff1 = max(dot(normal, normalize(uLightDir1)), 0.0);
    float diff2 = max(dot(normal, normalize(uLightDir2)), 0.0);

    // Subtle AO: darken based on how much normal faces down
    float ao = 0.5 + 0.5 * vNormal.y;  // 0.5 when facing down, 1.0 when facing up
    vec3 color = uColor * (uAmbient + diff1 * 0.8 + diff2 * 0.4) * ao;
    gl_FragColor = vec4(color, 1.0);
  }
`;

export const groundVertexShader = /* glsl */`
  attribute vec3 position;

  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;

  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const groundFragmentShader = /* glsl */`
  precision highp float;

  uniform vec3 uColor;
  uniform float uOpacity;

  void main() {
    gl_FragColor = vec4(uColor, uOpacity);
  }
`;

export const highwayVertexShader = /* glsl */`
  attribute vec3 position;
  attribute vec2 uv;

  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;

  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const highwayFragmentShader = /* glsl */`
  precision highp float;

  uniform float uTime;
  uniform vec3  uColor;

  varying vec2 vUv;

  void main() {
    // Dashes scrolling toward camera (vUv.y = 0 at near end, 1 at far end)
    float segments = 20.0;
    float t = fract(vUv.y * segments - uTime * 2.0);
    float dash = step(0.45, t);  // ~55% gap, 45% dash

    // Centre glow: brightest at x=0.5, fades to edges
    float glow = 1.0 - abs(vUv.x * 2.0 - 1.0);
    glow = pow(glow, 2.0);

    float alpha = dash * glow * 0.85;
    gl_FragColor = vec4(uColor * (0.4 + 0.6 * dash), alpha);
  }
`;
