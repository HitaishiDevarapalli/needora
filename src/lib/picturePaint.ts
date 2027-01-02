/** Draws one picture, or one moment of a video, into a frame: cropped, turned, coloured and with words on top. */
export interface Look { light: number; contrast: number; colour: number; warm: number; fade: number; edge: number }
export interface Crop { zoom: number; /** Where the middle of the frame is, in parts of the picture from its centre. */ x: number; y: number; turn: number; tilt: number; flip: boolean }
export interface Size { width: number; height: number }

export const PLAIN: Look = { light: 0, contrast: 0, colour: 0, warm: 0, fade: 0, edge: 0 };
export const WHOLE: Crop = { zoom: 1, x: 0, y: 0, turn: 0, tilt: 0, flip: false };
export const LOOKS: { name: string; look: Look }[] = [
  { name: 'Original', look: PLAIN },
  { name: 'Bright', look: { light: 28, contrast: 6, colour: 10, warm: 0, fade: 0, edge: 0 } },
  { name: 'Vivid', look: { light: 6, contrast: 22, colour: 42, warm: 4, fade: 0, edge: 0 } },
  { name: 'Fresh', look: { light: 14, contrast: 10, colour: 18, warm: -22, fade: 0, edge: 0 } },
  { name: 'Sunny', look: { light: 14, contrast: 8, colour: 16, warm: 38, fade: 0, edge: 0 } },
  { name: 'Soft', look: { light: 12, contrast: -20, colour: -10, warm: 10, fade: 34, edge: 0 } },
  { name: 'Film', look: { light: 2, contrast: 14, colour: -24, warm: 18, fade: 44, edge: 34 } },
  { name: 'Drama', look: { light: -10, contrast: 42, colour: -8, warm: -6, fade: 0, edge: 62 } },
  { name: 'Night', look: { light: -16, contrast: 18, colour: -4, warm: -42, fade: 14, edge: 46 } },
  { name: 'Black & white', look: { light: 4, contrast: 20, colour: -100, warm: 0, fade: 0, edge: 16 } },
];

const turned = (size: Size, turn: number): Size => (turn % 2 ? { width: size.height, height: size.width } : size);

/** How big the picture is drawn, and how far its middle may move before an edge shows. */
function place(picture: Size, frame: Size, crop: Crop) {
  const { width, height } = turned(picture, crop.turn);
  const angle = (crop.tilt * Math.PI) / 180;
  const cos = Math.abs(Math.cos(angle)), sin = Math.abs(Math.sin(angle));
  const across = frame.width * cos + frame.height * sin, down = frame.width * sin + frame.height * cos;
  const scale = Math.max(across / width, down / height) * crop.zoom;
  return { width, height, scale, angle, roomX: Math.max(0, 0.5 - across / scale / width / 2), roomY: Math.max(0, 0.5 - down / scale / height / 2) };
}
/** The smallest zoom: the whole picture is inside the frame. */
export function leastZoom(picture: Size, frame: Size, crop: Crop) {
  const { width, height, scale } = place(picture, frame, { ...crop, zoom: 1 });
  return Math.min(1, Math.min(frame.width / width, frame.height / height) / scale);
}
export function inside(picture: Size, frame: Size, crop: Crop): Crop {
  const { roomX, roomY } = place(picture, frame, crop);
  return { ...crop, x: Math.max(-roomX, Math.min(roomX, crop.x)), y: Math.max(-roomY, Math.min(roomY, crop.y)) };
}
/** Moves the picture with the finger. `dx` and `dy` are parts of the frame's width and height. */
export function drag(picture: Size, frame: Size, crop: Crop, dx: number, dy: number): Crop {
  const { width, height, scale, angle } = place(picture, frame, crop);
  const px = (-dx * frame.width) / scale, py = (-dy * frame.height) / scale;
  const cos = Math.cos(-angle), sin = Math.sin(-angle);
  return inside(picture, frame, { ...crop, x: crop.x + (px * cos - py * sin) / width, y: crop.y + (px * sin + py * cos) / height });
}

const VERTEX = `#version 300 es
in vec2 corner; out vec2 at;
void main() { at = vec2(corner.x, -corner.y) * .5 + .5; gl_Position = vec4(corner, 0., 1.); }`;
const FRAGMENT = `#version 300 es
precision highp float; in vec2 at; out vec4 colour;
uniform sampler2D picture, words; uniform vec2 frame, size, move; uniform float scale, angle; uniform int turn; uniform bool flip;
uniform float light, contrast, tint, warm, fade, edge; uniform vec3 behind;
void main() {
  vec2 p = (at - .5) * frame / scale;
  float c = cos(-angle), s = sin(-angle);
  vec2 q = vec2(p.x * c - p.y * s, p.x * s + p.y * c) / size + move;
  if (flip) q.x = -q.x;
  if (turn == 1) q = vec2(q.y, -q.x); else if (turn == 2) q = -q; else if (turn == 3) q = vec2(-q.y, q.x);
  q += .5;
  vec3 k = texture(picture, q).rgb;
  k *= exp2(light);
  k = (k - .5) * (1. + contrast) + .5;
  float grey = dot(k, vec3(.2126, .7152, .0722));
  k = mix(vec3(grey), k, 1. + tint);
  k *= vec3(1. + warm * .16, 1. + warm * .025, 1. - warm * .18);
  k = mix(k, k * .78 + vec3(.13, .145, .14), fade);
  k *= 1. - edge * smoothstep(.32, .86, length((at - .5) * vec2(1., 1.05)));
  bool out_ = q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.;
  k = out_ ? behind : clamp(k, 0., 1.);
  vec4 w = texture(words, at);
  colour = vec4(w.rgb + k * (1. - w.a), 1.);
}`;

