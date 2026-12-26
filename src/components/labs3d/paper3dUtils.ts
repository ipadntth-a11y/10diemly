import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createContactShadowTexture, disposeObject3D } from './labTextureUtils';

export function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export interface Paper3DSetupContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  isSoftwareGl: boolean;
  maxAnisotropy: number;
}

export interface Paper3DController {
  update: (deltaSec: number, elapsedSec: number) => void;
  dispose?: () => void;
}

export interface MountPaper3DOptions {
  container: HTMLElement;
  initialCameraPos: [number, number, number];
  initialTarget: [number, number, number];
  fov?: number;
  minDistance?: number;
  maxDistance?: number;
  shadowY?: number;
  contactSize?: number;
  onWebglError?: () => void;
  onReady?: (camera: THREE.PerspectiveCamera, controls: OrbitControls) => void;
  setup: (ctx: Paper3DSetupContext) => Paper3DController;
}

export function mountPaper3DStage(opts: MountPaper3DOptions): () => void {
  const {
    container,
    initialCameraPos,
    initialTarget,
    fov = 35,
    minDistance = 2.8,
    maxDistance = 9.5,
    shadowY = -1.03,
    contactSize = 4.2,
    onWebglError,
    onReady,
    setup,
  } = opts;

  const isSoftwareGl = detectSoftwareWebGL();
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    onWebglError?.();
    return () => {};
  }

  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.setPixelRatio(
    isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
  );
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const initW = Math.max(container.clientWidth, 240);
  const initH = Math.max(container.clientHeight, 210);
  renderer.setSize(initW, initH);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmremGenerator.dispose();

  const camera = new THREE.PerspectiveCamera(fov, initW / initH, 0.1, 45);
  camera.position.set(...initialCameraPos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...initialTarget);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = minDistance;
  controls.maxDistance = maxDistance;
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.update();

  onReady?.(camera, controls);

  // Warm paper desk studio 3-point lighting rig
  const hemiLight = new THREE.HemisphereLight(0xfff7e8, 0xd1ad7e, 0.96);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff2d6, 2.0);
  keyLight.position.set(4.8, 6.6, 4.6);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 18;
  const sd = 3.2;
  keyLight.shadow.camera.left = -sd;
  keyLight.shadow.camera.right = sd;
  keyLight.shadow.camera.top = sd;
  keyLight.shadow.camera.bottom = -sd;
  keyLight.shadow.radius = 4;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.025;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xdbeafe, 1.0);
  rimLight.position.set(-4.4, 3.2, -4.0);
  scene.add(rimLight);

  // Soft shadow catcher + warm contact grounding beneath equipment
  const shadowPlaneGeo = new THREE.PlaneGeometry(10, 10);
  const shadowPlaneMat = new THREE.ShadowMaterial({
    opacity: 0.22,
    color: 0x5c3b17,
  });
  const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = shadowY;
  shadowPlane.receiveShadow = true;
  scene.add(shadowPlane);

  const contactTex = createContactShadowTexture();
  const contactGeo = new THREE.PlaneGeometry(contactSize, contactSize);
  const contactMat = new THREE.MeshBasicMaterial({
    map: contactTex,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    color: 0x6b4620,
  });
  const contactShadow = new THREE.Mesh(contactGeo, contactMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = shadowY + 0.01;
  scene.add(contactShadow);

  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
  const controller = setup({
    scene,
    camera,
    renderer,
    controls,
    isSoftwareGl,
    maxAnisotropy,
  });

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  const onContextLost = (e: Event) => {
    e.preventDefault();
    onWebglError?.();
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);

  const handleResize = () => {
    const w = Math.max(container.clientWidth, 220);
    const h = Math.max(container.clientHeight, 200);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  const resizeObserver = new ResizeObserver(handleResize);
  resizeObserver.observe(container);

  let disposed = false;
  let frameId = 0;
  const clock = new THREE.Clock();

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) return;
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function tick() {
    if (disposed) return;
    const delta = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.getElapsedTime();
    controls.update();
    controller.update(delta, elapsed);
    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  if (isSoftwareGl) {
    controller.update(0.016, 0);
    renderer.render(scene, camera);
    afterDraw(tick);
  } else {
    frameId = requestAnimationFrame(tick);
  }

  return () => {
    disposed = true;
    cancelAnimationFrame(frameId);
    clearTimeout(frameId);
    resizeObserver.disconnect();
    controls.dispose();
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
    controller.dispose?.();
    contactTex.dispose();
    envTex.dispose();
    disposeObject3D(scene);
    renderer.dispose();
    container.innerHTML = '';
  };
}
