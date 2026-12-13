import * as THREE from "three";
import type { GamePhase, Question } from "./content";

interface Portal {
  group: THREE.Group;
  ring: THREE.Mesh<THREE.TorusGeometry, THREE.MeshStandardMaterial>;
  glow: THREE.Mesh<THREE.CircleGeometry, THREE.MeshBasicMaterial>;
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  baseColor: THREE.Color;
}

interface FoxRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  legLeft: THREE.Group;
  legRight: THREE.Group;
  armLeft: THREE.Group;
  armRight: THREE.Group;
  tail: THREE.Group;
  eyes: THREE.Mesh[];
}

const GATE_X = [-3, 0, 3] as const;
const PORTAL_COLORS = [0xff8a70, 0x8c74e8, 0x36c9b2] as const;

function material(color: number, roughness = 0.72): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02 });
}

function mesh(
  geometry: THREE.BufferGeometry,
  mat: THREE.Material,
  parent: THREE.Object3D,
  position: [number, number, number],
  scale?: [number, number, number],
): THREE.Mesh {
  const item = new THREE.Mesh(geometry, mat);
  item.position.set(...position);
  if (scale) item.scale.set(...scale);
  item.castShadow = true;
  item.receiveShadow = true;
  parent.add(item);
  return item;
}

function createFox(): FoxRig {
  const root = new THREE.Group();
  root.name = "Kata the fox";
  const body = new THREE.Group();
  root.add(body);

  const orange = material(0xf47b45, 0.58);
  const darkOrange = material(0xd95732, 0.64);
  const cream = material(0xfff2d8, 0.82);
  const dark = material(0x27324a, 0.35);
  const white = material(0xffffff, 0.25);
  const pink = material(0xf6a5a5, 0.75);
  const teal = material(0x2bbcaf, 0.48);

  mesh(new THREE.SphereGeometry(0.57, 28, 20), orange, body, [0, 1.02, 0], [0.88, 1.1, 0.8]);
  mesh(new THREE.SphereGeometry(0.4, 24, 18), cream, body, [0, 0.98, 0.39], [0.76, 1.02, 0.34]);

  const scarf = mesh(new THREE.TorusGeometry(0.42, 0.09, 10, 32), teal, body, [0, 1.39, 0]);
  scarf.rotation.x = Math.PI / 2;
  const scarfTail = mesh(new THREE.BoxGeometry(0.16, 0.48, 0.07), teal, body, [0.28, 1.16, -0.4]);
  scarfTail.rotation.z = -0.28;

  const head = new THREE.Group();
  head.position.set(0, 1.72, 0.03);
  body.add(head);
  mesh(new THREE.SphereGeometry(0.62, 32, 24), orange, head, [0, 0, 0], [1.02, 0.91, 0.9]);

  for (const side of [-1, 1]) {
    const ear = mesh(new THREE.ConeGeometry(0.28, 0.68, 4), darkOrange, head, [side * 0.38, 0.52, -0.02]);
    ear.rotation.z = side * -0.14;
    ear.rotation.y = Math.PI / 4;
    const inner = mesh(new THREE.ConeGeometry(0.15, 0.38, 4), pink, head, [side * 0.38, 0.52, 0.13]);
    inner.rotation.z = side * -0.14;
    inner.rotation.y = Math.PI / 4;
  }

  mesh(new THREE.SphereGeometry(0.37, 24, 18), cream, head, [0, -0.19, 0.47], [1.15, 0.68, 0.58]);
  mesh(new THREE.SphereGeometry(0.105, 18, 12), dark, head, [0, -0.12, 0.74], [1.12, 0.78, 0.85]);

  const eyes: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const eye = mesh(new THREE.SphereGeometry(0.078, 16, 12), dark, head, [side * 0.24, 0.1, 0.5], [0.9, 1.18, 0.62]);
    eyes.push(eye);
    mesh(new THREE.SphereGeometry(0.024, 10, 8), white, head, [side * 0.218, 0.135, 0.551]);
    const cheek = mesh(new THREE.SphereGeometry(0.085, 12, 8), pink, head, [side * 0.37, -0.12, 0.43], [1, 0.55, 0.4]);
    cheek.castShadow = false;
  }

  const makeLimb = (x: number, y: number, isArm: boolean) => {
    const limb = new THREE.Group();
    limb.position.set(x, y, 0);
    body.add(limb);
    const length = isArm ? 0.5 : 0.48;
    mesh(new THREE.CapsuleGeometry(isArm ? 0.105 : 0.13, length, 6, 12), orange, limb, [0, -length * 0.45, 0]);
    mesh(new THREE.SphereGeometry(isArm ? 0.13 : 0.17, 16, 12), isArm ? cream : darkOrange, limb, [0, -length, 0.08], [1, 0.72, 1.28]);
    return limb;
  };
  const legLeft = makeLimb(-0.28, 0.58, false);
  const legRight = makeLimb(0.28, 0.58, false);
  const armLeft = makeLimb(-0.49, 1.25, true);
  const armRight = makeLimb(0.49, 1.25, true);
  armLeft.rotation.z = -0.18;
  armRight.rotation.z = 0.18;

  const tail = new THREE.Group();
  tail.position.set(0.35, 0.9, -0.35);
  tail.rotation.set(0.1, 0, -0.72);
  body.add(tail);
  mesh(new THREE.CapsuleGeometry(0.24, 0.7, 8, 16), orange, tail, [0, -0.28, 0], [1, 1, 0.9]);
  mesh(new THREE.SphereGeometry(0.245, 20, 14), cream, tail, [0, -0.77, 0], [0.93, 1.35, 0.88]);

  root.position.set(0, 0.03, 3.1);
  root.scale.setScalar(0.86);
  return { root, body, head, legLeft, legRight, armLeft, armRight, tail, eyes };
}

