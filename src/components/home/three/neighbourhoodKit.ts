/**
 * The Needora neighbourhood: one small building per category, all made from the
 * same parts. The hero scene places them on a hillside; the category artwork in
 * /public/images/categories is rendered from the same builders.
 *
 * Every building is baked into at most two meshes (lit surfaces and glowing
 * windows) with vertex colours, so the whole hillside stays under ~40 draw calls.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type BuildingKind =
  | 'food' | 'electronics' | 'realestate' | 'health' | 'education' | 'auto' | 'home'
  | 'beauty' | 'shopping' | 'professional' | 'construction' | 'travel' | 'local';

const C = {
  ivory: '#f3e6cf', sand: '#e2c79c', terracotta: '#c9603d', brick: '#a8452f', coral: '#ee7a63',
  marigold: '#ffb627', peacock: '#0e7a70', deep: '#0b4f4d', night: '#0c3436', mint: '#9fd9c8',
  sky: '#7cc6d6', white: '#fff8ea', wood: '#8a5a35', steel: '#8fa7a8', stone: '#b9b59c',
  leaf: '#3d8f55', leafDark: '#2a7048', plum: '#7d3f63', glow: '#ffd98a', glowCool: '#bdf3ea',
  red: '#d8402f', tyre: '#182a2b',
} as const;

type V3 = [number, number, number];

class Kit {
  private matte: THREE.BufferGeometry[] = [];
  private glow: THREE.BufferGeometry[] = [];

  add(source: THREE.BufferGeometry, color: string, at: V3, rot: V3 = [0, 0, 0], lit = false) {
    const g = source.index ? source.toNonIndexed() : source;
    g.deleteAttribute('uv');
    g.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(...at),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
        new THREE.Vector3(1, 1, 1)
      )
    );
    const c = new THREE.Color(color);
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) colors.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    (lit ? this.glow : this.matte).push(g);
    return this;
  }

  /** Box sitting on `y`, softened so edges catch the light. */
  box(w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0, rot?: V3) {
    const r = Math.min(0.035, w / 3, h / 3, d / 3);
    return this.add(new RoundedBoxGeometry(w, h, d, 2, r), color, [x, y + h / 2, z], rot);
  }

  cyl(rt: number, rb: number, h: number, color: string, x = 0, y = 0, z = 0, rot?: V3, seg = 20) {
    return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), color, [x, y + h / 2, z], rot);
  }

  ball(r: number, color: string, x: number, y: number, z: number) {
    return this.add(new THREE.SphereGeometry(r, 18, 14), color, [x, y, z]);
  }

  /** A lit pane, with a dark frame behind it. */
  pane(w: number, h: number, x: number, y: number, z: number, color: string = C.glow, frame: string = C.night) {
    this.box(w + 0.07, h + 0.07, 0.05, frame, x, y - 0.035, z);
    return this.add(new THREE.BoxGeometry(w, h, 0.02), color, [x, y + h / 2, z + 0.03], [0, 0, 0], true);
  }

  light(w: number, h: number, d: number, color: string, x: number, y: number, z: number, rot?: V3) {
    return this.add(new THREE.BoxGeometry(w, h, d), color, [x, y + h / 2, z], rot, true);
  }

  /** Striped shop awning sloping towards the street. */
  awning(w: number, x: number, y: number, z: number, a: string, b: string = C.white, depth = 0.46) {
    const n = Math.max(4, Math.round(w / 0.2));
    const s = w / n;
    for (let i = 0; i < n; i++) {
      const px = x - w / 2 + s * (i + 0.5);
      const color = i % 2 ? b : a;
      this.add(new THREE.BoxGeometry(s, 0.035, depth), color, [px, y, z + depth / 2 - 0.02], [0.5, 0, 0]);
      this.add(
        new THREE.CylinderGeometry(s / 2, s / 2, 0.03, 12, 1, false, -Math.PI / 2, Math.PI),
        color,
        [px, y - depth * 0.24, z + depth * 0.92],
        [Math.PI / 2, 0, 0]
      );
    }
    return this;
  }

  door(x: number, z: number, color: string = C.peacock, h = 0.72, y = 0.1) {
    this.box(0.4, h + 0.06, 0.05, C.night, x, y, z);
    this.box(0.33, h, 0.06, color, x, y, z + 0.015);
    this.light(0.21, h * 0.42, 0.02, C.glow, x, y + h * 0.48, z + 0.05);
    return this;
  }

  plant(x: number, z: number, y = 0.1, s = 1) {
    this.cyl(0.08 * s, 0.06 * s, 0.13 * s, C.terracotta, x, y, z);
    this.ball(0.12 * s, C.leaf, x, y + 0.22 * s, z);
    return this.ball(0.08 * s, C.leafDark, x + 0.07 * s, y + 0.3 * s, z);
  }

  wheel(x: number, y: number, z: number, r = 0.13) {
    this.add(new THREE.CylinderGeometry(r, r, 0.08, 18), C.tyre, [x, y, z], [Math.PI / 2, 0, 0]);
    return this.add(new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.09, 12), C.steel, [x, y, z], [Math.PI / 2, 0, 0]);
  }

  build(name: string): THREE.Group {
    const group = new THREE.Group();
    group.name = name;
    const bake = (parts: THREE.BufferGeometry[], material: THREE.Material, shadow: boolean) => {
      if (!parts.length) return;
      const merged = mergeGeometries(parts, false);
      parts.forEach((p) => p.dispose());
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = shadow;
      mesh.receiveShadow = shadow;
      group.add(mesh);
    };
    bake(this.matte, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.02 }), true);
    // Each building keeps its own window material so its lights can switch on separately.
    bake(this.glow, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), false);
    return group;
  }
}

