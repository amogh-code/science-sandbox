import { brushVS, carveFS, heapFS, lightFS, quadVS, tintFS } from './shaders';

export type RGB = [number, number, number];
export interface SandLook { sand: RGB; dark: RGB; ink: RGB; spark: number }
export interface FieldLook { up: RGB; down: RGB; ink: [number, number] }

/** '#rrggbb' to linear light. */
export const rgb = (hex: string): RGB => {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255].map(v => (v / 255) ** 2.2) as RGB;
};

const MAX = 6000, STRIDE = 12;

/**
 * A tray of sand. Everything is a height: strokes carve it, words are pressed into it,
 * and an engine can lift the whole surface as a wave. One low sun lights the result.
 */
export class Sand {
  gl: WebGL2RenderingContext;
  w = 1; h = 1; scale = 1;
  look: SandLook; next: SandLook; sweep = -1e6;
  sun: [number, number] = [-0.62, 0.5];
  pressDepth = 5; pressInk = 1; calm: [number, number] = [-1e4, 1e5];
  private prog: Record<string, WebGLProgram> = {};
  private uni = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();
  private tex: Record<string, WebGLTexture> = {}; private fbo: Record<string, WebGLFramebuffer> = {};
  private quad: WebGLVertexArrayObject; private brush: WebGLVertexArrayObject; private strokes = new Float32Array(MAX * STRIDE); private n = 0; private buf: WebGLBuffer;
  private rect = [0, 0, 1, 1]; private amp = 0; private fieldLook: FieldLook = { up: [1, 1, 1], down: [0, 0, 0], ink: [0, 0] }; private fieldSize = '';
  private fade = 0;

