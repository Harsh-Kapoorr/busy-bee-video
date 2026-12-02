import React, { useEffect, useRef } from 'react';

const VERT_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// Volumetric daylight sky + sunlit billowing cumulus clouds + subtle Antimetal dot-matrix shimmer
const FRAG_SRC = `
precision mediump float;
varying vec2 v_uv;
uniform float u_time;
uniform vec2 u_res;
uniform vec2 u_mouse;
uniform float u_dark;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.52;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = rot * p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(1.0, u_res.y);

  // Deep royal cobalt zenith -> vivid azure mid-sky -> luminous sunlit horizon
  vec3 zenith = u_dark > 0.5 ? vec3(0.012, 0.032, 0.11) : vec3(0.018, 0.09, 0.34);
  vec3 midSky = u_dark > 0.5 ? vec3(0.035, 0.13, 0.36) : vec3(0.06, 0.39, 0.88);
  vec3 lowSky = u_dark > 0.5 ? vec3(0.055, 0.18, 0.42) : vec3(0.32, 0.72, 0.99);
  vec3 bottomFade = u_dark > 0.5 ? vec3(0.035, 0.043, 0.063) : vec3(1.0, 1.0, 1.0);

  vec3 col = mix(lowSky, midSky, smoothstep(0.18, 0.62, uv.y));
  col = mix(col, zenith, smoothstep(0.55, 1.0, uv.y));

  // Subtle sunlit radial glow following cursor gently
  vec2 sunPos = vec2(0.5 + (u_mouse.x - 0.5) * 0.08, 0.36 + (u_mouse.y - 0.5) * 0.04);
  float sunDist = length((uv - sunPos) * vec2(aspect, 1.0));
  col += (u_dark > 0.5 ? vec3(0.08, 0.22, 0.45) : vec3(0.28, 0.52, 0.75)) * exp(-sunDist * 2.4) * 0.38;

  // Antimetal-inspired subtle halftone dot-matrix sphere in upper sky
  vec2 sphereCenter = vec2(0.5 + (u_mouse.x - 0.5) * 0.03, 0.64);
  vec2 sp = (uv - sphereCenter) * vec2(aspect, 1.0);
  float r = length(sp);
  if (r < 0.44) {
    vec2 grid = floor(uv * vec2(aspect * 78.0, 78.0));
    vec2 cell = fract(uv * vec2(aspect * 78.0, 78.0)) - 0.5;
    float dotMask = smoothstep(0.24, 0.08, length(cell));
    float sphereMask = smoothstep(0.44, 0.18, r);
    float wave = 0.5 + 0.5 * sin(grid.x * 0.35 + grid.y * 0.25 - u_time * 1.4);
    float continent = smoothstep(0.46, 0.68, fbm(sp * 4.2 + vec2(u_time * 0.06, 0.0)));
    float dotAlpha = dotMask * sphereMask * (0.08 + 0.22 * continent * wave);
    col = mix(col, vec3(0.82, 0.94, 1.0), dotAlpha);
  }

  // Volumetric sunlit cumulus clouds billowing across the lower half
  vec2 cloudUv = vec2(uv.x * aspect * 1.35 + u_time * 0.018, uv.y * 2.4);
  float c1 = fbm(cloudUv);
  float c2 = fbm(cloudUv * 2.1 - vec2(u_time * 0.012, 0.4));
  float cloudShape = c1 * 0.68 + c2 * 0.32;

  // Concentrate clouds along the lower 58% of the hero
  float cloudBand = smoothstep(0.64, 0.16, uv.y);
  float density = smoothstep(0.36, 0.74, cloudShape * (0.55 + 0.75 * cloudBand));

  // Sunlit bright rim on top of clouds + soft blue-gray shadow underneath
  float rim = smoothstep(0.38, 0.76, fbm(cloudUv + vec2(0.0, 0.12)));
  vec3 cloudLight = u_dark > 0.5 ? vec3(0.22, 0.34, 0.55) : vec3(1.0, 0.995, 0.985);
  vec3 cloudShadow = u_dark > 0.5 ? vec3(0.06, 0.10, 0.20) : vec3(0.76, 0.87, 0.98);
  vec3 cloudCol = mix(cloudShadow, cloudLight, clamp(rim * 1.25, 0.0, 1.0));

  col = mix(col, cloudCol, density * cloudBand * (u_dark > 0.5 ? 0.42 : 0.94));

  // Seamless dissolve into page canvas at bottom edge
  float edgeFade = smoothstep(0.18, 0.0, uv.y);
  col = mix(col, bottomFade, edgeFade);

  gl_FragColor = vec4(col, 1.0);
}
`;

export const HeroAtmosphereCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const posLoc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uMouse = gl.getUniformLocation(prog, 'u_mouse');
    const uDark = gl.getUniformLocation(prog, 'u_dark');

    let rafId = 0;
    let visible = true;
    let mouseX = 0.5;
    let mouseY = 0.5;
    const start = performance.now();

    const resize = () => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const w = Math.max(320, Math.floor(canvas.clientWidth * dpr * 0.75));
      const h = Math.max(240, Math.floor(canvas.clientHeight * dpr * 0.75));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      mouseX = e.clientX / Math.max(1, window.innerWidth);
      mouseY = 1 - e.clientY / Math.max(1, window.innerHeight);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    observer.observe(canvas);

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    resize();

    const render = () => {
      if (visible) {
        resize();
        const t = (performance.now() - start) / 1000;
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark' ? 1 : 0;
        gl.uniform1f(uTime, t);
        gl.uniform2f(uRes, canvas.width, canvas.height);
        gl.uniform2f(uMouse, mouseX, mouseY);
        gl.uniform1f(uDark, isDark);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
    />
  );
};
