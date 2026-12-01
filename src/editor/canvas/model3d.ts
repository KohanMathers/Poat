import type * as Three from 'three';
import type { ModelElement } from '../../lib/types';

type ThreeModule = typeof import('three');

interface Kit {
  THREE: ThreeModule;
  renderer: Three.WebGLRenderer;
  environment: Three.Texture;
  loadGltf: (url: string) => Promise<Three.Object3D>;
  RoundedBoxGeometry: typeof import('three/examples/jsm/geometries/RoundedBoxGeometry.js').RoundedBoxGeometry;
}

let kitPromise: Promise<Kit> | null = null;

function kit(): Promise<Kit> {
  kitPromise ??= (async () => {
    const [THREE, { GLTFLoader }, { RoomEnvironment }, { RoundedBoxGeometry }] = await Promise.all([
      import('three'),
      import('three/examples/jsm/loaders/GLTFLoader.js'),
      import('three/examples/jsm/environments/RoomEnvironment.js'),
      import('three/examples/jsm/geometries/RoundedBoxGeometry.js'),
    ]);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    const loader = new GLTFLoader();
    return {
      THREE,
      renderer,
      environment,
      RoundedBoxGeometry,
      loadGltf: async (url) => (await loader.loadAsync(url)).scene,
    };
  })();
  return kitPromise;
}

const uploaded = new Map<string, Promise<Three.Object3D>>();

function normalize(THREE: ThreeModule, object: Three.Object3D) {
  const box = new THREE.Box3().setFromObject(object);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const wrapper = new THREE.Group();
  object.position.sub(sphere.center);
  wrapper.add(object);
  wrapper.scale.setScalar(sphere.radius > 0 ? 1 / sphere.radius : 1);
  return wrapper;
}

function heartShape(THREE: ThreeModule) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.9);
  s.bezierCurveTo(-0.1, -0.8, -1, -0.25, -1, 0.3);
  s.bezierCurveTo(-1, 0.75, -0.6, 0.95, -0.35, 0.95);
  s.bezierCurveTo(-0.15, 0.95, 0, 0.82, 0, 0.62);
  s.bezierCurveTo(0, 0.82, 0.15, 0.95, 0.35, 0.95);
  s.bezierCurveTo(0.6, 0.95, 1, 0.75, 1, 0.3);
  s.bezierCurveTo(1, -0.25, 0.1, -0.8, 0, -0.9);
  return s;
}

function starShape(THREE: ThreeModule) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.45 : 1;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return s;
}

function builtinGeometry(k: Kit, name: string): Three.BufferGeometry {
  const { THREE } = k;
  const extrude = { depth: 0.45, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.1, bevelSegments: 8, curveSegments: 48 };
  switch (name) {
    case 'sphere':
      return new THREE.SphereGeometry(1, 96, 64);
    case 'cube':
      return new k.RoundedBoxGeometry(1.4, 1.4, 1.4, 8, 0.2);
    case 'donut':
      return new THREE.TorusGeometry(0.75, 0.34, 64, 160);
    case 'heart':
      return new THREE.ExtrudeGeometry(heartShape(THREE), extrude).center();
    case 'star':
      return new THREE.ExtrudeGeometry(starShape(THREE), { ...extrude, bevelSegments: 4 }).center();
    case 'capsule':
      return new THREE.CapsuleGeometry(0.55, 0.9, 24, 48);
    case 'cone':
      return new THREE.ConeGeometry(0.9, 1.6, 96);
    case 'cylinder':
      return new THREE.CylinderGeometry(0.8, 0.8, 1.4, 96);
    case 'gem':
      return new THREE.IcosahedronGeometry(1, 0);
    case 'dodeca':
      return new THREE.DodecahedronGeometry(1, 0);
    case 'ring':
      return new THREE.TorusGeometry(0.85, 0.12, 32, 160);
    default:
      return new THREE.TorusKnotGeometry(0.6, 0.22, 260, 40);
  }
}