  constructor(public canvas: HTMLCanvasElement, look: SandLook) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('no webgl2');
    this.gl = gl; this.look = look; this.next = look;
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no float targets');
    gl.getExtension('OES_texture_float_linear');
    const link = (name: string, vs: string, fs: string) => {
      const p = gl.createProgram()!;
      for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
        const s = gl.createShader(t)!; gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(name + ': ' + gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.bindAttribLocation(p, 0, 'a'); gl.bindAttribLocation(p, 1, 'seg'); gl.bindAttribLocation(p, 2, 'shape'); gl.bindAttribLocation(p, 3, 'tint');
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(name + ': ' + gl.getProgramInfoLog(p));
      this.prog[name] = p; this.uni.set(p, new Map());
    };
    link('carve', brushVS, carveFS); link('tint', brushVS, tintFS); link('heap', quadVS, heapFS); link('light', quadVS, lightFS);
    const corner = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, corner); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.quad = gl.createVertexArray()!; gl.bindVertexArray(this.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.brush = gl.createVertexArray()!; gl.bindVertexArray(this.brush); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.buf = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.strokes.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, STRIDE * 4, i * 16); gl.vertexAttribDivisor(i + 1, 1); }
    for (const t of ['carve', 'tint', 'heap', 'press', 'field']) {
      this.tex[t] = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.tex[t]);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, 1, 1, 0, gl.RG, gl.FLOAT, new Float32Array(2));
    gl.bindTexture(gl.TEXTURE_2D, this.tex.press); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    for (const f of ['carve', 'tint', 'heap']) this.fbo[f] = gl.createFramebuffer()!;
  }

  /** Size in CSS pixels, and how many texels each one gets. */
  resize(w: number, h: number, scale: number) {
    const gl = this.gl, W = Math.round(w * scale), H = Math.round(h * scale);
    this.w = w; this.h = h; this.scale = scale; this.canvas.width = W; this.canvas.height = H;
    const make = (t: string, internal: number, format: number, type: number) => {
      gl.bindTexture(gl.TEXTURE_2D, this.tex[t]); gl.texImage2D(gl.TEXTURE_2D, 0, internal, W, H, 0, format, type, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo[t]); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex[t], 0);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    };
    make('carve', gl.RG16F, gl.RG, gl.HALF_FLOAT); make('tint', gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE); make('heap', gl.RG16F, gl.RG, gl.HALF_FLOAT);
  }

  /** Carve a stroke. Width and depth are in CSS pixels. */
  stroke(x0: number, y0: number, x1: number, y1: number, width: number, depth: number, color?: RGB | null, alpha = 1, lip = 0.42) {
    if (this.n >= MAX) this.flush();
    const s = this.strokes, i = this.n++ * STRIDE;
    s[i] = x0; s[i + 1] = y0; s[i + 2] = x1; s[i + 3] = y1; s[i + 4] = width; s[i + 5] = depth; s[i + 6] = lip; s[i + 7] = 0;
    s[i + 8] = color ? color[0] : 0; s[i + 9] = color ? color[1] : 0; s[i + 10] = color ? color[2] : 0; s[i + 11] = color ? alpha : 0;
  }

  private u(p: WebGLProgram, name: string) { const m = this.uni.get(p)!; if (!m.has(name)) m.set(name, this.gl.getUniformLocation(p, name)); return m.get(name)!; }
  private use(name: string) { const p = this.prog[name]; this.gl.useProgram(p); return p; }
  private bind(p: WebGLProgram, unit: number, name: string) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, this.tex[name]); gl.uniform1i(this.u(p, name), unit); }

  private flush() {
    if (!this.n) return;
    const gl = this.gl; gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.bindVertexArray(this.brush); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.strokes.subarray(0, this.n * STRIDE)); gl.enable(gl.BLEND);
    let p = this.use('carve'); gl.uniform2f(this.u(p, 'size'), this.w, this.h); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo.carve);
    gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n);
    p = this.use('tint'); gl.uniform2f(this.u(p, 'size'), this.w, this.h); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo.tint);
    gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n);
    gl.disable(gl.BLEND); this.n = 0;
  }

  /** Let grooves slump back. rate is the share lost each second. */
  settle(rate: number, dt: number) {
    this.fade += rate * dt; if (this.fade < 0.012) return;
    const k = 1 - this.fade, gl = this.gl; this.fade = 0; this.flush();
    this.veil(k, 0, 0, this.canvas.width, this.canvas.height); gl.disable(gl.SCISSOR_TEST);
  }
  private veil(k: number, x: number, y: number, w: number, h: number) {
    const gl = this.gl; gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, Math.max(0, w), h);
    if (k === 0) { gl.clearColor(0, 0, 0, 0); for (const f of ['carve', 'tint']) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo[f]); gl.clear(gl.COLOR_BUFFER_BIT); } return; }
    gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ZERO, gl.CONSTANT_ALPHA); gl.blendColor(0, 0, 0, k);
    const p = this.use('tint'); gl.uniform2f(this.u(p, 'size'), this.w, this.h); gl.bindVertexArray(this.brush);
    const m = Math.max(this.w, this.h) * 2; gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array([0, 0, this.w, this.h, m, 0, 0, 0, 0, 0, 0, 0]));
    for (const f of ['carve', 'tint']) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo[f]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1); }
    gl.disable(gl.BLEND);
  }
  /** Rub out everything between two x positions. */
  rub(x0: number, x1: number) {
    this.flush(); const s = this.scale;
    this.veil(0, Math.floor(x0 * s), 0, Math.ceil((x1 - x0) * s), this.canvas.height); this.gl.disable(this.gl.SCISSOR_TEST);
  }

  press(img: HTMLCanvasElement) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.tex.press); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); }

  /** Lift the surface by an engine's own grid. data holds one height per cell, row 0 at the top. */
  field(data: Float32Array, cols: number, rows: number, rect: [number, number, number, number], amp: number, look?: FieldLook) {
    const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.tex.field); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    const size = cols + 'x' + rows;
    if (size !== this.fieldSize) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, cols, rows, 0, gl.RED, gl.FLOAT, data); this.fieldSize = size; }
    else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, cols, rows, gl.RED, gl.FLOAT, data);
    this.rect = rect; this.amp = amp; if (look) this.fieldLook = look;
  }
  flat() { this.amp = 0; }

  render(time: number) {
    const gl = this.gl; this.flush(); gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.bindVertexArray(this.quad);
    let p = this.use('heap'); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo.heap);
    this.bind(p, 0, 'carve'); this.bind(p, 1, 'press'); this.bind(p, 2, 'field');
    gl.uniform4fv(this.u(p, 'rect'), this.rect); gl.uniform1f(this.u(p, 'amp'), this.amp); gl.uniform1f(this.u(p, 'pressDepth'), this.pressDepth); gl.uniform1f(this.u(p, 'sweep'), this.sweep); gl.uniform2fv(this.u(p, 'calm'), this.calm); gl.uniform2f(this.u(p, 'size'), this.w, this.h);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    p = this.use('light'); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.bind(p, 0, 'heap'); this.bind(p, 1, 'tint'); this.bind(p, 2, 'press'); this.bind(p, 3, 'field');
    gl.uniform2f(this.u(p, 'size'), this.w, this.h); gl.uniform4fv(this.u(p, 'rect'), this.rect); gl.uniform1f(this.u(p, 'amp'), this.amp); gl.uniform1f(this.u(p, 'scale'), this.scale);
    gl.uniform1f(this.u(p, 'sweep'), this.sweep); gl.uniform2fv(this.u(p, 'calm'), this.calm); gl.uniform1f(this.u(p, 'time'), time); gl.uniform1f(this.u(p, 'pressInk'), this.pressInk); gl.uniform2fv(this.u(p, 'sun'), this.sun);
    const a = this.look, b = this.next, f = this.fieldLook;
    gl.uniform3fv(this.u(p, 'sandA'), a.sand); gl.uniform3fv(this.u(p, 'darkA'), a.dark); gl.uniform3fv(this.u(p, 'sandB'), b.sand); gl.uniform3fv(this.u(p, 'darkB'), b.dark);
    gl.uniform1f(this.u(p, 'sparkA'), a.spark); gl.uniform1f(this.u(p, 'sparkB'), b.spark);
    gl.uniform3fv(this.u(p, 'fieldUp'), f.up); gl.uniform3fv(this.u(p, 'fieldDown'), f.down); gl.uniform2fv(this.u(p, 'fieldInk'), f.ink);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
