/* ==========================================================================
   kaso.law — WebGL2 3D Volumetric Raymarcher, Live Volume Slicer & Case-Pin HUD
   Hardware-accelerated 60fps orbit/pinch/slice on Desktop, Android & iOS Safari,
   with automatic high-DPI 3D wireframe/slice fallback if WebGL2 is unavailable.
   ========================================================================== */

import {
  ROUTES, VOLUME_AXES, unitToAxis, axisToUnit, evaluateHyperPoint, simulateMonteCarlo, range
} from './surface-model.mjs';

const ROUTE_LIST = ['outside', 'diy', 'ai', 'limited', 'full', 'tie'];
const ROUTE_INDEX = Object.fromEntries(ROUTE_LIST.map((k, i) => [k, i]));

const VERT_SRC = `#version 300 es
precision highp float;
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;
precision highp sampler3D;

in vec2 vUv;
out vec4 fragColor;

uniform sampler3D uVolume;
uniform sampler3D uScalar;
uniform mat4 uInvViewProj;
uniform vec3 uCamPos;
uniform vec3 uCutMin;
uniform vec3 uCutMax;
uniform float uDensity;
uniform float uSliceGlow;
uniform int uActiveCutAxis; // 0=X, 1=Y, 2=Z, -1=none

vec2 intersectBox(vec3 ro, vec3 rd, vec3 bmin, vec3 bmax) {
  vec3 safeRd = mix(rd, vec3(1e-6), lessThan(abs(rd), vec3(1e-6)));
  vec3 invR = 1.0 / safeRd;
  vec3 tbot = invR * (bmin - ro);
  vec3 ttop = invR * (bmax - ro);
  vec3 tmin = min(ttop, tbot);
  vec3 tmax = max(ttop, tbot);
  float t0 = max(max(tmin.x, tmin.y), tmin.z);
  float t1 = min(min(tmax.x, tmax.y), tmax.z);
  return vec2(t0, t1);
}

// Interleaved gradient noise to eliminate raymarching slice banding on Retina/OLED
float ign(vec2 p) {
  vec3 magic = vec3(0.06711056, 0.00583715, 52.9829189);
  return fract(magic.z * fract(dot(p, magic.xy)));
}

void main() {
  vec2 ndc = vUv * 2.0 - 1.0;
  vec4 nearH = uInvViewProj * vec4(ndc, -1.0, 1.0);
  vec4 farH  = uInvViewProj * vec4(ndc,  1.0, 1.0);
  vec3 pNear = nearH.xyz / nearH.w;
  vec3 pFar  = farH.xyz / farH.w;
  vec3 ro = uCamPos;
  vec3 rd = normalize(pFar - pNear);

  vec3 bmin = uCutMin - 0.5;
  vec3 bmax = uCutMax - 0.5;
  vec2 hit = intersectBox(ro, rd, bmin, bmax);

  if (hit.x > hit.y || hit.y < 0.0) {
    fragColor = vec4(0.0);
    return;
  }

  float tStart = max(0.0, hit.x);
  float tEnd = hit.y;

  vec3 accumColor = vec3(0.0);
  float accumAlpha = 0.0;

  // Check if entry point lies on an interior carved cut face (not outer [0,1] boundary)
  vec3 pEntry = ro + rd * (tStart + 0.0008);
  vec3 uvwEntry = clamp(pEntry + 0.5, 0.0, 1.0);
  bool onCutFace = false;
  if (uCutMin.x > 0.005 && abs(uvwEntry.x - uCutMin.x) < 0.012) onCutFace = true;
  if (uCutMax.x < 0.995 && abs(uvwEntry.x - uCutMax.x) < 0.012) onCutFace = true;
  if (uCutMin.y > 0.005 && abs(uvwEntry.y - uCutMin.y) < 0.012) onCutFace = true;
  if (uCutMax.y < 0.995 && abs(uvwEntry.y - uCutMax.y) < 0.012) onCutFace = true;
  if (uCutMin.z > 0.005 && abs(uvwEntry.z - uCutMin.z) < 0.012) onCutFace = true;
  if (uCutMax.z < 0.995 && abs(uvwEntry.z - uCutMax.z) < 0.012) onCutFace = true;

  if (onCutFace && uSliceGlow > 0.01) {
    vec4 cutVox = texture(uVolume, uvwEntry);
    vec4 s0 = texture(uScalar, uvwEntry);
    float eps = 1.0 / 36.0;
    float gx = texture(uScalar, clamp(uvwEntry + vec3(eps,0,0), 0.0, 1.0)).x - texture(uScalar, clamp(uvwEntry - vec3(eps,0,0), 0.0, 1.0)).x;
    float gy = texture(uScalar, clamp(uvwEntry + vec3(0,eps,0), 0.0, 1.0)).x - texture(uScalar, clamp(uvwEntry - vec3(0,eps,0), 0.0, 1.0)).x;
    float gz = texture(uScalar, clamp(uvwEntry + vec3(0,0,eps), 0.0, 1.0)).x - texture(uScalar, clamp(uvwEntry - vec3(0,0,eps), 0.0, 1.0)).x;
    float edgeGrad = length(vec3(gx, gy, gz));
    float contour = smoothstep(0.04, 0.16, edgeGrad);

    // Readiness threshold T contour (stored in s0.w around 0.5)
    float rGrad = abs(s0.w - 0.5);
    float tLine = 1.0 - smoothstep(0.0, 0.025, rGrad);

    vec3 faceCol = mix(cutVox.rgb * 1.12, vec3(0.98, 0.97, 0.94), contour * 0.68);
    faceCol = mix(faceCol, vec3(1.0, 0.84, 0.32), tLine * 0.55);
    float faceAlpha = clamp(uSliceGlow * (0.42 + 0.50 * cutVox.a + contour * 0.35), 0.0, 0.92);
    accumColor += faceCol * faceAlpha;
    accumAlpha += faceAlpha;
  }

  const int STEPS = 92;
  float span = max(0.001, tEnd - tStart);
  float dt = span / float(STEPS);
  float jitter = ign(gl_FragCoord.xy) * dt;
  float densityScale = uDensity * 3.35;
  float eps3 = 1.0 / 34.0;

  for (int i = 0; i < STEPS; i++) {
    if (accumAlpha > 0.965) break;
    float t = tStart + jitter + float(i) * dt;
    if (t > tEnd) break;
    vec3 pos = ro + rd * t;
    vec3 uvw = pos + 0.5;
    if (any(lessThan(uvw, uCutMin)) || any(greaterThan(uvw, uCutMax))) continue;

    vec4 samp = texture(uVolume, uvw);
    // Detect internal regime boundary transitions so interior shells glow subtly in translucent glass
    float rC = texture(uScalar, uvw).x;
    float rX = texture(uScalar, clamp(uvw + vec3(eps3, 0.0, 0.0), 0.0, 1.0)).x;
    float rY = texture(uScalar, clamp(uvw + vec3(0.0, eps3, 0.0), 0.0, 1.0)).x;
    float rZ = texture(uScalar, clamp(uvw + vec3(0.0, 0.0, eps3), 0.0, 1.0)).x;
    float shellEdge = clamp(length(vec3(rX - rC, rY - rC, rZ - rC)) * 3.2, 0.0, 0.45);

    float localDensity = samp.a + shellEdge * 0.28;
    float a = 1.0 - exp(-localDensity * densityScale * dt * 3.4);
    float shade = 0.84 + 0.24 * uvw.z + 0.08 * uvw.x;
    vec3 col = mix(samp.rgb * shade, vec3(0.98, 0.97, 0.94), shellEdge * 0.34);

    accumColor += (1.0 - accumAlpha) * col * a;
    accumAlpha += (1.0 - accumAlpha) * a;
  }

  fragColor = vec4(accumColor, clamp(accumAlpha, 0.0, 1.0));
}
`;

