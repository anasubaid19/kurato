import { useEffect, useRef } from 'react'

// Port WebGL dari Aurora Veil, Kinetik UI (MIT): https://kinetik-ui.dev/components/aurora-veil
const THEMES = {
  light: { intensity: 0.34, colors: ['#8ecdf0', '#b9b9c2', '#ff9a70'] },
  dark: { intensity: 0.24, colors: ['#8ecdf0', '#8a8a94', '#ff8a5b'] },
}
const FRAME_MS = 1000 / 30
const STILL_AT_SECONDS = 4
// Gambarnya lembut, jadi setengah resolusi tidak terlihat bedanya dan jauh lebih ringan.
const RESOLUTION = 0.5

const VERTEX = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`

const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time;
uniform float intensity;
uniform vec3 c0;
uniform vec3 c1;
uniform vec3 c2;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.0;
    a *= 0.5;
  }
  return v;
}
float ribbon(float y, float center, float width) {
  float d = (y - center) / width;
  return exp(-d * d);
}

void main() {
  vec2 uv = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size;
  float x = uv.x * size.x / max(size.y, 1.0);
  float t = time * 0.12;

  float warp = fbm(vec2(x * 1.3 + t, uv.y * 0.8 - t * 0.6));
  float sway = warp * 0.35;
  float rays = 0.55 + 0.45 * fbm(vec2(x * 9.0 + warp * 2.0, t * 1.6));

  float r0 = ribbon(uv.y, 0.30 + 0.10 * sin(x * 2.2 + t * 2.6) + sway * 0.2, 0.10) * rays;
  float r1 = ribbon(uv.y, 0.46 + 0.08 * sin(x * 1.6 - t * 2.1 + 1.7) + sway * 0.25, 0.13) * rays;
  float r2 = ribbon(uv.y, 0.22 + 0.12 * sin(x * 2.9 + t * 1.4 + 3.1) - sway * 0.15, 0.07) * rays;

  // Premultiplied alpha: warna dasar datang dari background halaman.
  vec4 col = vec4(0.0);
  col = mix(col, vec4(c0, 1.0), clamp(r0 * intensity, 0.0, 1.0));
  col = mix(col, vec4(c1, 1.0), clamp(r1 * intensity * 0.85, 0.0, 1.0));
  col = mix(col, vec4(c2, 1.0), clamp(r2 * intensity * 0.75, 0.0, 1.0));
  gl_FragColor = col * (1.0 - smoothstep(0.45, 1.0, uv.y) * 0.85);
}
`

function rgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16)
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

function createProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null
}

/** Latar aurora yang bergerak pelan. Murni dekorasi. */
export function AuroraVeil() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const gl = canvas?.getContext('webgl')
    if (!canvas || !gl) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let last = 0
    let program: WebGLProgram | null = null

    const draw = (now: number) => {
      frame = 0
      if (!program) return
      if (!reduced.matches) frame = requestAnimationFrame(draw)
      if (!reduced.matches && now - last < FRAME_MS) return
      last = now
      gl.uniform1f(
        gl.getUniformLocation(program, 'time'),
        STILL_AT_SECONDS + (reduced.matches ? 0 : now / 1000),
      )
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    const redraw = () => {
      last = 0
      frame ||= requestAnimationFrame(draw)
    }

    const applyTheme = () => {
      if (!program) return
      const theme = THEMES[document.documentElement.classList.contains('dark') ? 'dark' : 'light']
      gl.uniform1f(gl.getUniformLocation(program, 'intensity'), theme.intensity)
      theme.colors.forEach((hex, i) => {
        if (program) gl.uniform3fv(gl.getUniformLocation(program, `c${i}`), rgb(hex))
      })
      redraw()
    }
    const resize = () => {
      if (!program) return
      canvas.width = Math.round(canvas.clientWidth * RESOLUTION)
      canvas.height = Math.round(canvas.clientHeight * RESOLUTION)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(gl.getUniformLocation(program, 'size'), canvas.width, canvas.height)
      redraw()
    }
    const init = () => {
      program = createProgram(gl)
      if (!program) return
      // biome-ignore lint/correctness/useHookAtTopLevel: method WebGL, bukan React hook
      gl.useProgram(program)
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
      gl.enableVertexAttribArray(0)
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
      applyTheme()
      resize()
    }
    const onLost = (e: Event) => e.preventDefault()

    init()
    const themeObserver = new MutationObserver(applyTheme)
    themeObserver.observe(document.documentElement, { attributeFilter: ['class'] })
    const sizeObserver = new ResizeObserver(resize)
    sizeObserver.observe(canvas)
    reduced.addEventListener('change', redraw)
    canvas.addEventListener('webglcontextlost', onLost)
    canvas.addEventListener('webglcontextrestored', init)

    return () => {
      cancelAnimationFrame(frame)
      themeObserver.disconnect()
      sizeObserver.disconnect()
      reduced.removeEventListener('change', redraw)
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.removeEventListener('webglcontextrestored', init)
    }
  }, [])

  return (
    <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 -z-10 size-full" />
  )
}
