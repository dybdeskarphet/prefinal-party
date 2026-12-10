import { Mesh, MeshGeometry, Shader, Sprite, Texture, type Container } from 'pixi.js';
import { DANCE_FLOOR } from '../../shared/roomMap';

// Single-Quad (2-triangle) GPU Fragment Shader for the LED Dance Floor + 60fps Heart Wave + 4 Disco Themes.
// Portable GLSL ES 1.00 (WebGL1 + WebGL2 + Safari Metal/ANGLE compatible).
const DANCE_VERT_GL = /* glsl */ `
  precision mediump float;
  attribute vec2 aPosition;
  attribute vec2 aUV;
  varying vec2 vUV;

  uniform mat3 uProjectionMatrix;
  uniform mat3 uWorldTransformMatrix;
  uniform mat3 uTransformMatrix;

  void main() {
    vUV = aUV;
    mat3 mvp = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
    gl_Position = vec4((mvp * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
  }
`;

const DANCE_FRAG_GL = /* glsl */ `
  precision mediump float;
  varying vec2 vUV;

  uniform float uBeat;
  uniform float uTheme;
  uniform float uHeartActive;
  uniform float uWaveProg;
  uniform vec2 uGrid;
  uniform vec2 uSize;

  vec3 paletteColor(float idx) {
    float k = mod(floor(idx), 6.0);
    if (uTheme < 0.5) {
      // Theme 0: Neon Club (purple / rose / cyan)
      if (k < 0.5) return vec3(0.298, 0.114, 0.420);
      if (k < 1.5) return vec3(0.482, 0.173, 0.749);
      if (k < 2.5) return vec3(0.788, 0.094, 0.431);
      if (k < 3.5) return vec3(0.114, 0.306, 0.537);
      if (k < 4.5) return vec3(0.000, 0.545, 0.545);
      return vec3(0.416, 0.173, 0.439);
    } else if (uTheme < 1.5) {
      // Theme 1: Cyber Cyan (electric teal / deep blue / ice)
      if (k < 0.5) return vec3(0.060, 0.320, 0.560);
      if (k < 1.5) return vec3(0.000, 0.620, 0.740);
      if (k < 2.5) return vec3(0.180, 0.860, 0.720);
      if (k < 3.5) return vec3(0.140, 0.240, 0.640);
      if (k < 4.5) return vec3(0.220, 0.760, 0.960);
      return vec3(0.090, 0.450, 0.660);
    } else if (uTheme < 2.5) {
      // Theme 2: Golden Gala (amber / champagne / warm rose)
      if (k < 0.5) return vec3(0.720, 0.420, 0.120);
      if (k < 1.5) return vec3(0.950, 0.720, 0.220);
      if (k < 2.5) return vec3(0.840, 0.280, 0.360);
      if (k < 3.5) return vec3(0.540, 0.200, 0.360);
      if (k < 4.5) return vec3(1.000, 0.840, 0.440);
      return vec3(0.760, 0.360, 0.220);
    }
    // Theme 3: Rainbow Rave
    if (k < 0.5) return vec3(0.960, 0.250, 0.450);
    if (k < 1.5) return vec3(1.000, 0.600, 0.180);
    if (k < 2.5) return vec3(0.960, 0.850, 0.220);
    if (k < 3.5) return vec3(0.180, 0.860, 0.560);
    if (k < 4.5) return vec3(0.200, 0.760, 0.980);
    return vec3(0.680, 0.360, 0.960);
  }

  void main() {
    vec2 cellPos = vUV * uGrid;
    vec2 cell = floor(cellPos);
    vec2 cellFrac = fract(cellPos);

    if (cellFrac.x < 0.0625 || cellFrac.x > 0.9375 || cellFrac.y < 0.0625 || cellFrac.y > 0.9375) {
      gl_FragColor = vec4(0.0);
      return;
    }

    vec3 col;
    float alpha;

    if (uHeartActive > 0.5) {
      float waveRadius = 0.25 + uWaveProg * 2.15;
      vec2 tileCenterPx = (cell + 0.5) * (uSize / uGrid);
      vec2 dfCenter = uSize * 0.5;
      float nx = (tileCenterPx.x - dfCenter.x) / (128.0 * waveRadius);
      float ny = -(tileCenterPx.y - dfCenter.y) / (118.0 * waveRadius);
      float nx2 = nx * nx;
      float ny2 = ny * ny;
      float base = nx2 + ny2 - 1.0;
      float eq = abs(base * base * base - nx2 * ny2 * ny);
      if (eq < 0.32) {
        col = eq < 0.12 ? vec3(1.0, 0.820, 0.400) : vec3(1.0, 0.302, 0.553);
        alpha = (1.0 - uWaveProg * 0.55) * 0.88;
      } else {
        col = paletteColor(cell.x + cell.y + uBeat);
        alpha = 0.36;
      }
    } else {
      float mode = mod(floor(uBeat / 12.0), 2.0);
      float waveVal = mode < 0.5
        ? (cell.x + cell.y + uBeat)
        : (floor(length(cell - uGrid * 0.5)) + uBeat);
      float pulse = mod(cell.x * 3.0 + cell.y * 5.0 + uBeat, 13.0);
      if (pulse < 0.5) {
        col = vec3(1.0, 0.820, 0.400);
        alpha = 0.54;
      } else {
        col = paletteColor(waveVal);
        alpha = 0.42;
      }
    }

    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

const FALLBACK_TINTS = [0x4c1d6b, 0x008b8b, 0xd49a2a, 0xff4d8d] as const;

export class DanceFloorShader {
  private shader: Shader | null = null;
  private fallback: Sprite | null = null;
  private theme = 0;

  constructor(targetLayer: Container) {
    try {
      const geo = new MeshGeometry({
        positions: new Float32Array([
          0, 0,
          DANCE_FLOOR.w, 0,
          DANCE_FLOOR.w, DANCE_FLOOR.h,
          0, DANCE_FLOOR.h,
        ]),
        uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
        indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
      });
      this.shader = Shader.from({
        gl: { vertex: DANCE_VERT_GL, fragment: DANCE_FRAG_GL },
        resources: {
          danceUniforms: {
            uBeat: { value: 0, type: 'f32' },
            uTheme: { value: 0, type: 'f32' },
            uHeartActive: { value: 0, type: 'f32' },
            uWaveProg: { value: 0, type: 'f32' },
            uGrid: { value: new Float32Array([DANCE_FLOOR.w / 16, DANCE_FLOOR.h / 16]), type: 'vec2<f32>' },
            uSize: { value: new Float32Array([DANCE_FLOOR.w, DANCE_FLOOR.h]), type: 'vec2<f32>' },
          },
        },
      });
      const mesh = new Mesh({ geometry: geo, shader: this.shader });
      mesh.position.set(DANCE_FLOOR.x, DANCE_FLOOR.y);
      targetLayer.addChild(mesh);
    } catch {
      const fallback = new Sprite(Texture.WHITE);
      fallback.position.set(DANCE_FLOOR.x, DANCE_FLOOR.y);
      fallback.width = DANCE_FLOOR.w;
      fallback.height = DANCE_FLOOR.h;
      fallback.tint = FALLBACK_TINTS[0];
      fallback.alpha = 0.35;
      targetLayer.addChild(fallback);
      this.fallback = fallback;
    }
  }

  setTheme(idx: number) {
    this.theme = Math.max(0, Math.min(3, idx | 0));
    if (this.fallback) this.fallback.tint = FALLBACK_TINTS[this.theme] ?? FALLBACK_TINTS[0];
  }

  update(beat: number, heartActive: boolean, waveProg: number) {
    if (!this.shader) return;
    const u = this.shader.resources.danceUniforms.uniforms;
    u.uBeat = beat;
    u.uTheme = this.theme;
    u.uHeartActive = heartActive ? 1.0 : 0.0;
    u.uWaveProg = heartActive ? waveProg : 0.0;
  }
}