/* ------------------------------------------------------------ buildings */

const plinth = (k: Kit, w = 1.9, d = 1.7) => k.box(w, 0.1, d, C.stone);

const parapet = (k: Kit, w: number, d: number, y: number, color: string, x = 0, z = 0) =>
  k
    .box(w + 0.1, 0.12, 0.09, color, x, y, z + d / 2)
    .box(w + 0.1, 0.12, 0.09, color, x, y, z - d / 2)
    .box(0.09, 0.12, d, color, x - w / 2, y, z)
    .box(0.09, 0.12, d, color, x + w / 2, y, z);

const builders: Record<BuildingKind, (k: Kit) => void> = {
  food(k) {
    plinth(k);
    k.box(1.6, 1.5, 1.05, C.terracotta, 0, 0.1, -0.2);
    parapet(k, 1.6, 1.05, 1.6, C.ivory, 0, -0.2);
    k.pane(0.82, 0.5, -0.28, 0.28, 0.33).door(0.5, 0.33, C.deep);
    k.pane(0.34, 0.3, -0.48, 1.14, 0.33).pane(0.34, 0.3, 0, 1.14, 0.33).pane(0.34, 0.3, 0.48, 1.14, 0.33);
    k.awning(1.6, 0, 1.0, 0.34, C.marigold);
    // Biryani handi on the roof, its lid tipped open.
    k.cyl(0.13, 0.17, 0.08, C.night, 0, 1.66, -0.15);
    k.add(new THREE.SphereGeometry(0.36, 24, 14, 0, Math.PI * 2, 1.15, Math.PI), C.sand, [0, 2.02, -0.15]);
    k.add(new THREE.TorusGeometry(0.33, 0.045, 10, 28), C.wood, [0, 2.17, -0.15], [Math.PI / 2, 0, 0]);
    k.add(new THREE.SphereGeometry(0.3, 20, 10, 0, Math.PI * 2, 0, 1.2), C.marigold, [0, 2.09, -0.15]);
    k.add(new THREE.CylinderGeometry(0.31, 0.33, 0.05, 24), C.sand, [0.3, 2.42, -0.15], [0, 0, -0.75]).ball(0.06, C.wood, 0.34, 2.48, -0.15);
    for (const x of [-0.52, 0.06]) k.cyl(0.15, 0.15, 0.035, C.white, x, 0.37, 0.66).cyl(0.02, 0.05, 0.27, C.night, x, 0.1, 0.66);
    k.plant(0.84, 0.6);
  },

  electronics(k) {
    plinth(k);
    k.box(1.65, 1.65, 1.1, C.deep, 0, 0.1, -0.18);
    k.pane(1.05, 0.62, -0.2, 0.22, 0.38, C.glowCool).door(0.6, 0.38, C.night, 0.72);
    // Televisions in the window.
    k.box(0.42, 0.27, 0.04, C.night, -0.45, 0.36, 0.45).light(0.36, 0.21, 0.01, C.coral, -0.45, 0.39, 0.475);
    k.box(0.36, 0.23, 0.04, C.night, 0.05, 0.36, 0.45).light(0.3, 0.17, 0.01, C.marigold, 0.05, 0.39, 0.475);
    // Facade screen.
    k.box(1.3, 0.56, 0.08, C.night, 0, 1.06, 0.4).light(1.2, 0.46, 0.02, C.sky, 0, 1.11, 0.445);
    k.light(0.36, 0.3, 0.015, C.white, -0.34, 1.19, 0.462).light(0.32, 0.07, 0.015, C.white, 0.24, 1.35, 0.462).light(0.46, 0.07, 0.015, C.white, 0.31, 1.22, 0.462);
    parapet(k, 1.65, 1.1, 1.75, C.marigold, 0, -0.18);
    // Split-AC outdoor units.
    for (const x of [-0.42, 0.34]) {
      k.box(0.56, 0.4, 0.3, C.white, x, 1.78, -0.2);
      k.add(new THREE.TorusGeometry(0.13, 0.022, 8, 24), C.steel, [x - 0.07, 1.98, -0.04]);
      k.add(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 20), C.night, [x - 0.07, 1.98, -0.05], [Math.PI / 2, 0, 0]);
    }
  },

  realestate(k) {
    plinth(k);
    k.box(1.35, 3.05, 1.05, C.ivory, 0, 0.1, -0.2).box(0.36, 3.3, 1.12, C.coral, -0.5, 0.1, -0.2);
    for (let f = 0; f < 4; f++) {
      const y = 0.28 + f * 0.74;
      if (f) {
        k.pane(0.34, 0.4, 0.02, y, 0.33, f === 2 ? C.glowCool : C.glow).pane(0.34, 0.4, 0.46, y, 0.33);
        k.box(0.94, 0.05, 0.3, C.white, 0.22, y - 0.12, 0.44).box(0.94, 0.2, 0.03, C.mint, 0.22, y - 0.08, 0.58);
      }
      k.pane(0.16, 0.36, -0.5, y + 0.04, 0.365);
    }
    k.door(0.24, 0.33, C.peacock, 0.62);
    k.cyl(0.2, 0.2, 0.32, C.night, 0.28, 3.15, -0.3).box(0.5, 0.05, 0.5, C.white, 0.28, 3.12, -0.3);
    // Sale board with a house on it.
    k.box(0.04, 0.62, 0.04, C.wood, 0.78, 0.1, 0.62).box(0.42, 0.34, 0.05, C.marigold, 0.78, 0.6, 0.64);
    k.box(0.15, 0.1, 0.02, C.white, 0.78, 0.65, 0.675).add(new THREE.CylinderGeometry(0.001, 0.13, 0.1, 3), C.white, [0.78, 0.8, 0.675], [0, 0, 0]);
    k.plant(-0.75, 0.55);
  },

  health(k) {
    plinth(k);
    k.box(1.7, 1.15, 1.1, C.white, 0, 0.1, -0.18).box(0.72, 1.85, 1.14, C.mint, 0.3, 0.1, -0.17);
    k.box(1.78, 0.09, 1.18, C.peacock, 0, 1.22, -0.18);
    k.pane(0.42, 0.42, -0.52, 0.5, 0.38, C.glowCool);
    k.box(0.62, 0.78, 0.05, C.night, 0.3, 0.1, 0.4).light(0.25, 0.66, 0.02, C.glow, 0.165, 0.14, 0.43).light(0.25, 0.66, 0.02, C.glow, 0.435, 0.14, 0.43);
    k.box(0.86, 0.06, 0.4, C.peacock, 0.3, 0.98, 0.56).cyl(0.025, 0.025, 0.88, C.white, -0.08, 0.1, 0.7).cyl(0.025, 0.025, 0.88, C.white, 0.68, 0.1, 0.7);
    // Green pharmacy cross.
    k.add(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 28), C.white, [0.3, 1.52, 0.42], [Math.PI / 2, 0, 0]);
    k.light(0.12, 0.36, 0.03, '#29b57c', 0.3, 1.34, 0.46).light(0.36, 0.12, 0.03, '#29b57c', 0.3, 1.46, 0.46);
    k.plant(-0.72, 0.6).plant(-0.42, 0.62, 0.1, 0.8);
  },

  education(k) {
    plinth(k, 2.3);
    k.box(2.05, 1.15, 0.95, C.sand, 0, 0.1, -0.25).box(0.72, 1.55, 1.1, C.ivory, 0, 0.1, -0.2);
    k.add(new THREE.CylinderGeometry(0.001, 0.62, 0.4, 4), C.terracotta, [0, 1.85, -0.2], [0, Math.PI / 4, 0]);
    k.box(2.13, 0.08, 1.03, C.terracotta, 0, 1.24, -0.25);
    for (const x of [-0.82, -0.52, 0.52, 0.82]) k.pane(0.2, 0.3, x, 0.28, 0.24).pane(0.2, 0.26, x, 0.8, 0.24);
    k.door(0, 0.36, C.peacock, 0.66);
    k.add(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 28), C.night, [0, 1.3, 0.37], [Math.PI / 2, 0, 0]);
    k.add(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 28), C.glow, [0, 1.3, 0.4], [Math.PI / 2, 0, 0], true);
    k.box(0.02, 0.1, 0.02, C.night, 0, 1.3, 0.415).box(0.08, 0.02, 0.02, C.night, 0.035, 1.29, 0.415);
    k.cyl(0.015, 0.02, 1.5, C.white, 0.98, 0.1, 0.62).box(0.32, 0.2, 0.015, C.marigold, 0.82, 1.38, 0.62);
    // A stack of books by the steps.
    k.box(0.32, 0.07, 0.24, C.coral, -0.72, 0.1, 0.55).box(0.3, 0.07, 0.22, C.peacock, -0.7, 0.17, 0.55, [0, 0.2, 0]).box(0.26, 0.07, 0.2, C.marigold, -0.72, 0.24, 0.55, [0, -0.15, 0]);
  },

  auto(k) {
    plinth(k, 2.2);
    k.box(1.95, 1.2, 1, C.steel, 0, 0.1, -0.3).box(2.05, 0.3, 1.08, C.red, 0, 1.2, -0.3);
    k.light(0.9, 0.09, 0.02, C.white, 0, 1.31, 0.25);
    k.box(1.08, 0.92, 0.05, C.night, -0.32, 0.1, 0.2).light(0.98, 0.78, 0.02, C.glow, -0.32, 0.12, 0.225);
    for (let i = 0; i < 3; i++) k.box(1.06, 0.07, 0.06, C.white, -0.32, 0.92 - i * 0.075, 0.23);
    k.pane(0.38, 0.38, 0.62, 0.5, 0.2, C.glowCool);
    // The car rolling out of the bay.
    k.box(0.58, 0.2, 0.98, C.marigold, -0.32, 0.2, 0.55).box(0.5, 0.2, 0.52, C.marigold, -0.32, 0.38, 0.44).box(0.43, 0.14, 0.53, C.night, -0.32, 0.4, 0.45);
    for (const [x, z] of [[-0.6, 0.82], [-0.04, 0.82], [-0.6, 0.28], [-0.04, 0.28]]) k.add(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 18), C.tyre, [x, 0.21, z], [0, 0, Math.PI / 2]);
    k.light(0.1, 0.06, 0.02, C.white, -0.52, 0.27, 1.045).light(0.1, 0.06, 0.02, C.white, -0.12, 0.27, 1.045);
    for (let i = 0; i < 3; i++) k.add(new THREE.TorusGeometry(0.13, 0.05, 10, 22), C.tyre, [0.78, 0.17 + i * 0.1, 0.5], [Math.PI / 2, 0, 0]);
  },

  home(k) {
    plinth(k, 2);
    k.box(1.4, 0.95, 1.05, C.ivory, -0.14, 0.1, -0.2);
    // Pitched tiled roof.
    k.box(0.98, 0.09, 1.3, C.brick, -0.54, 1.22, -0.2, [0, 0, 0.55]).box(0.98, 0.09, 1.3, C.terracotta, 0.26, 1.22, -0.2, [0, 0, -0.55]);
    const gable = new THREE.Shape([new THREE.Vector2(-0.7, 0), new THREE.Vector2(0.7, 0), new THREE.Vector2(0, 0.44)]);
    k.add(new THREE.ExtrudeGeometry(gable, { depth: 1.05, bevelEnabled: false }), C.ivory, [-0.14, 1.04, -0.725]);
    k.door(-0.14, 0.33, C.peacock, 0.62).pane(0.28, 0.3, -0.58, 0.4, 0.33).pane(0.28, 0.3, 0.3, 0.4, 0.33);
    // Ladder and toolbox: someone is already at work.
    for (const x of [0.68, 0.88]) k.box(0.035, 1.35, 0.035, C.wood, x, 0.12, 0.2, [-0.22, 0, 0]);
    for (let i = 0; i < 5; i++) k.box(0.2, 0.03, 0.03, C.wood, 0.78, 0.3 + i * 0.22, 0.31 - i * 0.05);
    k.box(0.42, 0.2, 0.22, C.red, 0.42, 0.1, 0.62).box(0.42, 0.05, 0.22, C.marigold, 0.42, 0.3, 0.62);
    k.add(new THREE.TorusGeometry(0.1, 0.018, 8, 18, Math.PI), C.night, [0.42, 0.35, 0.62]);
    k.plant(-0.88, 0.5).box(0.18, 0.4, 0.18, C.brick, -0.62, 1.32, -0.45);
  },

  beauty(k) {
    plinth(k);
    k.box(1.6, 1.4, 1.05, C.coral, 0, 0.1, -0.2);
    k.box(1.7, 0.1, 1.15, C.white, 0, 1.5, -0.2);
    // Arched salon window and vanity mirror with bulbs.
    k.box(0.7, 0.62, 0.05, C.white, -0.33, 0.2, 0.33).add(new THREE.CylinderGeometry(0.35, 0.35, 0.05, 28), C.white, [-0.33, 0.82, 0.33], [Math.PI / 2, 0, 0]);
    k.light(0.58, 0.6, 0.02, C.glow, -0.33, 0.24, 0.365).add(new THREE.CylinderGeometry(0.29, 0.29, 0.02, 28), C.glow, [-0.33, 0.83, 0.365], [Math.PI / 2, 0, 0], true);
    k.door(0.45, 0.33, C.plum);
    k.awning(0.62, 0.45, 1.02, 0.34, C.plum, C.white, 0.34);
    k.add(new THREE.TorusGeometry(0.36, 0.05, 12, 36), C.marigold, [0, 2.02, -0.1]);
    k.add(new THREE.CylinderGeometry(0.34, 0.34, 0.03, 32), C.glowCool, [0, 2.02, -0.1], [Math.PI / 2, 0, 0], true);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      k.add(new THREE.SphereGeometry(0.045, 10, 8), C.white, [Math.cos(a) * 0.36, 2.02 + Math.sin(a) * 0.36, -0.03], [0, 0, 0], true);
    }
    k.cyl(0.04, 0.12, 0.1, C.marigold, 0, 1.58, -0.1).plant(0.82, 0.55).plant(-0.82, 0.55);
  },

  shopping(k) {
    plinth(k);
    k.box(1.65, 1.85, 1.05, C.plum, 0, 0.1, -0.2);
    parapet(k, 1.65, 1.05, 1.95, C.marigold, 0, -0.2);
    k.pane(0.5, 0.66, -0.52, 0.2, 0.33).pane(0.5, 0.66, 0.52, 0.2, 0.33).door(0, 0.33, C.night, 0.74);
    // Mannequins in the lit windows.
    for (const [x, c] of [[-0.52, C.coral], [0.52, C.peacock]] as const) k.cyl(0.06, 0.14, 0.34, c, x, 0.22, 0.4).cyl(0.075, 0.05, 0.16, c, x, 0.54, 0.4).ball(0.05, C.sand, x, 0.77, 0.4);
    k.pane(1.25, 0.42, 0, 1.28, 0.33);
    k.awning(1.65, 0, 1.12, 0.34, C.marigold, C.coral, 0.36);
    // Shopping bags.
    for (const [x, c, s] of [[0.78, C.marigold, 1], [0.58, C.mint, 0.75]] as const) {
      k.box(0.24 * s, 0.32 * s, 0.13 * s, c, x, 0.1, 0.66);
      k.add(new THREE.TorusGeometry(0.06 * s, 0.012, 8, 16, Math.PI), C.night, [x, 0.1 + 0.32 * s, 0.66]);
    }
    k.plant(-0.84, 0.58);
  },

  professional(k) {
    plinth(k);
    k.box(1.3, 2.55, 1.05, C.night, 0.1, 0.1, -0.2).box(0.5, 1.7, 1.1, C.peacock, -0.62, 0.1, -0.18);
    for (let f = 0; f < 5; f++)
      for (let i = 0; i < 4; i++) {
        if (f === 0 && (i === 1 || i === 2)) continue;
        k.light(0.23, 0.32, 0.02, (f * 3 + i * 5) % 7 < 2 ? C.sky : (f + i) % 5 === 0 ? C.deep : C.glow, -0.34 + i * 0.29, 0.24 + f * 0.48, 0.335);
      }
    for (let f = 0; f < 3; f++) k.light(0.3, 0.1, 0.02, C.glowCool, -0.66, 0.5 + f * 0.42, 0.38);
    k.door(0.1, 0.33, C.marigold, 0.62);
    k.box(1.4, 0.08, 1.15, C.steel, 0.1, 2.65, -0.2).cyl(0.015, 0.02, 0.5, C.white, 0.5, 2.7, -0.4).ball(0.035, C.red, 0.5, 3.22, -0.4);
    // Briefcase on the forecourt.
    k.box(0.4, 0.28, 0.13, C.wood, 0.72, 0.1, 0.62).box(0.4, 0.03, 0.14, C.marigold, 0.72, 0.24, 0.62);
    k.add(new THREE.TorusGeometry(0.07, 0.015, 8, 16, Math.PI), C.night, [0.72, 0.38, 0.62]);
    k.plant(-0.72, 0.6);
  },

  construction(k) {
    plinth(k, 2.1);
    // Concrete frame with one floor finished.
    for (let f = 0; f < 3; f++) {
      k.box(1.3, 0.08, 1, C.stone, -0.25, 0.78 + f * 0.72, -0.25);
      for (const x of [-0.82, -0.25, 0.32]) for (const z of [-0.68, 0.18]) k.box(0.09, 0.66, 0.09, C.steel, x, 0.12 + f * 0.72, z);
    }
    k.box(0.52, 0.62, 0.06, C.brick, -0.54, 0.13, 0.16).box(0.5, 0.36, 0.06, C.brick, 0.03, 0.86, 0.16);
    for (const x of [-0.82, -0.25, 0.32]) k.box(0.03, 0.3, 0.03, C.terracotta, x, 2.28, 0.18);
    k.light(0.08, 0.08, 0.08, C.glow, -0.25, 1.38, 0).light(0.08, 0.08, 0.08, C.glow, -0.25, 0.66, 0);
    // Tower crane.
    k.box(0.14, 3.2, 0.14, C.marigold, 0.78, 0.1, -0.35).box(1.9, 0.09, 0.1, C.marigold, 0.2, 3.16, -0.35).box(0.3, 0.24, 0.24, C.night, 1.08, 2.98, -0.35);
    k.box(0.22, 0.24, 0.22, C.white, 0.78, 2.9, -0.35).box(0.09, 0.42, 0.09, C.marigold, 0.78, 3.24, -0.35);
    k.box(0.015, 0.5, 0.015, C.night, -0.45, 2.68, -0.35).box(0.34, 0.12, 0.2, C.coral, -0.45, 2.56, -0.35);
    // Barrier and sand.
    k.add(new THREE.ConeGeometry(0.26, 0.26, 20), C.sand, [0.6, 0.23, 0.5]);
    k.add(new THREE.ConeGeometry(0.08, 0.22, 16), C.red, [0.12, 0.21, 0.62]).add(new THREE.ConeGeometry(0.08, 0.22, 16), C.red, [-0.3, 0.21, 0.62]);
  },

  travel(k) {
    plinth(k, 2.4);
    // Bus stand.
    k.box(1.9, 1.0, 0.5, C.ivory, 0, 0.1, -0.5).box(2.1, 0.09, 0.95, C.peacock, 0, 1.1, -0.3);
    k.pane(0.5, 0.38, -0.55, 0.4, -0.24).pane(0.5, 0.38, 0.55, 0.4, -0.24).door(0, -0.24, C.night, 0.66);
    k.box(0.9, 0.34, 0.08, C.night, 0, 1.24, 0.06).light(0.8, 0.24, 0.02, C.marigold, 0, 1.29, 0.105);
    // The long-distance bus with luggage on the roof.
    k.box(1.5, 0.62, 0.5, C.red, 0.02, 0.22, 0.42).box(1.51, 0.1, 0.51, C.marigold, 0.02, 0.3, 0.42).box(1.42, 0.06, 0.46, C.white, 0.02, 0.84, 0.42);
    for (let i = 0; i < 5; i++) k.light(0.2, 0.2, 0.02, C.glow, -0.55 + i * 0.26, 0.54, 0.675);
    k.wheel(-0.45, 0.22, 0.66).wheel(0.48, 0.22, 0.66).light(0.02, 0.3, 0.38, C.glowCool, 0.775, 0.46, 0.42);
    k.box(0.32, 0.16, 0.24, C.wood, -0.35, 0.9, 0.42).box(0.26, 0.2, 0.22, C.peacock, 0, 0.9, 0.42).box(0.3, 0.12, 0.26, C.coral, 0.34, 0.9, 0.42);
  },

  local(k) {
    plinth(k);
    k.box(1.55, 1.1, 0.95, C.peacock, 0, 0.1, -0.25);
    k.box(1.25, 0.7, 0.05, C.night, 0, 0.36, 0.23).light(1.17, 0.62, 0.02, C.glow, 0, 0.4, 0.25);
    // Shelves of jars and packets.
    const goods = [C.coral, C.marigold, C.mint, C.red, C.white, C.leaf, C.terracotta];
    for (let r = 0; r < 2; r++) {
      k.box(1.15, 0.025, 0.1, C.wood, 0, 0.52 + r * 0.24, 0.3);
      for (let i = 0; i < 8; i++) k.box(0.085, 0.13, 0.07, goods[(i + r * 3) % 7], -0.49 + i * 0.14, 0.545 + r * 0.24, 0.3);
    }
    k.box(1.4, 0.36, 0.22, C.wood, 0, 0.1, 0.36);
    k.awning(1.6, 0, 1.12, 0.24, C.coral);
    k.box(1.4, 0.34, 0.08, C.marigold, 0, 1.26, 0.18).box(0.9, 0.08, 0.02, C.night, 0, 1.41, 0.23);
    // Crates of produce.
    for (const [x, c] of [[-0.55, C.red], [-0.12, C.leaf], [0.31, C.marigold]] as const) {
      k.box(0.36, 0.17, 0.27, C.sand, x, 0.1, 0.66, [0.16, 0, 0]);
      for (let i = 0; i < 6; i++) k.ball(0.062, c, x - 0.11 + (i % 3) * 0.11, 0.3, 0.6 + Math.floor(i / 3) * 0.12);
    }
    k.cyl(0.11, 0.11, 0.3, C.sand, 0.74, 0.1, 0.62);
  },
};