function material(k: Kit, el: Pick<ModelElement, 'color' | 'finish'>, flat: boolean) {
  const { THREE } = k;
  const color = new THREE.Color(el.color);
  if (el.finish === 'metal') return new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: 0.28, flatShading: flat });
  if (el.finish === 'matte') return new THREE.MeshStandardMaterial({ color, metalness: 0, roughness: 0.85, flatShading: flat });
  return new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12, flatShading: flat });
}

async function sourceFor(k: Kit, el: ModelView): Promise<{ object: Three.Object3D; dispose: () => void }> {
  if (el.src.startsWith('builtin:')) {
    const name = el.src.slice(8);
    const geometry = builtinGeometry(k, name);
    const mat = material(k, el, name === 'gem' || name === 'dodeca');
    const object = normalize(k.THREE, new k.THREE.Mesh(geometry, mat));
    return {
      object,
      dispose: () => {
        geometry.dispose();
        mat.dispose();
      },
    };
  }
  let p = uploaded.get(el.src);
  if (!p) {
    p = k.loadGltf(el.src).then((scene) => normalize(k.THREE, scene));
    uploaded.set(el.src, p);
    p.catch(() => uploaded.delete(el.src));
  }
  return { object: await p, dispose: () => { } };
}

export type ModelView = Pick<ModelElement, 'src' | 'color' | 'finish' | 'yaw' | 'pitch' | 'zoom'>;

const MAX_SIDE = 2048;
let inflight = 0;
const idleWaiters: (() => void)[] = [];

export function modelsIdle(): Promise<void> {
  if (inflight === 0) return Promise.resolve();
  return new Promise((resolve) => idleWaiters.push(resolve));
}

export async function renderModel(view: ModelView, width: number, height: number, scale = 2): Promise<HTMLCanvasElement> {
  inflight++;
  try {
    const k = await kit();
    const { THREE, renderer } = k;
    const fit = Math.min(1, MAX_SIDE / (Math.max(width, height) * scale));
    const pw = Math.max(16, Math.round(width * scale * fit));
    const ph = Math.max(16, Math.round(height * scale * fit));

    const { object, dispose } = await sourceFor(k, view);

    const scene = new THREE.Scene();
    scene.environment = k.environment;
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(3, 5, 4);
    scene.add(key, new THREE.AmbientLight(0xffffff, 0.25), object);

    const aspect = pw / ph;
    const vFov = 30;
    const camera = new THREE.PerspectiveCamera(vFov, aspect, 0.01, 100);
    const hFov = (2 * Math.atan(Math.tan((vFov * Math.PI) / 360) * aspect) * 180) / Math.PI;
    const fitFov = (Math.min(vFov, hFov) * Math.PI) / 180;
    const distance = 1.04 / Math.sin(fitFov / 2) / Math.max(0.1, view.zoom);
    const yaw = (view.yaw * Math.PI) / 180;
    const pitch = (Math.max(-89, Math.min(89, view.pitch)) * Math.PI) / 180;
    camera.position.set(
      distance * Math.cos(pitch) * Math.sin(yaw),
      distance * Math.sin(pitch),
      distance * Math.cos(pitch) * Math.cos(yaw),
    );
    camera.lookAt(0, 0, 0);

    renderer.setSize(pw, ph, false);
    renderer.setClearColor(0x000000, 0);
    renderer.render(scene, camera);

    const out = document.createElement('canvas');
    out.width = pw;
    out.height = ph;
    out.getContext('2d')!.drawImage(renderer.domElement, 0, 0);

    scene.remove(object);
    dispose();
    return out;
  } finally {
    inflight--;
    if (inflight === 0) idleWaiters.splice(0).forEach((fn) => fn());
  }
}

const thumbs = new Map<string, Promise<string>>();

export function modelThumbnail(view: Pick<ModelView, 'src' | 'color'>): Promise<string> {
  const key = `${view.src}|${view.color}`;
  let p = thumbs.get(key);
  if (!p) {
    p = renderModel({ ...view, finish: 'glossy', yaw: 30, pitch: 15, zoom: 1 }, 160, 160, 1).then((c) => c.toDataURL());
    thumbs.set(key, p);
    p.catch(() => thumbs.delete(key));
  }
  return p;
}
