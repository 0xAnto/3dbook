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