/** Roof height of each building: where the discovery pin comes to rest. */
export const BUILDING_HEIGHT: Record<BuildingKind, number> = {
  food: 2.6, electronics: 2.25, realestate: 3.5, health: 2.0, education: 2.1, auto: 1.55, home: 1.8,
  beauty: 2.45, shopping: 2.1, professional: 2.75, construction: 3.7, travel: 1.65, local: 1.65,
};

export function createBuilding(kind: BuildingKind) {
  const kit = new Kit();
  builders[kind](kit);
  return kit.build(kind);
}

/* ------------------------------------------------------------ surroundings */

export function createTree(scale = 1, palm = false) {
  const k = new Kit();
  if (palm) {
    k.cyl(0.045, 0.075, 1.5, C.wood, 0, 0, 0, [0, 0, 0.06]);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      k.add(new THREE.SphereGeometry(0.34, 10, 6).scale(1, 0.12, 0.3).translate(0.3, 0, 0).rotateZ(-0.42), i % 2 ? C.leaf : C.leafDark, [-0.045, 1.52, 0], [0, a, 0]);
    }
  } else {
    k.cyl(0.05, 0.08, 0.5, C.wood).ball(0.36, C.leafDark, 0, 0.78, 0).ball(0.28, C.leaf, 0.2, 0.95, 0.08).ball(0.25, C.leaf, -0.2, 0.92, 0.1);
  }
  const g = k.build('tree');
  g.scale.setScalar(scale);
  return g;
}