// Color ramps for continuous scalar modes (Euromode high-contrast scientific palettes)
function divergeRamp(v) {
  // v in [-1, +1]: Vermilion (#e03116) -> Warm Graphite (#2d3340) -> Signal Emerald (#10b981) -> Acid Mint (#7ef5d0)
  const t = range((v + 1) * 0.5, 0, 1);
  if (t < 0.48) {
    const k = t / 0.48;
    return [
      0.88 * (1 - k) + 0.20 * k,
      0.19 * (1 - k) + 0.23 * k,
      0.10 * (1 - k) + 0.30 * k
    ];
  }
  const k = (t - 0.48) / 0.52;
  if (k < 0.65) {
    const u = k / 0.65;
    return [
      0.20 * (1 - u) + 0.06 * u,
      0.23 * (1 - u) + 0.72 * u,
      0.30 * (1 - u) + 0.53 * u
    ];
  }
  const u = (k - 0.65) / 0.35;
  return [
    0.06 * (1 - u) + 0.52 * u,
    0.72 * (1 - u) + 0.95 * u,
    0.53 * (1 - u) + 0.80 * u
  ];
}

function thermalRamp(u) {
  // u in [0, 1]: Deep Cobalt (#173899) -> Cyan-Teal (#0ea58a) -> Ochre (#eab308) -> Signal Vermilion (#ff4522)
  const t = range(u, 0, 1);
  if (t < 0.35) {
    const k = t / 0.35;
    return [0.09 + 0.02 * k, 0.22 + 0.43 * k, 0.60 - 0.06 * k];
  }
  if (t < 0.72) {
    const k = (t - 0.35) / 0.37;
    return [0.11 + 0.81 * k, 0.65 + 0.07 * k, 0.54 - 0.44 * k];
  }
  const k = (t - 0.72) / 0.28;
  return [0.92 + 0.08 * k, 0.72 - 0.42 * k, 0.10 + 0.06 * k];
}

// Minimal 4x4 matrix math (column-major for WebGL)
function mat4Perspective(fovRad, aspect, near, far) {
  const f = 1 / Math.tan(fovRad / 2);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0
  ]);
}

function mat4LookAt(eye, target, up) {
  let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len; zy /= len; zz /= len;
  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  len = Math.hypot(xx, xy, xz) || 1;
  xx /= len; xy /= len; xz /= len;
  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;
  return new Float32Array([
    xx, yx, zx, 0,
    xy, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
    -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
    -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
    1
  ]);
}

function mat4Mul(a, b) {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      out[col * 4 + row] =
        a[0 * 4 + row] * b[col * 4 + 0] +
        a[1 * 4 + row] * b[col * 4 + 1] +
        a[2 * 4 + row] * b[col * 4 + 2] +
        a[3 * 4 + row] * b[col * 4 + 3];
    }
  }
  return out;
}

function mat4Invert(m) {
  const inv = new Float32Array(16);
  inv[0] = m[5]*m[10]*m[15] - m[5]*m[11]*m[14] - m[9]*m[6]*m[15] + m[9]*m[7]*m[14] + m[13]*m[6]*m[11] - m[13]*m[7]*m[10];
  inv[4] = -m[4]*m[10]*m[15] + m[4]*m[11]*m[14] + m[8]*m[6]*m[15] - m[8]*m[7]*m[14] - m[12]*m[6]*m[11] + m[12]*m[7]*m[10];
  inv[8] = m[4]*m[9]*m[15] - m[4]*m[11]*m[13] - m[8]*m[5]*m[15] + m[8]*m[7]*m[13] + m[12]*m[5]*m[11] - m[12]*m[7]*m[9];
  inv[12] = -m[4]*m[9]*m[14] + m[4]*m[10]*m[13] + m[8]*m[5]*m[14] - m[8]*m[6]*m[13] - m[12]*m[5]*m[10] + m[12]*m[6]*m[9];
  inv[1] = -m[1]*m[10]*m[15] + m[1]*m[11]*m[14] + m[9]*m[2]*m[15] - m[9]*m[3]*m[14] - m[13]*m[2]*m[11] + m[13]*m[3]*m[10];
  inv[5] = m[0]*m[10]*m[15] - m[0]*m[11]*m[14] - m[8]*m[2]*m[15] + m[8]*m[3]*m[14] + m[12]*m[2]*m[11] - m[12]*m[3]*m[10];
  inv[9] = -m[0]*m[9]*m[15] + m[0]*m[11]*m[13] + m[8]*m[1]*m[15] - m[8]*m[3]*m[13] - m[12]*m[1]*m[11] + m[12]*m[3]*m[9];
  inv[13] = m[0]*m[9]*m[14] - m[0]*m[10]*m[13] - m[8]*m[1]*m[14] + m[8]*m[2]*m[13] + m[12]*m[1]*m[10] - m[12]*m[2]*m[9];
  inv[2] = m[1]*m[6]*m[15] - m[1]*m[7]*m[14] - m[5]*m[2]*m[15] + m[5]*m[3]*m[14] + m[13]*m[2]*m[7] - m[13]*m[3]*m[6];
  inv[6] = -m[0]*m[6]*m[15] + m[0]*m[7]*m[14] + m[4]*m[2]*m[15] - m[4]*m[3]*m[14] - m[12]*m[2]*m[7] + m[12]*m[3]*m[6];
  inv[10] = m[0]*m[5]*m[15] - m[0]*m[7]*m[13] - m[4]*m[1]*m[15] + m[4]*m[3]*m[13] + m[12]*m[1]*m[7] - m[12]*m[3]*m[5];
  inv[14] = -m[0]*m[5]*m[14] + m[0]*m[6]*m[13] + m[4]*m[1]*m[14] - m[4]*m[2]*m[13] - m[12]*m[1]*m[6] + m[12]*m[2]*m[5];
  inv[3] = -m[1]*m[6]*m[11] + m[1]*m[7]*m[10] + m[5]*m[2]*m[11] - m[5]*m[3]*m[10] - m[9]*m[2]*m[7] + m[9]*m[3]*m[6];
  inv[7] = m[0]*m[6]*m[11] - m[0]*m[7]*m[10] - m[4]*m[2]*m[11] + m[4]*m[3]*m[10] + m[8]*m[2]*m[7] - m[8]*m[3]*m[6];
  inv[11] = -m[0]*m[5]*m[11] + m[0]*m[7]*m[9] + m[4]*m[1]*m[11] - m[4]*m[3]*m[9] - m[8]*m[1]*m[7] + m[8]*m[3]*m[5];
  inv[15] = m[0]*m[5]*m[10] - m[0]*m[6]*m[9] - m[4]*m[1]*m[10] + m[4]*m[2]*m[9] + m[8]*m[1]*m[6] - m[8]*m[2]*m[5];
  let det = m[0]*inv[0] + m[1]*inv[4] + m[2]*inv[8] + m[3]*inv[12];
  if (Math.abs(det) < 1e-10) return inv;
  det = 1 / det;
  for (let i = 0; i < 16; i++) inv[i] *= det;
  return inv;
}

