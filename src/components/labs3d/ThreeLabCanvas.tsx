import { Camera, Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { disposeObject3D } from './labTextureUtils';

export interface LabLegendItem {
  colorClass: string;
  label: string;
}

export interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export interface ThreeSceneContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  maxAnisotropy: number;
}

export interface ThreeSceneController {
  update: (deltaSec: number, elapsedSec: number) => void;
  dispose?: () => void;
}

interface ThreeLabCanvasProps {
  title: string;
  legendItems: LabLegendItem[];
  readoutLabel: string;
  readoutValue: string;
  readoutSubtext?: string;
  readoutAccentClass?: string;
  cameraPresets?: CameraPreset[];
  initialCamera?: {
    position: [number, number, number];
    target: [number, number, number];
  };
  heightClass?: string;
  setupScene: (ctx: ThreeSceneContext) => ThreeSceneController;
}

const DEFAULT_CAMERA: {
  position: [number, number, number];
  target: [number, number, number];
} = {
  position: [0, 3.6, 8.8],
  target: [0, 1.1, 0],
};

function detectSoftwareWebGL(): boolean {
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

export function ThreeLabCanvas({
  title,
  legendItems,
  readoutLabel,
  readoutValue,
  readoutSubtext,
  readoutAccentClass = 'text-sky-400',
  cameraPresets,
  initialCamera = DEFAULT_CAMERA,
  heightClass = 'h-[430px] sm:h-[470px]',
  setupScene,
}: ThreeLabCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const setupSceneRef = useRef(setupScene);
  setupSceneRef.current = setupScene;

  const [webglError, setWebglError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [activePresetId, setActivePresetId] = useState<string>(
    cameraPresets?.[0]?.id || 'default'
  );

  // Camera transition target ref so React state updates never recreate WebGLRenderer
  const camTransitionRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(...initialCamera.position),
    target: new THREE.Vector3(...initialCamera.target),
  });

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expanded]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('Trình duyệt hiện chưa hỗ trợ WebGL 3D.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initW = Math.max(container.clientWidth, 320);
    const initH = Math.max(container.clientHeight, 260);
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#07101f');
    scene.fog = new THREE.Fog('#07101f', 16, 36);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(44, initW / initH, 0.1, 80);
    camera.position.set(...initialCamera.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialCamera.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 3.2;
    controls.maxDistance = 18;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.update();
    cameraRef.current = camera;
    controlsRef.current = controls;

    const cancelTransition = () => {
      camTransitionRef.current.active = false;
    };
    controls.addEventListener('start', cancelTransition);

    // 3-point studio lighting rig (<= 3 shadow casters)
    const hemiLight = new THREE.HemisphereLight(0xbfe3ff, 0x1e293b, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.55);
    keyLight.position.set(5.5, 8.5, 6.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 26;
    const d = 6.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.68);
    rimLight.position.set(-5.0, 4.5, -5.5);
    scene.add(rimLight);

    // Studio grid & bench surface
    const floorGeo = new THREE.PlaneGeometry(36, 36);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0b1628,
      roughness: 0.78,
      metalness: 0.15,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.02;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const grid = new THREE.GridHelper(22, 22, 0x1e3a5f, 0x11223b);
    grid.position.y = -0.005;
    scene.add(grid);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const controller = setupSceneRef.current({
      scene,
      camera,
      renderer,
      isSoftwareGl,
      maxAnisotropy,
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('Kết nối đồ họa 3D WebGL tạm gián đoạn.');
    };
    const onContextRestored = () => {
      setWebglError(null);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 260);
      const h = Math.max(container.clientHeight, 220);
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
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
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
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();

      if (camTransitionRef.current.active) {
        const lambda = 7.5;
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          camTransitionRef.current.pos.x,
          lambda,
          delta
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          camTransitionRef.current.pos.y,
          lambda,
          delta
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          camTransitionRef.current.pos.z,
          lambda,
          delta
        );
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          camTransitionRef.current.target.x,
          lambda,
          delta
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          camTransitionRef.current.target.y,
          lambda,
          delta
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          camTransitionRef.current.target.z,
          lambda,
          delta
        );

        if (
          camera.position.distanceToSquared(camTransitionRef.current.pos) < 0.0008 &&
          controls.target.distanceToSquared(camTransitionRef.current.target) < 0.0008
        ) {
          camTransitionRef.current.active = false;
        }
      }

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
      controls.removeEventListener('start', cancelTransition);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        onContextRestored
      );
      controller.dispose?.();
      disposeObject3D(scene);
      envTex.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [initialCamera.position[0], initialCamera.position[1], initialCamera.position[2]]);

  const triggerCameraPreset = (preset: CameraPreset) => {
    setActivePresetId(preset.id);
    camTransitionRef.current.pos.set(...preset.position);
    camTransitionRef.current.target.set(...preset.target);
    camTransitionRef.current.active = true;
  };

  const resetCamera = () => {
    const first = cameraPresets?.[0];
    if (first) {
      triggerCameraPreset(first);
    } else {
      setActivePresetId('default');
      camTransitionRef.current.pos.set(...initialCamera.position);
      camTransitionRef.current.target.set(...initialCamera.target);
      camTransitionRef.current.active = true;
    }
  };

  return (
    <div
      className={
        expanded
          ? 'fixed inset-0 z-50 bg-[#07101f] flex flex-col'
          : `relative w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-700/70 bg-[#07101f] select-none`
      }
    >
      {/* Dedicated empty Three.js WebGL container */}
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label={title}
      />

      {/* Fallback when WebGL fails */}
      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#07101f] text-slate-200 text-xs p-6 text-center">
          <div className="max-w-sm space-y-2">
            <div className="font-bold text-sm">{title}</div>
            <p className="text-slate-400">{webglError}</p>
          </div>
        </div>
      )}

      {/* Top-Left Legend Overlay (solid rgba without backdrop-blur over WebGL) */}
      <div className="absolute top-3 left-3 z-10 pointer-events-none bg-slate-900/90 border border-slate-700/70 rounded-xl px-3 py-2.5 text-[11px] space-y-1.5 max-w-[235px]">
        <div className="font-bold text-slate-100 text-xs">Chú thích mô hình 3D</div>
        {legendItems.map((item, idx) => (
          <div key={idx} className="flex items-center gap-2 text-slate-300">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${item.colorClass}`}
            />
            <span className="leading-tight">{item.label}</span>
          </div>
        ))}
      </div>

      {/* Top-Right Live Telemetry Readout Overlay */}
      <div className="absolute top-3 right-3 z-10 flex items-start gap-2">
        <div className="pointer-events-none bg-slate-900/90 border border-slate-700/70 rounded-xl px-3.5 py-2 text-right">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {readoutLabel}
          </div>
          <div
            className={`text-lg sm:text-xl font-bold font-mono tabular-nums ${readoutAccentClass}`}
          >
            {readoutValue}
          </div>
          {readoutSubtext && (
            <div className="text-[11px] font-medium text-slate-300 mt-0.5 tabular-nums">
              {readoutSubtext}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          title={expanded ? 'Thu gọn (Esc)' : 'Phóng to 3D'}
          className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 text-slate-200 hover:bg-slate-800 hover:text-white cursor-pointer transition-colors"
        >
          {expanded ? (
            <Minimize2 className="w-4 h-4" />
          ) : (
            <Maximize2 className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Bottom Camera Controls & Orbit Hint */}
      <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="bg-slate-900/85 border border-slate-800 text-slate-400 text-[11px] px-2.5 py-1 rounded-lg">
          Kéo chuột để xoay 360° · Cuộn để thu phóng
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
          <div className="inline-flex items-center bg-slate-900/90 border border-slate-700/80 rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => {
                const cam = cameraRef.current;
                const ctrl = controlsRef.current;
                if (!cam || !ctrl) return;
                const dir = cam.position.clone().sub(ctrl.target);
                dir.multiplyScalar(0.85);
                cam.position.copy(ctrl.target).add(dir);
                ctrl.update();
              }}
              title="Phóng to (+)"
              className="px-2.5 py-1 text-slate-200 hover:bg-slate-800 text-xs font-bold cursor-pointer transition-colors border-r border-slate-700/70"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => {
                const cam = cameraRef.current;
                const ctrl = controlsRef.current;
                if (!cam || !ctrl) return;
                const dir = cam.position.clone().sub(ctrl.target);
                dir.multiplyScalar(1.18);
                cam.position.copy(ctrl.target).add(dir);
                ctrl.update();
              }}
              title="Thu nhỏ (-)"
              className="px-2.5 py-1 text-slate-200 hover:bg-slate-800 text-xs font-bold cursor-pointer transition-colors"
            >
              −
            </button>
          </div>

          {cameraPresets?.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => triggerCameraPreset(preset)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors border ${
                  active
                    ? 'bg-sky-500 border-sky-400 text-slate-950'
                    : 'bg-slate-900/90 border-slate-700/80 text-slate-200 hover:bg-slate-800'
                }`}
              >
                <Camera className="w-3 h-3" />
                <span>{preset.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={resetCamera}
            title="Đặt lại góc nhìn 3D"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-700/80 text-slate-200 hover:bg-slate-800 text-[11px] font-semibold cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Đặt lại góc nhìn</span>
          </button>
        </div>
      </div>
    </div>
  );
}