export function createLamp() {
  return new Kit()
    .cyl(0.02, 0.035, 0.95, C.night)
    .box(0.24, 0.03, 0.03, C.night, 0.1, 0.93, 0)
    .add(new THREE.SphereGeometry(0.065, 12, 10), C.glow, [0.2, 0.89, 0], [0, 0, 0], true)
    .build('lamp');
}

export function createAuto() {
  const k = new Kit();
  // Auto-rickshaw: the vehicle that actually connects this neighbourhood.
  k.box(0.62, 0.2, 0.36, C.marigold, 0, 0.12, 0).box(0.5, 0.06, 0.38, C.night, -0.04, 0.6, 0);
  k.box(0.03, 0.32, 0.03, C.night, 0.2, 0.3, 0.16).box(0.03, 0.32, 0.03, C.night, 0.2, 0.3, -0.16).box(0.05, 0.34, 0.35, C.leafDark, -0.27, 0.28, 0);
  k.wheel(-0.18, 0.1, 0.18, 0.09).wheel(-0.18, 0.1, -0.18, 0.09).wheel(0.26, 0.1, 0, 0.09);
  k.light(0.03, 0.07, 0.07, C.white, 0.325, 0.22, 0);
  return k.build('auto-rickshaw');
}

function pinShape(R = 0.42) {
  const profile: THREE.Vector2[] = [];
  for (let i = 0; i <= 26; i++) {
    const a = (i / 26) * 1.02;
    profile.push(new THREE.Vector2(Math.pow(Math.sin(a), 0.92) * R * 0.98, a * 1.29 * R));
  }
  const top = profile[profile.length - 1];
  const cy = top.y + 0.31 * R;
  const r = Math.hypot(top.x, top.y - cy);
  const start = Math.atan2(top.y - cy, top.x);
  for (let i = 1; i <= 26; i++) {
    const a = start + (i / 26) * (Math.PI / 2 - start);
    profile.push(new THREE.Vector2(Math.max(0, Math.cos(a) * r), cy + Math.sin(a) * r));
  }
  const body = new THREE.Mesh(
    new THREE.LatheGeometry(profile, 56),
    new THREE.MeshPhysicalMaterial({ color: C.marigold, roughness: 0.26, clearcoat: 0.8, clearcoatRoughness: 0.2, emissive: '#c26a00', emissiveIntensity: 0.3 })
  );
  body.castShadow = true;
  return { body, cy, r };
}