export type Painter = ReturnType<typeof makePainter>;
/** Null when this browser can't draw this way. */
export function makePainter(canvas: HTMLCanvasElement | OffscreenCanvas, behind: [number, number, number]) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true }) as WebGL2RenderingContext | null;
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, 'corner');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const spot = (name: string) => gl.getUniformLocation(program, name);
  const at = Object.fromEntries(['frame', 'size', 'move', 'scale', 'angle', 'turn', 'flip', 'light', 'contrast', 'tint', 'warm', 'fade', 'edge'].map((name) => [name, spot(name)]));
  gl.uniform3f(spot('behind'), ...behind);
  const textures = ['picture', 'words'].map((name, unit) => {
    const texture = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.uniform1i(spot(name), unit);
    return texture;
  });
  // A large photo shown small would sparkle without its smaller copies.
  const load = (unit: number, source: TexImageSource, smooth: boolean) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, textures[unit]);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, unit === 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smooth ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (smooth) gl.generateMipmap(gl.TEXTURE_2D);
  };
  return {
    picture: (source: TexImageSource, smooth = false) => load(0, source, smooth),
    words: (source: TexImageSource) => load(1, source, false),
    paint(picture: Size, frame: Size, crop: Crop, look: Look) {
      const { width, height, scale, angle } = place(picture, frame, crop);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(at.frame, frame.width, frame.height);
      gl.uniform2f(at.size, width, height);
      gl.uniform2f(at.move, crop.x, crop.y);
      gl.uniform1f(at.scale, scale);
      gl.uniform1f(at.angle, angle);
      gl.uniform1i(at.turn, crop.turn);
      gl.uniform1i(at.flip, crop.flip ? 1 : 0);
      gl.uniform1f(at.light, look.light / 90);
      gl.uniform1f(at.contrast, look.contrast / 100);
      gl.uniform1f(at.tint, look.colour / 100);
      gl.uniform1f(at.warm, look.warm / 100);
      gl.uniform1f(at.fade, look.fade / 100);
      gl.uniform1f(at.edge, look.edge / 100);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    end: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}

export type WordStyle = 'plain' | 'dark' | 'green';
export interface Words { text: string; x: number; y: number; size: number; style: WordStyle }
export const NO_WORDS: Words = { text: '', x: 0.5, y: 0.8, size: 50, style: 'plain' };

/** Writes the words on a see-through sheet as big as the frame. */
export function writeWords(sheet: HTMLCanvasElement, frame: Size, words: Words) {
  sheet.width = frame.width;
  sheet.height = frame.height;
  const pen = sheet.getContext('2d')!;
  const text = words.text.trim();
  if (!text) return;
  const size = Math.min(frame.width, frame.height * 0.8) * (0.035 + (words.size / 100) * 0.09);
  const font = getComputedStyle(document.body).fontFamily;
  pen.font = `700 ${size}px ${font}`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  const most = frame.width * 0.86;
  const lines: string[] = [];
  for (const part of text.split('\n')) {
    let line = '';
    for (const word of part.split(/\s+/)) {
      const longer = line ? `${line} ${word}` : word;
      if (line && pen.measureText(longer).width > most) { lines.push(line); line = word; } else line = longer;
    }
    lines.push(line);
  }
  const step = size * 1.3, widest = Math.min(most, Math.max(...lines.map((line) => pen.measureText(line).width)));
  const half = { x: widest / 2 + size * 0.5, y: (lines.length * step) / 2 + size * 0.24 };
  const x = Math.max(half.x, Math.min(frame.width - half.x, words.x * frame.width)) || frame.width / 2;
  const y = Math.max(half.y, Math.min(frame.height - half.y, words.y * frame.height));
  if (words.style === 'plain') {
    pen.shadowColor = 'rgba(3,26,26,.75)';
    pen.shadowBlur = size * 0.32;
    pen.shadowOffsetY = size * 0.05;
  } else {
    pen.fillStyle = words.style === 'dark' ? 'rgba(4,31,30,.86)' : '#0B7268';
    pen.beginPath();
    pen.roundRect(x - half.x, y - half.y, half.x * 2, half.y * 2, size * 0.34);
    pen.fill();
  }
  pen.fillStyle = '#fff';
  lines.forEach((line, index) => pen.fillText(line, x, y + (index - (lines.length - 1) / 2) * step, most));
}
