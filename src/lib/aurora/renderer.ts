import { type LinearRGB } from "./field-config";
import { VERTEX_SHADER, buildFragmentShader } from "./shader";

/**
 * WebGL lifecycle and render loop for Apple-grade Sculpted Liquid Silk Aurora.
 *
 * One draw call per frame, one full-screen triangle, zero allocations on the
 * frame path.
 */

export interface AuroraRendererOptions {
  canvas: HTMLCanvasElement;
  isDark: boolean;
  baseLinear: LinearRGB;
  intensity: number;
  resolutionScale: number;
  frameCap: number;
  octaves?: number;
}

export interface AuroraRenderer {
  /** Eased pointer in [-1, 1], plus lens presence, click pulse, and exit pop burst in [0, 1]. */
  setPointer(x: number, y: number, active?: number, pulse?: number, burst?: number): void;
  setTheme(isDark: boolean, baseLinear: LinearRGB): void;
  /** CSS pixel size of the host; recomputes the backing store. */
  resize(cssWidth: number, cssHeight: number): void;
  /** Pin the clock for reproducible screenshots. null = live. */
  setFrozenTime(seconds: number | null): void;
  start(): void;
  stop(): void;
  dispose(): void;
}

function compile(
  gl: WebGLRenderingContext,
  type: number,
  src: string,
): WebGLShader | null {
  if (gl.isContextLost()) return null;
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    if (process.env.NODE_ENV !== "production" && log) {
      console.warn("[aurora-shader] shader compile warning:", log);
    }
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

export function createAuroraRenderer(
  options: AuroraRendererOptions,
): AuroraRenderer | null {
  const { canvas } = options;

  const glOpts: WebGLContextAttributes = {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "low-power",
    preserveDrawingBuffer: false,
  };

  const gl =
    ((canvas.getContext("webgl", glOpts) ??
      canvas.getContext("experimental-webgl", glOpts)) as WebGLRenderingContext | null) ??
    null;

  if (!gl || gl.isContextLost()) return null;

  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compile(gl, gl.FRAGMENT_SHADER, buildFragmentShader());
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program);
    if (process.env.NODE_ENV !== "production" && log) {
      console.warn("[aurora-shader] link warning:", log);
    }
    gl.deleteProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  gl.useProgram(program);

  // Full-screen triangle covering [-1, -1] to [3, 3]
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const aPos = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const loc = {
    res: gl.getUniformLocation(program, "uRes"),
    time: gl.getUniformLocation(program, "uTime"),
    pointer: gl.getUniformLocation(program, "uPointer"),
    pointerActive: gl.getUniformLocation(program, "uPointerActive"),
    pointerPulse: gl.getUniformLocation(program, "uPointerPulse"),
    pointerBurst: gl.getUniformLocation(program, "uPointerBurst"),
    isDark: gl.getUniformLocation(program, "uIsDark"),
    intensity: gl.getUniformLocation(program, "uIntensity"),
    base: gl.getUniformLocation(program, "uBase"),
  };

  gl.uniform1f(loc.intensity, options.intensity);

  let isDark = options.isDark;
  let base = options.baseLinear;
  gl.uniform1f(loc.isDark, isDark ? 1 : 0);
  gl.uniform3f(loc.base, base[0], base[1], base[2]);

  let bufferW = 0;
  let bufferH = 0;
  let lastCssW = 0;
  let lastCssH = 0;
  let pointerX = 0;
  let pointerY = 0;
  let pointerActive = 0;
  let pointerPulse = 0;
  let pointerBurst = 0;
  let frozen: number | null = null;
  let raf = 0;
  let running = false;
  let epoch = 0;
  let elapsed = 0;
  let lastFrame = 0;
  let lastDrawNow = 0;
  let slowFrames = 0;
  let downgraded = false;
  let disposed = false;

  const frameCap = options.frameCap;
  const scale = options.resolutionScale > 0 ? options.resolutionScale : 1.0;

  const draw = (t: number) => {
    gl.uniform1f(loc.time, t);
    gl.uniform2f(loc.pointer, pointerX, pointerY);
    gl.uniform1f(loc.pointerActive, pointerActive);
    gl.uniform1f(loc.pointerPulse, pointerPulse);
    gl.uniform1f(loc.pointerBurst, pointerBurst);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const applyResolution = (cssW: number, cssH: number) => {
    if (disposed || cssW <= 0 || cssH <= 0) return;
    lastCssW = cssW;
    lastCssH = cssH;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    const adaptiveScale = downgraded ? scale * 0.72 : scale;
    const w = Math.max(1, Math.round(cssW * dpr * adaptiveScale));
    const h = Math.max(1, Math.round(cssH * dpr * adaptiveScale));
    if (w === bufferW && h === bufferH) return;
    bufferW = w;
    bufferH = h;
    canvas.width = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
    gl.useProgram(program);
    gl.uniform2f(loc.res, w, h);
    if (frozen !== null) {
      draw(frozen);
    }
  };

  const frame = (now: number) => {
    if (!running || disposed) return;
    if (typeof document !== "undefined" && document.hidden) {
      lastDrawNow = 0;
      raf = requestAnimationFrame(frame);
      return;
    }

    const isPointerAnimating =
      pointerActive > 0.005 || pointerPulse > 0.002 || pointerBurst > 0.002;
    const effectiveCap =
      frameCap > 0
        ? frameCap
        : downgraded
          ? isPointerAnimating
            ? 36
            : 24
          : isPointerAnimating
            ? 0
            : 30;

    if (effectiveCap > 0) {
      const minDelta = 1000 / effectiveCap - 2;
      if (now - lastFrame < minDelta) {
        raf = requestAnimationFrame(frame);
        return;
      }
    }

    if (!downgraded && lastDrawNow > 0) {
      const renderDelta = now - lastDrawNow;
      const slowThreshold = effectiveCap > 0 ? 1000 / effectiveCap + 22 : 34;
      if (renderDelta > slowThreshold && renderDelta < 250) {
        slowFrames += 1;
        if (slowFrames >= 10) {
          downgraded = true;
          applyResolution(lastCssW, lastCssH);
        }
      } else if (renderDelta <= slowThreshold) {
        slowFrames = Math.max(0, slowFrames - 1);
      }
    }

    lastFrame = now;
    lastDrawNow = now;

    if (frozen !== null) {
      draw(frozen);
    } else {
      elapsed = (now - epoch) / 1000;
      draw(elapsed);
    }

    raf = requestAnimationFrame(frame);
  };

  const api: AuroraRenderer = {
    setPointer(x, y, active = 1, pulse = 0, burst = 0) {
      pointerX = x;
      pointerY = y;
      pointerActive = active;
      pointerPulse = pulse;
      pointerBurst = burst;
      if (frozen !== null && !disposed && bufferW > 0) {
        draw(frozen);
      }
    },

    setTheme(nextIsDark, nextBase) {
      if (disposed) return;
      isDark = nextIsDark;
      base = nextBase;
      gl.useProgram(program);
      gl.uniform1f(loc.isDark, isDark ? 1 : 0);
      gl.uniform3f(loc.base, base[0], base[1], base[2]);
      if (frozen !== null && bufferW > 0) {
        draw(frozen);
      }
    },

    resize(cssW, cssH) {
      applyResolution(cssW, cssH);
    },

    setFrozenTime(sec) {
      frozen = sec;
      if (frozen !== null && bufferW > 0 && !disposed) {
        draw(frozen);
      }
    },

    start() {
      if (running || disposed) return;
      running = true;
      epoch = performance.now() - elapsed * 1000;
      lastFrame = performance.now();
      lastDrawNow = 0;
      raf = requestAnimationFrame(frame);
    },

    stop() {
      if (!running) return;
      running = false;
      cancelAnimationFrame(raf);
    },

    dispose() {
      disposed = true;
      api.stop();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };

  return api;
}