export class NusaWorld {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(40, 1, 0.1, 160);
  readonly fox = createFox();

  private readonly portals: Portal[] = [];
  private readonly clouds: THREE.Group[] = [];
  private readonly water: THREE.ShaderMaterial;
  private readonly confetti: THREE.InstancedMesh;
  private readonly confettiLife = new Float32Array(72);
  private readonly confettiPosition = new Float32Array(72 * 3);
  private readonly confettiVelocity = new Float32Array(72 * 3);
  private readonly confettiSpin = new Float32Array(72);
  private readonly dummy = new THREE.Object3D();
  private readonly balloon = new THREE.Group();
  private readonly rainbow = new THREE.Group();
  private elapsed = 0;
  private randomSeed = 0x51f15e;
  private reaction: "idle" | "correct" | "wrong" = "idle";
  private reactionTime = 0;
  private selected = 1;
  private phase: GamePhase = "title";
  private readonly reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  private reducedMotion = false;

  constructor() {
    this.scene.background = new THREE.Color(0xa8e3f4);
    this.scene.fog = new THREE.Fog(0xa8e3f4, 24, 62);
    this.camera.position.set(0, 6.4, 12.5);
    this.camera.lookAt(0, 1, 0);

    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(75, 32, 18),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          topColor: { value: new THREE.Color(0x72c8ee) },
          bottomColor: { value: new THREE.Color(0xe9fbff) },
        },
        vertexShader: "varying float vY; void main(){ vY = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader: "varying float vY; uniform vec3 topColor; uniform vec3 bottomColor; void main(){ float h = smoothstep(-0.25,0.7,vY); gl_FragColor = vec4(mix(bottomColor,topColor,h),1.0); }",
      }),
    );
    this.scene.add(sky);

    const hemi = new THREE.HemisphereLight(0xe9fbff, 0x6a86a1, 2.25);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff4dc, 3.1);
    sun.position.set(-7, 12, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -10;
    sun.shadow.camera.right = 10;
    sun.shadow.camera.top = 10;
    sun.shadow.camera.bottom = -10;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 35;
    sun.shadow.bias = -0.00025;
    this.scene.add(sun);
    const rim = new THREE.DirectionalLight(0x9b8cff, 1.0);
    rim.position.set(8, 5, -7);
    this.scene.add(rim);

    this.water = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: { uTime: { value: 0 }, deep: { value: new THREE.Color(0x40bcd4) }, light: { value: new THREE.Color(0x91e6e4) } },
      vertexShader: "varying vec2 vUv; uniform float uTime; void main(){ vUv=uv; vec3 p=position; p.z += sin((p.x+uTime)*0.32)*0.12 + cos((p.y-uTime)*0.28)*0.09; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); }",
      fragmentShader: "varying vec2 vUv; uniform float uTime; uniform vec3 deep; uniform vec3 light; void main(){ float w=sin(vUv.x*75.0+uTime*1.2)*sin(vUv.y*58.0-uTime)*0.5+0.5; float stripe=smoothstep(0.89,1.0,w)*0.2; gl_FragColor=vec4(mix(deep,light,vUv.y*0.5+0.25)+stripe,0.94); }",
    });
    const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(110, 110, 48, 48), this.water);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.y = -3.7;
    this.scene.add(waterMesh);

    this.createIsland();
    this.createScenery();
    for (let i = 0; i < 3; i++) this.createPortal(i);
    this.scene.add(this.fox.root);

    const confettiGeo = new THREE.BoxGeometry(0.09, 0.17, 0.025);
    const confettiMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.confetti = new THREE.InstancedMesh(confettiGeo, confettiMat, 72);
    this.confetti.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.confetti.frustumCulled = false;
    const palette = [0xff725c, 0xffd84d, 0x58d7bd, 0x8c74e8, 0xffffff, 0x52bcec];
    for (let i = 0; i < 72; i++) {
      this.confetti.setColorAt(i, new THREE.Color(palette[i % palette.length]));
      this.dummy.scale.setScalar(0);
      this.dummy.updateMatrix();
      this.confetti.setMatrixAt(i, this.dummy.matrix);
    }
    this.scene.add(this.confetti);
  }

  private createIsland(): void {
    const island = new THREE.Group();
    this.scene.add(island);
    mesh(new THREE.CylinderGeometry(5.65, 5.25, 0.72, 64), material(0x77c96b, 0.95), island, [0, -0.37, 0]);
    mesh(new THREE.CylinderGeometry(5.25, 2.1, 2.75, 40), material(0x9a765c, 1), island, [0, -2.05, 0]);
    mesh(new THREE.CylinderGeometry(2.12, 0.18, 2.1, 24), material(0x7d6255, 1), island, [0, -4.42, 0]);

    const pathMat = material(0xffe4a8, 0.96);
    for (let i = 0; i < 7; i++) {
      const z = 3.7 - i * 0.69;
      const stone = mesh(new THREE.CylinderGeometry(0.49 + (i % 2) * 0.06, 0.52, 0.055, 20), pathMat, island, [Math.sin(i * 2.1) * 0.11, 0.025, z], [1.2, 1, 0.82]);
      stone.rotation.y = i * 0.37;
      stone.castShadow = false;
    }

    const grassMat = material(0x4cab65, 0.9);
    for (let i = 0; i < 28; i++) {
      const angle = (i / 28) * Math.PI * 2;
      const radius = 5.15 + Math.sin(i * 4.7) * 0.16;
      const tuft = mesh(new THREE.ConeGeometry(0.17, 0.52 + (i % 3) * 0.09, 5), grassMat, island, [Math.cos(angle) * radius, 0.17, Math.sin(angle) * radius]);
      tuft.rotation.z = Math.sin(i) * 0.18;
    }
  }

  private createScenery(): void {
    const trunk = material(0x8d674c, 0.95);
    const leafA = material(0x39a974, 0.85);
    const leafB = material(0x68c776, 0.85);
    const treePositions: Array<[number, number, number, number]> = [
      [-4.25, 0, -1.8, 0.9], [4.35, 0, -2.1, 1.05], [-4.55, 0, 2.1, 0.7], [4.5, 0, 2.3, 0.76],
    ];
    for (const [x, y, z, s] of treePositions) {
      const tree = new THREE.Group();
      tree.position.set(x, y, z);
      tree.scale.setScalar(s);
      this.scene.add(tree);
      mesh(new THREE.CylinderGeometry(0.17, 0.25, 1.6, 9), trunk, tree, [0, 0.78, 0]);
      mesh(new THREE.IcosahedronGeometry(0.82, 1), leafA, tree, [0, 1.82, 0], [1, 1.12, 1]);
      mesh(new THREE.IcosahedronGeometry(0.58, 1), leafB, tree, [-0.47, 1.66, 0.05]);
      mesh(new THREE.IcosahedronGeometry(0.52, 1), leafB, tree, [0.48, 1.65, -0.08]);
    }

    const flowerGeo = new THREE.IcosahedronGeometry(0.09, 0);
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
    const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, 54);
    const flowerColors = [0xffdf58, 0xff8da1, 0xffffff, 0xb59af2];
    for (let i = 0; i < 54; i++) {
      const angle = i * 2.39996;
      const radius = 3.9 + (i % 7) * 0.18;
      this.dummy.position.set(Math.cos(angle) * radius, 0.13, Math.sin(angle) * radius);
      this.dummy.scale.setScalar(0.75 + (i % 4) * 0.12);
      this.dummy.rotation.set(0, angle, 0);
      this.dummy.updateMatrix();
      flowers.setMatrixAt(i, this.dummy.matrix);
      flowers.setColorAt(i, new THREE.Color(flowerColors[i % flowerColors.length]));
    }
    flowers.receiveShadow = true;
    this.scene.add(flowers);

    const rainbowColors = [0xf27b72, 0xffc857, 0x64cf9a, 0x6baff0, 0xa788e8];
    this.rainbow.position.set(-5.6, 2.3, -7.5);
    this.rainbow.rotation.y = 0.15;
    for (let i = 0; i < rainbowColors.length; i++) {
      const arc = mesh(new THREE.TorusGeometry(2.25 - i * 0.18, 0.095, 8, 56, Math.PI), material(rainbowColors[i], 0.5), this.rainbow, [0, 0, 0]);
      arc.castShadow = false;
    }
    this.scene.add(this.rainbow);

    this.balloon.position.set(5.7, 5.1, -7.2);
    mesh(new THREE.SphereGeometry(0.8, 24, 18), material(0xff8b6d, 0.6), this.balloon, [0, 0, 0], [1, 1.18, 1]);
    mesh(new THREE.SphereGeometry(0.55, 20, 14), material(0xffd35a, 0.6), this.balloon, [0, 0, 0.55], [0.46, 1.25, 0.3]);
    mesh(new THREE.BoxGeometry(0.46, 0.35, 0.4), material(0xa87851, 0.9), this.balloon, [0, -1.25, 0]);
    for (const side of [-1, 1]) {
      const rope = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.9, 6), material(0x6a5549, 1), this.balloon, [side * 0.25, -0.78, 0]);
      rope.rotation.z = side * -0.15;
    }
    this.scene.add(this.balloon);

    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.92 });
    const cloudPositions: Array<[number, number, number, number]> = [
      [-8, 5.2, -10, 1.2], [7.8, 3.4, -11, 1.05], [-7.5, 1.5, 1.5, 0.75], [8.5, 6.6, -4, 0.8],
    ];
    for (const [x, y, z, s] of cloudPositions) {
      const cloud = new THREE.Group();
      cloud.position.set(x, y, z);
      cloud.scale.setScalar(s);
      for (const [cx, cy, size] of [[-0.65, 0, 0.58], [0, 0.18, 0.8], [0.7, 0, 0.62], [0.1, -0.2, 0.75]] as const) {
        const puff = mesh(new THREE.SphereGeometry(size, 18, 12), cloudMat, cloud, [cx, cy, 0], [1.25, 0.82, 0.8]);
        puff.castShadow = false;
      }
      cloud.userData.startX = x;
      cloud.userData.speed = 0.08 + this.clouds.length * 0.018;
      this.clouds.push(cloud);
      this.scene.add(cloud);
    }

    const distantMat = material(0x8ab7a0, 1);
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2 + 0.4;
      const rock = mesh(new THREE.ConeGeometry(1.3 + (i % 3) * 0.5, 3.2 + (i % 2), 7), distantMat, this.scene, [Math.cos(angle) * 22, -2.3, Math.sin(angle) * 22 - 5]);
      rock.castShadow = false;
    }
  }

  private createPortal(index: number): void {
    const group = new THREE.Group();
    group.position.set(GATE_X[index], 0, -0.75);
    this.scene.add(group);
    const color = PORTAL_COLORS[index];
    mesh(new THREE.CylinderGeometry(0.9, 1.08, 0.24, 32), material(0xf6f0df, 0.7), group, [0, 0.12, 0]);
    mesh(new THREE.CylinderGeometry(0.77, 0.86, 0.15, 32), material(color, 0.55), group, [0, 0.29, 0]);

    const ringMat = new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.08, emissive: color, emissiveIntensity: 0.18 });
    const ring = mesh(new THREE.TorusGeometry(0.83, 0.105, 12, 48), ringMat, group, [0, 1.32, 0]) as Portal["ring"];
    const glowMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false });
    const glow = mesh(new THREE.CircleGeometry(0.77, 40), glowMat, group, [0, 1.32, -0.015]) as Portal["glow"];
    glow.castShadow = false;

    for (const side of [-1, 1]) {
      mesh(new THREE.SphereGeometry(0.13, 14, 10), ringMat, group, [side * 0.83, 1.32, 0]);
    }

    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const context = canvas.getContext("2d")!;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: true }));
    label.position.set(0, 1.35, 0.1);
    label.scale.set(1.55, 0.78, 1);
    group.add(label);
    this.portals.push({ group, ring, glow, canvas, context, texture, baseColor: new THREE.Color(color) });
  }

  private drawPortal(index: number, label: string, emoji = ""): void {
    const portal = this.portals[index];
    const ctx = portal.context;
    const w = portal.canvas.width;
    const h = portal.canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.shadowColor = "rgba(38,50,74,.22)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = "rgba(255,255,255,.97)";
    ctx.beginPath();
    ctx.roundRect(26, 24, w - 52, h - 58, 54);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = `#${portal.baseColor.getHexString()}`;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.roundRect(29, 27, w - 58, h - 64, 51);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#26324a";
    if (emoji) {
      ctx.font = "76px 'Segoe UI Emoji', sans-serif";
      ctx.fillText(emoji, w / 2, 99);
      ctx.font = "700 30px 'Trebuchet MS', sans-serif";
      ctx.fillStyle = "#657088";
      ctx.fillText(label, w / 2, 169);
    } else {
      const size = label.length > 3 ? 76 : 108;
      ctx.font = `900 ${size}px 'Trebuchet MS', sans-serif`;
      ctx.fillText(label, w / 2, 114);
    }
    ctx.fillStyle = "#657088";
    ctx.beginPath();
    ctx.arc(62, 57, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 27px 'Trebuchet MS', sans-serif";
    ctx.fillText(String(index + 1), 62, 58);
    portal.texture.needsUpdate = true;
  }

  setQuestion(question: Question): void {
    question.options.forEach((option, i) => this.drawPortal(i, option.label, option.emoji));
    this.setFeedback("idle", null, question.correct);
  }

  setSelection(selected: number): void {
    this.selected = selected;
  }

  setPhase(phase: GamePhase): void {
    this.phase = phase;
    if (phase === "title" || phase === "modes") {
      this.fox.root.position.set(phase === "title" ? 1.55 : 0, 0.03, 2.75);
      this.fox.root.rotation.y = 0;
    }
  }

  resetFox(): void {
    this.fox.root.position.set(0, 0.03, 3.1);
    this.fox.root.rotation.set(0, 0, 0);
    this.fox.body.rotation.set(0, 0, 0);
    this.reaction = "idle";
    this.reactionTime = 0;
  }

  setFeedback(feedback: "idle" | "correct" | "wrong", answered: number | null, correct: number): void {
    this.reaction = feedback;
    this.reactionTime = 0;
    for (let i = 0; i < 3; i++) {
      const portal = this.portals[i];
      let color = portal.baseColor;
      let intensity = i === this.selected ? 0.55 : 0.16;
      let opacity = i === this.selected ? 0.26 : 0.1;
      if (feedback !== "idle") {
        if (i === correct) {
          color = new THREE.Color(0x36d399);
          intensity = 1.3;
          opacity = 0.5;
        } else if (i === answered && feedback === "wrong") {
          color = new THREE.Color(0xf06472);
          intensity = 0.9;
          opacity = 0.38;
        } else {
          intensity = 0.05;
          opacity = 0.05;
        }
      }
      portal.ring.material.color.copy(color);
      portal.ring.material.emissive.copy(color);
      portal.ring.material.emissiveIntensity = intensity;
      portal.glow.material.color.copy(color);
      portal.glow.material.opacity = opacity;
    }
    if (feedback === "correct") this.burst(this.fox.root.position);
  }

  private random(): number {
    this.randomSeed = (Math.imul(this.randomSeed, 1664525) + 1013904223) >>> 0;
    return this.randomSeed / 4294967296;
  }

  burst(origin: THREE.Vector3): void {
    for (let i = 0; i < 72; i++) {
      const p = i * 3;
      const angle = this.random() * Math.PI * 2;
      const speed = 1.8 + this.random() * 3.8;
      this.confettiPosition[p] = origin.x + (this.random() - 0.5) * 0.8;
      this.confettiPosition[p + 1] = origin.y + 1.2 + this.random() * 1.4;
      this.confettiPosition[p + 2] = origin.z + (this.random() - 0.5) * 0.7;
      this.confettiVelocity[p] = Math.cos(angle) * speed;
      this.confettiVelocity[p + 1] = 3.4 + this.random() * 4.2;
      this.confettiVelocity[p + 2] = Math.sin(angle) * speed;
      this.confettiLife[i] = 1.4 + this.random() * 1.1;
      this.confettiSpin[i] = this.random() * 8 - 4;
    }
  }

  update(dt: number, moving: boolean): void {
    this.elapsed += dt;
    this.reactionTime += dt;
    this.water.uniforms.uTime.value = this.elapsed * 0.55;
    this.reducedMotion = this.reducedMotionQuery.matches;
    const motion = this.reducedMotion ? 0.25 : 1;

    for (let i = 0; i < this.clouds.length; i++) {
      const cloud = this.clouds[i];
      cloud.position.x = cloud.userData.startX + Math.sin(this.elapsed * cloud.userData.speed + i) * 1.3 * motion;
      cloud.position.y += Math.sin(this.elapsed * 0.35 + i) * dt * 0.025 * motion;
    }
    this.balloon.position.y = 5.1 + Math.sin(this.elapsed * 0.75) * 0.26 * motion;
    this.balloon.rotation.y = Math.sin(this.elapsed * 0.35) * 0.16;
    this.rainbow.rotation.z = Math.sin(this.elapsed * 0.4) * 0.015;

    for (let i = 0; i < 3; i++) {
      const portal = this.portals[i];
      portal.group.position.y = Math.sin(this.elapsed * 1.4 + i * 1.8) * 0.045 * motion;
      portal.ring.rotation.z = Math.sin(this.elapsed * 0.7 + i) * 0.025;
      const selectionScale = i === this.selected && this.phase === "playing" ? 1.045 + Math.sin(this.elapsed * 5) * 0.015 : 1;
      const scaleBlend = Math.min(1, dt * 8);
      const nextScale = portal.group.scale.x + (selectionScale - portal.group.scale.x) * scaleBlend;
      portal.group.scale.setScalar(nextScale);
    }

    const f = this.fox;
    const pace = moving ? 11 : 2.4;
    const stride = moving ? 0.62 : 0.035;
    const wave = Math.sin(this.elapsed * pace) * stride * motion;
    f.legLeft.rotation.x = wave;
    f.legRight.rotation.x = -wave;
    f.armLeft.rotation.x = -wave * 0.8;
    f.armRight.rotation.x = wave * 0.8;
    f.tail.rotation.z = -0.72 + Math.sin(this.elapsed * (moving ? 8 : 3.2)) * 0.18 * motion;
    f.body.position.y = Math.abs(Math.sin(this.elapsed * pace)) * (moving ? 0.08 : 0.025) * motion;
    f.head.rotation.z = Math.sin(this.elapsed * 1.4) * 0.025 * motion;

    if (this.reaction === "correct") {
      const t = Math.min(1, this.reactionTime / 0.75);
      f.body.position.y += Math.sin(t * Math.PI) * 0.8 * motion;
      f.body.rotation.y = Math.sin(t * Math.PI) * 0.42 * motion;
      f.armLeft.rotation.z = -1.8 * Math.sin(t * Math.PI);
      f.armRight.rotation.z = 1.8 * Math.sin(t * Math.PI);
    } else if (this.reaction === "wrong") {
      f.body.rotation.z = Math.sin(this.reactionTime * 25) * 0.07 * Math.max(0, 1 - this.reactionTime) * motion;
      f.head.rotation.x = 0.12;
    } else {
      f.body.rotation.y *= Math.max(0, 1 - dt * 8);
      f.body.rotation.z *= Math.max(0, 1 - dt * 8);
      f.head.rotation.x *= Math.max(0, 1 - dt * 8);
      f.armLeft.rotation.z += (-0.18 - f.armLeft.rotation.z) * Math.min(1, dt * 8);
      f.armRight.rotation.z += (0.18 - f.armRight.rotation.z) * Math.min(1, dt * 8);
    }

    const blink = Math.sin(this.elapsed * 0.72) > 0.992 ? 0.12 : 1;
    for (const eye of f.eyes) eye.scale.y = blink;

    let liveConfetti = false;
    for (let i = 0; i < 72; i++) {
      const p = i * 3;
      let life = this.confettiLife[i];
      if (life > 0) {
        liveConfetti = true;
        life -= dt;
        this.confettiLife[i] = life;
        this.confettiVelocity[p + 1] -= 7.8 * dt;
        this.confettiPosition[p] += this.confettiVelocity[p] * dt;
        this.confettiPosition[p + 1] += this.confettiVelocity[p + 1] * dt;
        this.confettiPosition[p + 2] += this.confettiVelocity[p + 2] * dt;
        this.dummy.position.set(this.confettiPosition[p], this.confettiPosition[p + 1], this.confettiPosition[p + 2]);
        this.dummy.rotation.set(this.elapsed * this.confettiSpin[i], this.elapsed * 4 + i, i * 0.7);
        this.dummy.scale.setScalar(Math.min(1, Math.max(0, life * 2)));
      } else {
        this.dummy.scale.setScalar(0);
      }
      this.dummy.updateMatrix();
      this.confetti.setMatrixAt(i, this.dummy.matrix);
    }
    if (liveConfetti || this.confetti.instanceMatrix.needsUpdate) this.confetti.instanceMatrix.needsUpdate = true;

    const titleOffset = this.phase === "title" ? 0.65 : 0;
    const targetX = titleOffset + Math.sin(this.elapsed * 0.17) * 0.12 * motion;
    this.camera.position.x += (targetX - this.camera.position.x) * Math.min(1, dt * 1.8);
    this.camera.position.y = 6.4 + Math.sin(this.elapsed * 0.35) * 0.06 * motion;
    this.camera.lookAt(titleOffset * 0.4, 0.95, 0.15);
  }

  resize(width: number, height: number): void {
    const aspect = width / Math.max(1, height);
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 0.85 ? 54 : aspect < 1.25 ? 46 : 40;
    this.camera.position.z = aspect < 0.85 ? 15.8 : aspect < 1.25 ? 14 : 12.5;
    this.camera.updateProjectionMatrix();
  }

  getGateX(index: number): number {
    return GATE_X[index];
  }
}