/** The Needora mark in three dimensions. */
export function createPin() {
  const pin = new THREE.Group();
  pin.name = 'pin';
  const { body, cy, r } = pinShape();
  const eye = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.19, r * 2 + 0.02, 36),
    new THREE.MeshStandardMaterial({ color: C.white, roughness: 0.4, emissive: C.white, emissiveIntensity: 0.25 })
  );
  eye.rotation.x = Math.PI / 2;
  eye.position.y = cy;
  pin.add(body, eye);
  return pin;
}

/** Dora is the pin come to life: same mark, with a face and a magnifying glass. */
export function createDora() {
  const dora = new THREE.Group();
  dora.name = 'dora';
  const { body, cy, r } = pinShape(1);
  const matte = (color: string, roughness = 0.5) => new THREE.MeshStandardMaterial({ color, roughness });
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = true;
    return o;
  };
  const head = new THREE.Group();
  head.position.y = cy;
  const faceR = 0.66;
  const sink = Math.sqrt(r * r - faceR * faceR);
  const rim = mesh(new THREE.TorusGeometry(faceR, 0.07, 16, 56), matte(C.white), 0, 0, sink);
  const face = mesh(new THREE.SphereGeometry(faceR, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.52, 1), matte(C.night, 0.3), 0, 0, sink - 0.02);
  face.rotation.x = Math.PI / 2;
  const eyes = new THREE.Group();
  eyes.name = 'eyes';
  const glow = new THREE.MeshBasicMaterial({ color: '#bdf3ea', toneMapped: false });
  for (const x of [-0.22, 0.22]) {
    const e = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.1, 6, 16), glow);
    e.position.set(x, 0.07, sink + 0.31);
    eyes.add(e);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.026, 8, 24, Math.PI * 0.8), glow);
  smile.position.set(0, -0.1, sink + 0.31);
  smile.rotation.z = Math.PI * 1.1;
  head.add(rim, face, eyes, smile);
  // Headset: she listens as well as reads.
  const band = mesh(new THREE.TorusGeometry(r + 0.05, 0.06, 12, 48, Math.PI), matte(C.peacock));
  head.add(band);
  for (const s of [-1, 1]) {
    const cup = mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.17, 28), matte(C.peacock), s * (r + 0.05), 0, 0);
    cup.rotation.z = Math.PI / 2;
    head.add(cup);
  }
  const hand = mesh(new THREE.SphereGeometry(0.16, 20, 16), matte(C.marigold), -0.95, 0.72, 0.5);
  const arm = new THREE.Group();
  arm.name = 'arm';
  arm.position.set(0.98, 0.72, 0.5);
  arm.add(
    mesh(new THREE.SphereGeometry(0.16, 20, 16), matte(C.marigold)),
    mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.5, 14), matte(C.wood), 0, 0.28, 0),
    mesh(new THREE.TorusGeometry(0.27, 0.05, 14, 36), matte(C.night, 0.35), 0, 0.78, 0),
    new THREE.Mesh(new THREE.CircleGeometry(0.25, 32), new THREE.MeshPhysicalMaterial({ color: '#d5f5ef', roughness: 0.05, transparent: true, opacity: 0.42, side: THREE.DoubleSide })).translateY(0.78)
  );
  arm.rotation.z = -0.3;
  dora.add(body, head, hand, arm);
  return dora;
}

export function disposeObject(root: THREE.Object3D) {
  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => m.dispose());
  });
}