function projectWorld(vp, x, y, z, w, h) {
  const cx = vp[0]*x + vp[4]*y + vp[8]*z + vp[12];
  const cy = vp[1]*x + vp[5]*y + vp[9]*z + vp[13];
  const cz = vp[2]*x + vp[6]*y + vp[10]*z + vp[14];
  const cw = vp[3]*x + vp[7]*y + vp[11]*z + vp[15];
  if (cw <= 0.05) return null;
  return {
    x: (cx / cw * 0.5 + 0.5) * w,
    y: (0.5 - cy / cw * 0.5) * h,
    depth: cz / cw,
    w: cw
  };
}

export const CAMERA_PRESETS = Object.freeze({
  iso:   {yaw: -0.72, pitch: 0.46, dist: 2.38, panX: 0, panY: -0.02},
  top:   {yaw: -0.02, pitch: 1.46, dist: 2.28, panX: 0, panY: 0},
  front: {yaw: 0.0,   pitch: 0.08, dist: 2.32, panX: 0, panY: 0},
  left:  {yaw: -1.57, pitch: 0.10, dist: 2.32, panX: 0, panY: 0},
  apex:  {yaw: 0.68,  pitch: 0.62, dist: 2.22, panX: 0, panY: -0.02}
});

export function createVolumeViewer({
  glCanvas,
  hudCanvas,
  sliceCanvas,
  cases = [],
  onSelectCase,
  onProbeChange,
  onHoverCase
}) {
  const N = 36; // 36^3 = 46,656 trilinear voxels -> smooth translucent iso-shells
  const volBytes = new Uint8Array(N * N * N * 4);
  const scalarBytes = new Uint8Array(N * N * N * 4);
  const regimeCounts = {outside: 0, diy: 0, ai: 0, limited: 0, full: 0, tie: 0};

  let config = {
    xAxis: 'a',
    yAxis: 'b',
    zAxis: 'j',
    colorMode: 'regime',
    density: 0.62,
    sliceGlow: 0.82,
    carveNonStarters: true,
    showPins: false,
    showCloud: false,
    tierFilter: 'all',
    cutAxis: 'y',
    cutX: [0, 1],
    cutY: [0, 1],
    cutZ: [0, 1],
    activeCaseId: 26,
    autoSpin: false,
    baseState: {}
  };

  let cam = {...CAMERA_PRESETS.iso};
  let targetCam = null;
  let animStart = 0;
  let fromCam = null;
  let rafId = 0;
  let spinRaf = 0;
  let hoveredCase = null;
  let projectedPins = [];
  let mcCache = null;

  // Initialize WebGL2 if supported
  const gl = glCanvas.getContext('webgl2', {alpha: true, antialias: true, premultipliedAlpha: false});
  let prog = null, vao = null, texVol = null, texScalar = null, uniforms = {};

  if (gl) {
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.warn('Shader compile warning:', gl.getShaderInfoLog(sh));
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (vs && fs) {
      prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, 'aPos');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

        const make3D = unit => {
          const t = gl.createTexture();
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.bindTexture(gl.TEXTURE_3D, t);
          gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
          return t;
        };
        texVol = make3D(0);
        texScalar = make3D(1);

        uniforms = {
          uVolume: gl.getUniformLocation(prog, 'uVolume'),
          uScalar: gl.getUniformLocation(prog, 'uScalar'),
          uInvViewProj: gl.getUniformLocation(prog, 'uInvViewProj'),
          uCamPos: gl.getUniformLocation(prog, 'uCamPos'),
          uCutMin: gl.getUniformLocation(prog, 'uCutMin'),
          uCutMax: gl.getUniformLocation(prog, 'uCutMax'),
          uDensity: gl.getUniformLocation(prog, 'uDensity'),
          uSliceGlow: gl.getUniformLocation(prog, 'uSliceGlow'),
          uActiveCutAxis: gl.getUniformLocation(prog, 'uActiveCutAxis')
        };
      } else {
        prog = null;
      }
    }
  }

  function valueFromCaseForAxis(c, axisId, s) {
    if (axisId === 'a') return s.a ?? 0.5;
    if (axisId === 'b') return c.defaultCash ?? s.b ?? 900;
    if (axisId === 'j') return c.stakes;
    if (axisId === 'full') return c.lawyer;
    if (axisId === 'h') return c.skill ?? 0.42;
    if (axisId === 'ao') return c.oppAi ?? 0.35;
    if (axisId === 't') return c.threshold ?? 0.45;
    if (axisId === 'discipline') return s.discipline ?? 0.8;
    return 0.5;
  }

  function focalUnitCoords() {
    const s = config.baseState;
    const valFor = ax => {
      if (ax === 'discipline') return s.discipline ?? (1 - (s.verify ?? 0) * (1 - (s.reliability ?? 0.7)));
      return s[ax] ?? 0.5;
    };
    return [
      axisToUnit(config.xAxis, valFor(config.xAxis)),
      axisToUnit(config.yAxis, valFor(config.yAxis)),
      axisToUnit(config.zAxis, valFor(config.zAxis))
    ];
  }

  function bakeVolume() {
    for (const k of ROUTE_LIST) regimeCounts[k] = 0;
    const s = config.baseState;
    const xAx = config.xAxis, yAx = config.yAxis, zAx = config.zAxis;
    const mode = config.colorMode;
    const carveNF = config.carveNonStarters;

    // Precompute axis values along [0..N-1]
    const xVals = new Float64Array(N);
    const yVals = new Float64Array(N);
    const zVals = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      xVals[i] = unitToAxis(xAx, u);
      yVals[i] = unitToAxis(yAx, u);
      zVals[i] = unitToAxis(zAx, u);
    }

    let ptr = 0;
    for (let iz = 0; iz < N; iz++) {
      const zv = zVals[iz];
      for (let iy = 0; iy < N; iy++) {
        const yv = yVals[iy];
        for (let ix = 0; ix < N; ix++) {
          const xv = xVals[ix];
          const overrides = {[xAx]: xv, [yAx]: yv, [zAx]: zv};
          const res = evaluateHyperPoint(s, overrides);
          regimeCounts[res.winner] = (regimeCounts[res.winner] || 0) + 1;

          let rgb, alpha;
          if (mode === 'regime') {
            const base = (ROUTES[res.winner] || ROUTES.outside).hex;
            if (res.winner === 'outside') {
              rgb = [0.22, 0.25, 0.32];
              alpha = carveNF ? (0.015 + 0.025 * res.survivalProb) : 0.14;
            } else {
              const glow = range((res.evNormalized + 0.15) * 0.55 + res.survivalProb * 0.35, 0, 1);
              rgb = [
                base[0] * (0.72 + 0.32 * glow) + 0.10 * glow,
                base[1] * (0.72 + 0.32 * glow) + 0.12 * glow,
                base[2] * (0.72 + 0.32 * glow) + 0.10 * glow
              ];
              alpha = 0.14 + 0.34 * Math.abs(res.evNormalized) + 0.28 * res.survivalProb;
            }
          } else if (mode === 'ev') {
            rgb = divergeRamp(res.evNormalized);
            alpha = res.winner === 'outside' && carveNF
              ? 0.03
              : (0.14 + 0.66 * Math.abs(res.evNormalized));
          } else if (mode === 'survival') {
            rgb = thermalRamp(res.survivalProb);
            alpha = res.winner === 'outside' && carveNF
              ? 0.025
              : (0.12 + 0.72 * res.survivalProb);
          } else if (mode === 'readiness') {
            rgb = thermalRamp(res.ownReady);
            const aboveGate = res.ownReady >= (overrides.t ?? s.t ?? 0.45);
            alpha = aboveGate ? (0.28 + 0.54 * res.ownReady) : (carveNF ? 0.04 : 0.18);
          } else {
            // zopa
            const zNorm = Math.tanh(res.zopa / Math.max(450, (overrides.j ?? s.j ?? 4000) * 0.35));
            rgb = divergeRamp(zNorm);
            alpha = 0.18 + 0.62 * Math.abs(zNorm);
          }

          volBytes[ptr]     = Math.round(range(rgb[0], 0, 1) * 255);
          volBytes[ptr + 1] = Math.round(range(rgb[1], 0, 1) * 255);
          volBytes[ptr + 2] = Math.round(range(rgb[2], 0, 1) * 255);
          volBytes[ptr + 3] = Math.round(range(alpha, 0, 1) * 255);

          const gateGap = range(0.5 + (res.ownReady - (overrides.t ?? s.t ?? 0.45)) * 1.5, 0, 1);
          scalarBytes[ptr]     = Math.round((ROUTE_INDEX[res.winner] / 5) * 255);
          scalarBytes[ptr + 1] = Math.round(range((res.evNormalized + 1) * 0.5, 0, 1) * 255);
          scalarBytes[ptr + 2] = Math.round(range(res.survivalProb, 0, 1) * 255);
          scalarBytes[ptr + 3] = Math.round(gateGap * 255);
          ptr += 4;
        }
      }
    }

    if (gl && prog) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_3D, texVol);
      gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, N, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, volBytes);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_3D, texScalar);
      gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, N, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, scalarBytes);
    }

    mcCache = simulateMonteCarlo(config.baseState, {trials: 400, seed: 202612 + (config.activeCaseId || 0)});
    renderCrossSection();
    requestRender();
    return {regimeCounts, totalVoxels: N * N * N, mc: mcCache};
  }

  function cameraEye(c) {
    const cosP = Math.cos(c.pitch), sinP = Math.sin(c.pitch);
    const cosY = Math.cos(c.yaw),   sinY = Math.sin(c.yaw);
    // Z-up scientific convention: X right/forward, Y depth, Z vertical height!
    return [
      c.panX + c.dist * cosP * sinY,
      c.panY - c.dist * cosP * cosY,
      c.dist * sinP
    ];
  }

  function resizeCanvasPair(canvas) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.round(rect.width * dpr);
    const ph = Math.round(rect.height * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    return {w: rect.width, h: rect.height, dpr, pw, ph};
  }

  function renderFrame(now = performance.now()) {
    rafId = 0;
    if (targetCam) {
      const t = Math.min(1, (now - animStart) / 380);
      const ease = 1 - Math.pow(1 - t, 3);
      for (const k of ['yaw', 'pitch', 'dist', 'panX', 'panY']) {
        cam[k] = fromCam[k] + (targetCam[k] - fromCam[k]) * ease;
      }
      if (t >= 1) targetCam = null;
      else requestRender();
    } else if (config.autoSpin) {
      cam.yaw += 0.0045;
      requestRender();
    }

    const glDim = resizeCanvasPair(glCanvas);
    const hudDim = resizeCanvasPair(hudCanvas);
    if (!glDim || !hudDim) return;

    const {w, h, dpr, pw, ph} = hudDim;
    const eye = cameraEye(cam);
    const target = [cam.panX, cam.panY, 0];
    // Prevent gimbal singularity near pitch = +-90 deg while keeping screen-up continuous
    const sgn = cam.pitch >= 0 ? 1 : -1;
    const up = Math.abs(cam.pitch) > 1.45 ? [-sgn * Math.sin(cam.yaw), sgn * Math.cos(cam.yaw), 0] : [0, 0, 1];
    const view = mat4LookAt(eye, target, up);
    const proj = mat4Perspective(36 * Math.PI / 180, w / h, 0.15, 14.0);
    const vp = mat4Mul(proj, view);
    const invVp = mat4Invert(vp);

    if (gl && prog) {
      gl.viewport(0, 0, pw, ph);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_3D, texVol);
      gl.uniform1i(uniforms.uVolume, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_3D, texScalar);
      gl.uniform1i(uniforms.uScalar, 1);
      gl.uniformMatrix4fv(uniforms.uInvViewProj, false, invVp);
      gl.uniform3fv(uniforms.uCamPos, eye);
      gl.uniform3f(uniforms.uCutMin, config.cutX[0], config.cutY[0], config.cutZ[0]);
      gl.uniform3f(uniforms.uCutMax, config.cutX[1], config.cutY[1], config.cutZ[1]);
      gl.uniform1f(uniforms.uDensity, config.density);
      gl.uniform1f(uniforms.uSliceGlow, config.sliceGlow);
      gl.uniform1i(uniforms.uActiveCutAxis, config.cutAxis === 'x' ? 0 : config.cutAxis === 'y' ? 1 : 2);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    const ctx = hudCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Fallback software voxel slice if WebGL2 unavailable
    if (!gl || !prog) {
      drawFallbackIsometric(ctx, vp, w, h);
    }

    drawWireframeAndAxes(ctx, vp, w, h);
    if (config.showCloud && mcCache) {
      drawStochasticCloud(ctx, vp, w, h);
    }
    if (config.showPins) {
      drawCasePins(ctx, vp, w, h);
    }
    drawFocalProbe(ctx, vp, w, h);
  }

  function drawFallbackIsometric(ctx, vp, w, h) {
    // Software fallback if WebGL2 unavailable: smooth translucent Z-planes (never circle grids)
    const sliceSteps = 10;
    const grid = 14;
    const zMin = config.cutZ[0], zMax = config.cutZ[1];
    for (let sIdx = 0; sIdx < sliceSteps; sIdx++) {
      const uz = zMin + (zMax - zMin) * ((sIdx + 0.5) / sliceSteps);
      const iz = Math.min(N - 1, Math.max(0, Math.round(uz * (N - 1))));
      for (let iyStep = 0; iyStep < grid; iyStep++) {
        const uy0 = config.cutY[0] + (config.cutY[1] - config.cutY[0]) * (iyStep / grid);
        const uy1 = config.cutY[0] + (config.cutY[1] - config.cutY[0]) * ((iyStep + 1) / grid);
        const iy = Math.min(N - 1, Math.max(0, Math.round(((uy0 + uy1) * 0.5) * (N - 1))));
        for (let ixStep = 0; ixStep < grid; ixStep++) {
          const ux0 = config.cutX[0] + (config.cutX[1] - config.cutX[0]) * (ixStep / grid);
          const ux1 = config.cutX[0] + (config.cutX[1] - config.cutX[0]) * ((ixStep + 1) / grid);
          const ix = Math.min(N - 1, Math.max(0, Math.round(((ux0 + ux1) * 0.5) * (N - 1))));
          const idx = ((iz * N + iy) * N + ix) * 4;
          const a = (volBytes[idx + 3] / 255) * config.density * 0.42;
          if (a < 0.03) continue;
          const p0 = projectWorld(vp, ux0 - 0.5, uy0 - 0.5, uz - 0.5, w, h);
          const p1 = projectWorld(vp, ux1 - 0.5, uy0 - 0.5, uz - 0.5, w, h);
          const p2 = projectWorld(vp, ux1 - 0.5, uy1 - 0.5, uz - 0.5, w, h);
          const p3 = projectWorld(vp, ux0 - 0.5, uy1 - 0.5, uz - 0.5, w, h);
          if (!p0 || !p1 || !p2 || !p3) continue;
          ctx.fillStyle = `rgba(${volBytes[idx]},${volBytes[idx + 1]},${volBytes[idx + 2]},${Math.min(0.65, a)})`;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  }

  function drawWireframeAndAxes(ctx, vp, w, h) {
    const corners = [
      [-0.5,-0.5,-0.5], [0.5,-0.5,-0.5], [0.5,0.5,-0.5], [-0.5,0.5,-0.5],
      [-0.5,-0.5, 0.5], [0.5,-0.5, 0.5], [0.5,0.5, 0.5], [-0.5,0.5, 0.5]
    ];
    const edges = [
      [0,1],[1,2],[2,3],[3,0],
      [4,5],[5,6],[6,7],[7,4],
      [0,4],[1,5],[2,6],[3,7]
    ];

    // Subtle floor grid on Z = -0.5
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.lineWidth = 1;
    for (const t of [-0.25, 0, 0.25]) {
      const a1 = projectWorld(vp, t, -0.5, -0.5, w, h), b1 = projectWorld(vp, t, 0.5, -0.5, w, h);
      const a2 = projectWorld(vp, -0.5, t, -0.5, w, h), b2 = projectWorld(vp, 0.5, t, -0.5, w, h);
      if (a1 && b1) { ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(b1.x, b1.y); ctx.stroke(); }
      if (a2 && b2) { ctx.beginPath(); ctx.moveTo(a2.x, a2.y); ctx.lineTo(b2.x, b2.y); ctx.stroke(); }
    }

    // Outer unit cube hairlines
    ctx.strokeStyle = 'rgba(242,240,234,0.28)';
    ctx.lineWidth = 1.1;
    for (const [i, j] of edges) {
      const p0 = projectWorld(vp, ...corners[i], w, h);
      const p1 = projectWorld(vp, ...corners[j], w, h);
      if (!p0 || !p1) continue;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }

    // Active Carved Sub-Volume Laser Box (highlighted in Signal Vermilion / Amber)
    const [x0, x1] = config.cutX, [y0, y1] = config.cutY, [z0, z1] = config.cutZ;
    const isCarved = x0 > 0.005 || x1 < 0.995 || y0 > 0.005 || y1 < 0.995 || z0 > 0.005 || z1 < 0.995;
    if (isCarved) {
      const cc = [
        [x0-0.5,y0-0.5,z0-0.5],[x1-0.5,y0-0.5,z0-0.5],[x1-0.5,y1-0.5,z0-0.5],[x0-0.5,y1-0.5,z0-0.5],
        [x0-0.5,y0-0.5,z1-0.5],[x1-0.5,y0-0.5,z1-0.5],[x1-0.5,y1-0.5,z1-0.5],[x0-0.5,y1-0.5,z1-0.5]
      ];
      ctx.strokeStyle = 'rgba(255, 92, 56, 0.82)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      for (const [i, j] of edges) {
        const p0 = projectWorld(vp, ...cc[i], w, h);
        const p1 = projectWorld(vp, ...cc[j], w, h);
        if (!p0 || !p1) continue;
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // Colored X, Y, Z principal axis rails + crisp typographic labels
    const xMeta = VOLUME_AXES[config.xAxis];
    const yMeta = VOLUME_AXES[config.yAxis];
    const zMeta = VOLUME_AXES[config.zAxis];

    const axesSpec = [
      {from: [-0.5,-0.5,-0.5], to: [0.5,-0.5,-0.5], labelPos: [0.56,-0.54,-0.54], color: '#ff5c38', code: 'X', meta: xMeta},
      {from: [-0.5,-0.5,-0.5], to: [-0.5,0.5,-0.5], labelPos: [-0.56,0.56,-0.54], color: '#38bdf8', code: 'Y', meta: yMeta},
      {from: [-0.5,-0.5,-0.5], to: [-0.5,-0.5,0.5], labelPos: [-0.56,-0.56,0.57], color: '#eab308', code: 'Z', meta: zMeta}
    ];

    ctx.font = '600 11px "IBM Plex Mono", ui-monospace, monospace';
    for (const ax of axesSpec) {
      const p0 = projectWorld(vp, ...ax.from, w, h);
      const p1 = projectWorld(vp, ...ax.to, w, h);
      if (p0 && p1) {
        ctx.strokeStyle = ax.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();

        // Min & Max endpoint ticks
        for (const u of [0, 0.5, 1]) {
          const tx = ax.from[0] + (ax.to[0] - ax.from[0]) * u;
          const ty = ax.from[1] + (ax.to[1] - ax.from[1]) * u;
          const tz = ax.from[2] + (ax.to[2] - ax.from[2]) * u;
          const tp = projectWorld(vp, tx, ty, tz, w, h);
          if (tp && (u === 0 || u === 1)) {
            ctx.fillStyle = 'rgba(242,240,234,0.68)';
            ctx.font = '500 9.5px "IBM Plex Mono", ui-monospace, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(ax.meta.fmt(unitToAxis(ax.meta.id, u)), tp.x, tp.y + (ax.code === 'Z' && u === 1 ? -8 : 13));
          }
        }
      }
      const lp = projectWorld(vp, ...ax.labelPos, w, h);
      if (lp) {
        const tag = `${ax.code} · ${ax.meta.short}`;
        ctx.font = '700 10.5px "IBM Plex Sans", system-ui, sans-serif';
        const tw = ctx.measureText(tag).width + 12;
        const bx = range(lp.x - tw / 2, 6, w - tw - 6);
        const by = range(lp.y - 9, 6, h - 22);
        ctx.fillStyle = 'rgba(11, 13, 18, 0.88)';
        ctx.fillRect(bx, by, tw, 18);
        ctx.strokeStyle = ax.color;
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + 0.5, by + 0.5, tw - 1, 17);
        ctx.fillStyle = ax.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tag, bx + tw / 2, by + 9.5);
      }
    }
  }

  function drawStochasticCloud(ctx, vp, w, h) {
    const [fx, fy, fz] = focalUnitCoords();
    const zoneColors = {
      settle: 'rgba(16, 185, 129, 0.78)',
      win:    'rgba(56, 189, 248, 0.82)',
      loss:   'rgba(234, 179, 8, 0.72)',
      strike: 'rgba(255, 68, 36, 0.90)',
      outside:'rgba(148, 163, 184, 0.45)'
    };
    for (const s of mcCache.samples) {
      const ux = range(fx + s.da * 0.42, 0, 1);
      const uy = range(fy + s.db * 0.42, 0, 1);
      const uz = range(fz + s.dj * 0.42, 0, 1);
      const p = projectWorld(vp, ux - 0.5, uy - 0.5, uz - 0.5, w, h);
      if (!p) continue;
      ctx.fillStyle = zoneColors[s.zone] || zoneColors.outside;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCasePins(ctx, vp, w, h) {
    projectedPins = [];
    const s = config.baseState;
    for (const c of cases) {
      if (config.tierFilter !== 'all' && c.tier !== config.tierFilter) continue;
      const ux = axisToUnit(config.xAxis, valueFromCaseForAxis(c, config.xAxis, s));
      const uy = axisToUnit(config.yAxis, valueFromCaseForAxis(c, config.yAxis, s));
      const uz = axisToUnit(config.zAxis, valueFromCaseForAxis(c, config.zAxis, s));
      const insideCut =
        ux >= config.cutX[0] - 0.01 && ux <= config.cutX[1] + 0.01 &&
        uy >= config.cutY[0] - 0.01 && uy <= config.cutY[1] + 0.01 &&
        uz >= config.cutZ[0] - 0.01 && uz <= config.cutZ[1] + 0.01;
      const p = projectWorld(vp, ux - 0.5, uy - 0.5, uz - 0.5, w, h);
      if (!p) continue;
      projectedPins.push({c, ux, uy, uz, p, insideCut});
    }

    // Painter's sort back-to-front
    projectedPins.sort((a, b) => b.p.depth - a.p.depth);

    const tierColor = {
      nonstarter: '#94a3b8',
      small_claims: '#10b981',
      missing_middle: '#f59e0b',
      federal_complex: '#38bdf8',
      appellate_scotus: '#ff4d2e'
    };

    for (const pin of projectedPins) {
      const isSelected = pin.c.id === config.activeCaseId;
      const isHover = hoveredCase && hoveredCase.id === pin.c.id;
      const alpha = isSelected || isHover ? 1.0 : (pin.insideCut ? 0.86 : 0.18);
      const radius = isSelected ? 6.5 : isHover ? 5.8 : (pin.c.tier === 'appellate_scotus' ? 4.3 : 3.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      const col = tierColor[pin.c.tier] || '#ffffff';
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(pin.p.x, pin.p.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = isSelected || isHover ? 2 : 1;
      ctx.strokeStyle = isSelected ? '#ffffff' : 'rgba(11,13,18,0.9)';
      ctx.stroke();

      if (isSelected || isHover) {
        const label = `${pin.c.code} ${pin.c.title}`;
        ctx.font = '600 10.5px "IBM Plex Sans", sans-serif';
        const tw = Math.min(260, ctx.measureText(label).width + 14);
        const lx = range(pin.p.x - tw / 2, 6, w - tw - 6);
        const ly = pin.p.y - 26 < 8 ? pin.p.y + 10 : pin.p.y - 25;
        ctx.fillStyle = 'rgba(11, 13, 18, 0.94)';
        ctx.fillRect(lx, ly, tw, 19);
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(lx + 0.5, ly + 0.5, tw - 1, 18);
        ctx.fillStyle = '#f8f7f4';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const clipped = label.length > 36 ? label.slice(0, 35) + '…' : label;
        ctx.fillText(clipped, lx + 6, ly + 10);
      }
      ctx.restore();
    }
  }

  function drawFocalProbe(ctx, vp, w, h) {
    const [fx, fy, fz] = focalUnitCoords();
    const p = projectWorld(vp, fx - 0.5, fy - 0.5, fz - 0.5, w, h);
    const floorP = projectWorld(vp, fx - 0.5, fy - 0.5, -0.5, w, h);
    const wallX = projectWorld(vp, fx - 0.5, -0.5, fz - 0.5, w, h);
    if (!p) return;

    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.1;
    if (floorP) {
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(floorP.x, floorP.y); ctx.stroke();
    }
    if (wallX) {
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(wallX.x, wallX.y); ctx.stroke();
    }
    ctx.setLineDash([]);

    // Target reticle
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 8.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p.x - 13, p.y); ctx.lineTo(p.x - 5, p.y);
    ctx.moveTo(p.x + 5, p.y);  ctx.lineTo(p.x + 13, p.y);
    ctx.moveTo(p.x, p.y - 13); ctx.lineTo(p.x, p.y - 5);
    ctx.moveTo(p.x, p.y + 5);  ctx.lineTo(p.x, p.y + 13);
    ctx.stroke();
    ctx.restore();
  }

  // Orthogonal 2D Tomographic Slice extracted directly from the active cut plane
  function renderCrossSection() {
    if (!sliceCanvas) return;
    const dim = resizeCanvasPair(sliceCanvas);
    if (!dim) return;
    const {w, h, dpr} = dim;
    const ctx = sliceCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const padL = 56, padR = 16, padT = 22, padB = 38;
    const pw = Math.max(40, w - padL - padR);
    const ph = Math.max(40, h - padT - padB);

    // Determine horizontal (uAxis), vertical (vAxis), and fixed slice coordinate
    let uAx, vAx, fixedAx, sliceU;
    if (config.cutAxis === 'x') {
      uAx = config.yAxis; vAx = config.zAxis; fixedAx = config.xAxis;
      sliceU = config.cutX[0] > 0.01 ? config.cutX[0] : (config.cutX[1] < 0.99 ? config.cutX[1] : axisToUnit(fixedAx, config.baseState[fixedAx] ?? 0.5));
    } else if (config.cutAxis === 'y') {
      uAx = config.xAxis; vAx = config.zAxis; fixedAx = config.yAxis;
      sliceU = config.cutY[0] > 0.01 ? config.cutY[0] : (config.cutY[1] < 0.99 ? config.cutY[1] : axisToUnit(fixedAx, config.baseState[fixedAx] ?? 900));
    } else {
      uAx = config.xAxis; vAx = config.yAxis; fixedAx = config.zAxis;
      sliceU = config.cutZ[0] > 0.01 ? config.cutZ[0] : (config.cutZ[1] < 0.99 ? config.cutZ[1] : axisToUnit(fixedAx, config.baseState[fixedAx] ?? 4000));
    }

    const fixedVal = unitToAxis(fixedAx, sliceU);
    const resN = 52;
    const winners = [];

    for (let row = 0; row < resN; row++) {
      const vUnit = 1 - (row + 0.5) / resN;
      const vVal = unitToAxis(vAx, vUnit);
      const rowWin = [];
      for (let col = 0; col < resN; col++) {
        const uUnit = (col + 0.5) / resN;
        const uVal = unitToAxis(uAx, uUnit);
        const snap = evaluateHyperPoint(config.baseState, {[uAx]: uVal, [vAx]: vVal, [fixedAx]: fixedVal});
        rowWin.push(snap.winner);

        let rgb;
        if (config.colorMode === 'regime') rgb = (ROUTES[snap.winner] || ROUTES.outside).hex;
        else if (config.colorMode === 'ev') rgb = divergeRamp(snap.evNormalized);
        else if (config.colorMode === 'survival') rgb = thermalRamp(snap.survivalProb);
        else if (config.colorMode === 'readiness') rgb = thermalRamp(snap.ownReady);
        else rgb = divergeRamp(Math.tanh(snap.zopa / Math.max(450, (config.baseState.j ?? 4000) * 0.35)));

        const x0 = Math.floor(padL + (col / resN) * pw);
        const x1 = Math.ceil(padL + ((col + 1) / resN) * pw);
        const y0 = Math.floor(padT + (row / resN) * ph);
        const y1 = Math.ceil(padT + ((row + 1) / resN) * ph);
        ctx.fillStyle = `rgb(${Math.round(rgb[0]*255)},${Math.round(rgb[1]*255)},${Math.round(rgb[2]*255)})`;
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      }
      winners.push(rowWin);
    }

    // Draw crisp regime contour lines on the 2D tomogram
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    for (let r = 0; r < resN; r++) {
      for (let c = 0; c < resN; c++) {
        const x = padL + (c / resN) * pw;
        const y = padT + (r / resN) * ph;
        if (c > 0 && winners[r][c] !== winners[r][c - 1]) {
          ctx.moveTo(x, y); ctx.lineTo(x, y + ph / resN);
        }
        if (r > 0 && winners[r][c] !== winners[r - 1][c]) {
          ctx.moveTo(x, y); ctx.lineTo(x + pw / resN, y);
        }
      }
    }
    ctx.stroke();

    ctx.strokeStyle = '#f2f0ea';
    ctx.lineWidth = 1;
    ctx.strokeRect(padL + 0.5, padT + 0.5, pw - 1, ph - 1);

    // Focal crosshair on slice
    const uFocal = axisToUnit(uAx, config.baseState[uAx] ?? 0.5);
    const vFocal = axisToUnit(vAx, config.baseState[vAx] ?? 0.5);
    const cx = padL + uFocal * pw;
    const cy = padT + (1 - vFocal) * ph;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(cx, cy, 5.5, 0, Math.PI * 2); ctx.stroke();

    // Axis ticks & header caption
    const uMeta = VOLUME_AXES[uAx], vMeta = VOLUME_AXES[vAx], fMeta = VOLUME_AXES[fixedAx];
    ctx.fillStyle = '#d6d3c9';
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`TOMOGRAM @ ${fMeta.short} = ${fMeta.fmt(fixedVal)}`, padL, 13);

    ctx.textAlign = 'center';
    for (const t of [0, 0.5, 1]) {
      ctx.fillText(uMeta.fmt(unitToAxis(uAx, t)), padL + t * pw, padT + ph + 14);
    }
    ctx.fillStyle = '#f2f0ea';
    ctx.fillText(uMeta.label, padL + pw / 2, h - 6);

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#d6d3c9';
    for (const t of [0, 0.5, 1]) {
      ctx.fillText(vMeta.fmt(unitToAxis(vAx, t)), padL - 6, padT + (1 - t) * ph);
    }

    sliceCanvas._sliceMeta = {padL, padT, pw, ph, uAx, vAx};
  }

  function requestRender() {
    if (!rafId) rafId = requestAnimationFrame(renderFrame);
  }

  // Pointer orbit, multi-touch pinch-zoom, and 3D case-pin hit-testing
  const pointers = new Map();
  let lastPinchDist = 0;
  let downPos = null;
  let downTime = 0;

  function findHitPin(clientX, clientY) {
    const rect = hudCanvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    let best = null, bestD = 16; // generous 16px touch/hover radius
    for (let i = projectedPins.length - 1; i >= 0; i--) {
      const pin = projectedPins[i];
      if (!pin.insideCut && pin.c.id !== config.activeCaseId) continue;
      const d = Math.hypot(pin.p.x - x, pin.p.y - y);
      if (d < bestD) { bestD = d; best = pin.c; }
    }
    return best;
  }

  hudCanvas.addEventListener('pointerdown', e => {
    hudCanvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, {x: e.clientX, y: e.clientY});
    targetCam = null;
    config.autoSpin = false;
    if (pointers.size === 1) {
      downPos = {x: e.clientX, y: e.clientY};
      downTime = performance.now();
    } else if (pointers.size === 2) {
      const [p1, p2] = [...pointers.values()];
      lastPinchDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    }
  });

  hudCanvas.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) {
      // Hover hit-test on desktop
      if (e.pointerType === 'mouse') {
        const hit = findHitPin(e.clientX, e.clientY);
        if ((hit?.id || null) !== (hoveredCase?.id || null)) {
          hoveredCase = hit;
          hudCanvas.style.cursor = hit ? 'pointer' : 'grab';
          if (onHoverCase) onHoverCase(hit);
          requestRender();
        }
      }
      return;
    }

    const prev = pointers.get(e.pointerId);
    const cur = {x: e.clientX, y: e.clientY};
    pointers.set(e.pointerId, cur);

    if (pointers.size === 1) {
      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      if (e.shiftKey) {
        const cosY = Math.cos(cam.yaw), sinY = Math.sin(cam.yaw);
        const sinP = Math.sin(cam.pitch);
        const panScale = 0.0018 * cam.dist;
        cam.panX = range(cam.panX + (-dx * cosY - dy * sinY * sinP) * panScale, -0.6, 0.6);
        cam.panY = range(cam.panY + (-dx * sinY + dy * cosY * sinP) * panScale, -0.6, 0.6);
      } else {
        cam.yaw -= dx * 0.0085;
        cam.pitch = range(cam.pitch + dy * 0.0075, -1.48, 1.48);
      }
      requestRender();
    } else if (pointers.size === 2) {
      const [p1, p2] = [...pointers.values()];
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      if (lastPinchDist > 8 && dist > 8) {
        cam.dist = range(cam.dist * (lastPinchDist / dist), 1.35, 4.2);
        requestRender();
      }
      lastPinchDist = dist;
    }
  });

  const endPointer = e => {
    if (pointers.size === 1 && downPos && performance.now() - downTime < 280) {
      const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (moved < 8) {
        const hit = findHitPin(e.clientX, e.clientY);
        if (hit && onSelectCase) onSelectCase(hit);
      }
    }
    pointers.delete(e.pointerId);
    if (pointers.size < 2) lastPinchDist = 0;
  };
  hudCanvas.addEventListener('pointerup', endPointer);
  hudCanvas.addEventListener('pointercancel', endPointer);

  // Wheel zoom only when Ctrl/Meta/Shift held OR when user clicked inside viewport, preventing scroll-traps!
  hudCanvas.addEventListener('wheel', e => {
    if (!e.ctrlKey && !e.metaKey && !e.shiftKey && document.activeElement !== hudCanvas) return;
    e.preventDefault();
    cam.dist = range(cam.dist * (e.deltaY > 0 ? 1.08 : 0.92), 1.35, 4.2);
    requestRender();
  }, {passive: false});

  if (sliceCanvas) {
    sliceCanvas.addEventListener('pointerdown', e => {
      const meta = sliceCanvas._sliceMeta;
      if (!meta || !onProbeChange) return;
      const rect = sliceCanvas.getBoundingClientRect();
      const u = range((e.clientX - rect.left - meta.padL) / meta.pw, 0, 1);
      const v = range(1 - (e.clientY - rect.top - meta.padT) / meta.ph, 0, 1);
      onProbeChange({
        [meta.uAx]: unitToAxis(meta.uAx, u),
        [meta.vAx]: unitToAxis(meta.vAx, v)
      });
    });
  }

  return {
    setConfig(patch, {rebake = true} = {}) {
      config = {...config, ...patch};
      if (rebake) return bakeVolume();
      renderCrossSection();
      requestRender();
      return {regimeCounts, totalVoxels: N * N * N, mc: mcCache};
    },
    getConfig() {
      return {...config};
    },
    setCameraPreset(name) {
      const preset = CAMERA_PRESETS[name] || CAMERA_PRESETS.iso;
      fromCam = {...cam};
      targetCam = {...preset};
      animStart = performance.now();
      config.autoSpin = false;
      requestRender();
    },
    zoomBy(factor) {
      cam.dist = range(cam.dist * factor, 1.35, 4.2);
      requestRender();
    },
    rerollStochastic() {
      mcCache = simulateMonteCarlo(config.baseState, {trials: 400, seed: 'crypto'});
      requestRender();
      return mcCache;
    },
    resize() {
      renderCrossSection();
      requestRender();
    }
  };
}
