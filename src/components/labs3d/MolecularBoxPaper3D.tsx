import { RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createContactShadowTexture, disposeObject3D } from './labTextureUtils';

export type MolecularPhase = 'solid' | 'liquid' | 'gas';

interface MolecularBoxPaper3DProps {
  phase: MolecularPhase;
  rRatio: number;
  showForces: boolean;
}

const DEFAULT_CAM_POS = new THREE.Vector3(3.35, 2.55, 3.85);
const DEFAULT_CAM_TARGET = new THREE.Vector3(0, -0.05, 0);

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

const PHASE_COLORS: Record<MolecularPhase, { base: number; emissive: number; bond: number }> = {
  solid: { base: 0x0284c7, emissive: 0x0369a1, bond: 0x7dd3fc },
  liquid: { base: 0x0d9488, emissive: 0x0f766e, bond: 0x5eead4 },
  gas: { base: 0xea580c, emissive: 0xc2410c, bond: 0xfdba74 },
};

const PHASE_LABEL: Record<MolecularPhase, string> = {
  solid: 'Thể rắn · Mạng tinh thể',
  liquid: 'Thể lỏng · Trượt linh hoạt',
  gas: 'Thể khí · Chuyển động hỗn loạn',
};

export function MolecularBoxPaper3D({
  phase,
  rRatio,
  showForces,
}: MolecularBoxPaper3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ phase, rRatio, showForces });
  stateRef.current = { phase, rRatio, showForces };

  const camRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const [webglError, setWebglError] = useState(false);

  const handleResetView = () => {
    const cam = camRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    cam.position.copy(DEFAULT_CAM_POS);
    ctrl.target.copy(DEFAULT_CAM_TARGET);
    ctrl.update();
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initW = Math.max(container.clientWidth, 240);
    const initH = Math.max(container.clientHeight, 220);
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Procedural studio environment for crisp glass & brass reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.1, 40);
    camera.position.copy(DEFAULT_CAM_POS);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_CAM_TARGET);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 3.2;
    controls.maxDistance = 8.2;
    controls.minPolarAngle = 0.32;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.update();

    camRef.current = camera;
    controlsRef.current = controls;

    // Warm desk studio lighting + crisp rim light separating layers
    const hemiLight = new THREE.HemisphereLight(0xfff6e5, 0xd4b082, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff0d1, 2.05);
    keyLight.position.set(4.5, 6.2, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    const sd = 2.6;
    keyLight.shadow.camera.left = -sd;
    keyLight.shadow.camera.right = sd;
    keyLight.shadow.camera.top = sd;
    keyLight.shadow.camera.bottom = -sd;
    keyLight.shadow.radius = 4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    // Warm-cool rim light from behind-left to separate glass edges & spheres
    const rimLight = new THREE.DirectionalLight(0xdbeafe, 1.05);
    rimLight.position.set(-4.2, 3.0, -3.8);
    scene.add(rimLight);

    const warmBounce = new THREE.PointLight(0xfbbf24, 0.65, 10, 2);
    warmBounce.position.set(2.2, -0.3, -2.5);
    scene.add(warmBounce);

    // Soft shadow catcher on paper plane right beneath the 3D chamber
    const shadowPlaneGeo = new THREE.PlaneGeometry(8, 8);
    const shadowPlaneMat = new THREE.ShadowMaterial({
      opacity: 0.2,
      color: 0x5c3b17,
    });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.03;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    // Grounded soft contact shadow texture (looks rich even on software WebGL)
    const contactTex = createContactShadowTexture();
    const contactGeo = new THREE.PlaneGeometry(3.85, 3.85);
    const contactMat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      color: 0x6b4620,
    });
    const contactShadow = new THREE.Mesh(contactGeo, contactMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = -1.02;
    scene.add(contactShadow);

    // ---- Composite Multi-Part 3D Molecular Chamber ----
    const chamberGroup = new THREE.Group();
    scene.add(chamberGroup);

    const boxSize = 1.66;
    const half = boxSize / 2;

    // 1. Warm oak plinth base tray
    const plinthGeo = new THREE.BoxGeometry(boxSize + 0.22, 0.14, boxSize + 0.22);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0xc9a06c,
      roughness: 0.62,
      metalness: 0.05,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = -half - 0.11;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    chamberGroup.add(plinth);

    // Brushed brass trim collar around base
    const trimGeo = new THREE.BoxGeometry(boxSize + 0.12, 0.04, boxSize + 0.12);
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd4a455,
      roughness: 0.26,
      metalness: 0.85,
    });
    const trim = new THREE.Mesh(trimGeo, brassMat);
    trim.position.y = -half - 0.025;
    trim.castShadow = true;
    chamberGroup.add(trim);

    // 2. Subtle frosted warm glass walls (back, left, bottom + faint front outline)
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4f9ff,
      roughness: 0.1,
      metalness: 0.04,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      side: THREE.DoubleSide,
      reflectivity: 0.8,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });

    const bottomGlassGeo = new THREE.PlaneGeometry(boxSize, boxSize);
    const bottomGlass = new THREE.Mesh(bottomGlassGeo, glassMat);
    bottomGlass.rotation.x = -Math.PI / 2;
    bottomGlass.position.y = -half + 0.005;
    chamberGroup.add(bottomGlass);

    const wallGeo = new THREE.PlaneGeometry(boxSize, boxSize);
    const backWall = new THREE.Mesh(wallGeo, glassMat);
    backWall.position.z = -half;
    chamberGroup.add(backWall);

    const leftWall = new THREE.Mesh(wallGeo, glassMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.x = -half;
    chamberGroup.add(leftWall);

    // Faint inner highlight rim edges on the glass cube
    const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(boxSize, boxSize, boxSize));
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0xfff8eb,
      transparent: true,
      opacity: 0.72,
    });
    chamberGroup.add(new THREE.LineSegments(edgeGeo, edgeMat));

    // 3. 12 physical strut bars + 8 brass corner nodes
    const strutRadius = 0.022;
    const strutMat = new THREE.MeshStandardMaterial({
      color: 0x8f6b43,
      roughness: 0.34,
      metalness: 0.72,
    });
    const strutGeoY = new THREE.CylinderGeometry(strutRadius, strutRadius, boxSize, 10);
    const strutGeoX = new THREE.CylinderGeometry(strutRadius, strutRadius, boxSize, 10);
    strutGeoX.rotateZ(Math.PI / 2);
    const strutGeoZ = new THREE.CylinderGeometry(strutRadius, strutRadius, boxSize, 10);
    strutGeoZ.rotateX(Math.PI / 2);

    const signs = [-1, 1] as const;
    for (const sx of signs) {
      for (const sz of signs) {
        const s = new THREE.Mesh(strutGeoY, strutMat);
        s.position.set(sx * half, 0, sz * half);
        s.castShadow = true;
        chamberGroup.add(s);
      }
      for (const sy of signs) {
        const s = new THREE.Mesh(strutGeoZ, strutMat);
        s.position.set(sx * half, sy * half, 0);
        chamberGroup.add(s);
      }
    }
    for (const sy of signs) {
      for (const sz of signs) {
        const s = new THREE.Mesh(strutGeoX, strutMat);
        s.position.set(0, sy * half, sz * half);
        chamberGroup.add(s);
      }
    }

    const capGeo = new THREE.SphereGeometry(0.046, 12, 12);
    for (const sx of signs) {
      for (const sy of signs) {
        for (const sz of signs) {
          const cap = new THREE.Mesh(capGeo, brassMat);
          cap.position.set(sx * half, sy * half, sz * half);
          cap.castShadow = true;
          chamberGroup.add(cap);
        }
      }
    }

    // 4. 27 glossy PBR molecules
    const moleculeCount = 27;
    const sphereGeo = new THREE.SphereGeometry(0.115, 22, 18);
    const molecules: THREE.Mesh[] = [];
    const moleculeMats: THREE.MeshPhysicalMaterial[] = [];
    const baseOffsets: THREE.Vector3[] = [];
    const gasPos: THREE.Vector3[] = [];
    const gasVel: THREE.Vector3[] = [];
    const phases: number[] = [];

    let idx = 0;
    for (let ix = -1; ix <= 1; ix++) {
      for (let iy = -1; iy <= 1; iy++) {
        for (let iz = -1; iz <= 1; iz++) {
          const mat = new THREE.MeshPhysicalMaterial({
            color: PHASE_COLORS.solid.base,
            emissive: PHASE_COLORS.solid.emissive,
            emissiveIntensity: 0.14,
            roughness: 0.2 + (idx % 4) * 0.035,
            metalness: 0.12,
            clearcoat: 0.9,
            clearcoatRoughness: 0.12,
          });
          const mesh = new THREE.Mesh(sphereGeo, mat);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          // Slightly highlight the hero interacting pair (indices 12 and 14)
          const isHero = idx === 12 || idx === 14;
          if (isHero) {
            mesh.scale.setScalar(1.16);
          } else {
            mesh.scale.setScalar(0.88 + ((idx * 17) % 10) * 0.02);
          }
          chamberGroup.add(mesh);
          molecules.push(mesh);
          moleculeMats.push(mat);

          baseOffsets.push(new THREE.Vector3(ix, iy, iz));
          gasPos.push(
            new THREE.Vector3(
              ((idx * 37) % 100) / 100 * 1.2 - 0.6,
              ((idx * 53) % 100) / 100 * 1.2 - 0.6,
              ((idx * 71) % 100) / 100 * 1.2 - 0.6
            )
          );
          const angle1 = idx * 1.7;
          const angle2 = idx * 2.3;
          gasVel.push(
            new THREE.Vector3(
              Math.cos(angle1) * 0.95,
              Math.sin(angle2) * 0.85,
              Math.sin(angle1 + angle2) * 0.9
            )
          );
          phases.push(idx * 0.85);
          idx++;
        }
      }
    }

    // 5. Bond rods connecting lattice neighbors (visible in Solid & faint in Liquid)
    const bondPairs: Array<[number, number]> = [];
    for (let a = 0; a < moleculeCount; a++) {
      for (let b = a + 1; b < moleculeCount; b++) {
        const distSq = baseOffsets[a].distanceToSquared(baseOffsets[b]);
        if (Math.abs(distSq - 1) < 0.01) {
          bondPairs.push([a, b]);
        }
      }
    }
    const bondGeo = new THREE.CylinderGeometry(0.012, 0.012, 1, 6);
    bondGeo.rotateX(Math.PI / 2);
    const bondMat = new THREE.MeshStandardMaterial({
      color: PHASE_COLORS.solid.bond,
      roughness: 0.4,
      metalness: 0.2,
      transparent: true,
      opacity: 0.48,
    });
    const bonds: THREE.Mesh[] = bondPairs.map(() => {
      const m = new THREE.Mesh(bondGeo, bondMat);
      chamberGroup.add(m);
      return m;
    });

    // 6. Highlighted 3D intermolecular force vector arrows between hero pair (12 & 14)
    const arrowLeft = new THREE.ArrowHelper(
      new THREE.Vector3(-1, 0, 0),
      new THREE.Vector3(0, 0, 0),
      0.38,
      0xdc2626,
      0.13,
      0.08
    );
    const arrowRight = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 0, 0),
      0.38,
      0xdc2626,
      0.13,
      0.08
    );
    chamberGroup.add(arrowLeft, arrowRight);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const onContextRestored = () => {
      setWebglError(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const handleResize = () => {
      if (!container) return;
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
    const tmpMid = new THREE.Vector3();
    const tmpDir = new THREE.Vector3();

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

    function updateScene(delta: number, elapsed: number) {
      const { phase: curPhase, rRatio: curR, showForces: curShowForces } = stateRef.current;
      const palette = PHASE_COLORS[curPhase];

      // Smoothly tint materials to match phase
      moleculeMats.forEach((mat, i) => {
        const isHero = i === 12 || i === 14;
        if (isHero && curShowForces) {
          mat.color.setHex(0xf59e0b);
          mat.emissive.setHex(0xb45309);
          mat.emissiveIntensity = 0.25;
        } else {
          mat.color.setHex(palette.base);
          mat.emissive.setHex(palette.emissive);
          mat.emissiveIntensity = curPhase === 'gas' ? 0.24 : 0.14;
        }
      });

      bondMat.color.setHex(palette.bond);

      const spacing = THREE.MathUtils.clamp(0.28 + (curR - 0.9) * 0.22, 0.28, 0.56);
      const bounceBound = half - 0.14;

      for (let i = 0; i < moleculeCount; i++) {
        const mesh = molecules[i];
        const base = baseOffsets[i];
        const ph = phases[i];

        if (curPhase === 'solid') {
          const vib = 0.022;
          mesh.position.set(
            base.x * spacing + Math.sin(elapsed * 6.5 + ph) * vib,
            base.y * spacing + Math.cos(elapsed * 7.2 + ph * 1.3) * vib,
            base.z * spacing + Math.sin(elapsed * 5.8 + ph * 0.7) * vib
          );
          mesh.visible = true;
        } else if (curPhase === 'liquid') {
          const swirlX = Math.sin(elapsed * 1.8 + ph) * 0.14;
          const swirlY = Math.cos(elapsed * 1.4 + ph * 1.2) * 0.08;
          const swirlZ = Math.sin(elapsed * 1.6 + ph * 0.9) * 0.14;
          mesh.position.set(
            THREE.MathUtils.clamp(base.x * spacing * 1.05 + swirlX, -bounceBound, bounceBound),
            THREE.MathUtils.clamp(base.y * 0.24 - 0.22 + swirlY, -bounceBound, 0.24),
            THREE.MathUtils.clamp(base.z * spacing * 1.05 + swirlZ, -bounceBound, bounceBound)
          );
          mesh.visible = true;
        } else {
          // Gas: energetic bouncing inside chamber (show subset for clarity)
          const p = gasPos[i];
          const v = gasVel[i];
          const speedMult = 1.0 + (curR - 0.9) * 0.35;
          p.addScaledVector(v, delta * speedMult);
          if (p.x > bounceBound || p.x < -bounceBound) {
            v.x *= -1;
            p.x = THREE.MathUtils.clamp(p.x, -bounceBound, bounceBound);
          }
          if (p.y > bounceBound || p.y < -bounceBound) {
            v.y *= -1;
            p.y = THREE.MathUtils.clamp(p.y, -bounceBound, bounceBound);
          }
          if (p.z > bounceBound || p.z < -bounceBound) {
            v.z *= -1;
            p.z = THREE.MathUtils.clamp(p.z, -bounceBound, bounceBound);
          }
          mesh.position.copy(p);
          mesh.visible = i < 16;
        }
      }

      // Update intermolecular bond rods
      const showBonds = curPhase === 'solid' || curPhase === 'liquid';
      bondMat.opacity = curPhase === 'solid' ? 0.52 : 0.22;
      for (let k = 0; k < bondPairs.length; k++) {
        const [a, b] = bondPairs[k];
        const rod = bonds[k];
        if (!showBonds) {
          rod.visible = false;
          continue;
        }
        const pa = molecules[a].position;
        const pb = molecules[b].position;
        const dist = pa.distanceTo(pb);
        if (curPhase === 'liquid' && dist > spacing * 1.25) {
          rod.visible = false;
          continue;
        }
        rod.visible = true;
        tmpMid.addVectors(pa, pb).multiplyScalar(0.5);
        rod.position.copy(tmpMid);
        rod.scale.set(1, 1, Math.max(0.01, dist - 0.16));
        rod.lookAt(pb);
      }

      // Update 3D intermolecular force arrows on hero pair (12 & 14)
      const pA = molecules[12].position;
      const pB = molecules[14].position;
      const forceVisible = curShowForces && curPhase !== 'gas';
      arrowLeft.visible = forceVisible;
      arrowRight.visible = forceVisible;
      if (forceVisible) {
        const isRepel = curR < 1.12;
        const arrowColor = Math.abs(curR - 1.12) < 0.06 ? 0x10b981 : isRepel ? 0xdc2626 : 0x2563eb;
        const arrowLen = THREE.MathUtils.clamp(
          Math.abs(curR - 1.12) * 0.42 + 0.18,
          0.22,
          0.46
        );
        tmpDir.subVectors(pB, pA).normalize();
        if (tmpDir.lengthSq() < 0.01) tmpDir.set(1, 0, 0);

        arrowLeft.position.copy(pA);
        arrowLeft.setDirection(isRepel ? tmpDir.clone().negate() : tmpDir.clone());
        arrowLeft.setLength(arrowLen, 0.11, 0.07);
        arrowLeft.setColor(arrowColor);

        arrowRight.position.copy(pB);
        arrowRight.setDirection(isRepel ? tmpDir.clone() : tmpDir.clone().negate());
        arrowRight.setLength(arrowLen, 0.11, 0.07);
        arrowRight.setColor(arrowColor);
      }

      // Gentle breathing tilt when user isn't dragging aggressively
      chamberGroup.rotation.y = Math.sin(elapsed * 0.35) * 0.06;
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      controls.update();
      updateScene(delta, elapsed);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      updateScene(0.016, 0);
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
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      contactTex.dispose();
      envTex.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      container.innerHTML = '';
    };
  }, []);

  const badgeTone =
    phase === 'solid'
      ? 'bg-sky-50 border-sky-200 text-sky-800'
      : phase === 'liquid'
        ? 'bg-teal-50 border-teal-200 text-teal-800'
        : 'bg-orange-50 border-orange-200 text-orange-800';

  return (
    <div
      className="relative w-full h-[245px] sm:h-[268px] rounded-2xl overflow-hidden border border-[#E2D0B1] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_12px_26px_-14px_rgba(92,59,23,0.34)]"
      style={{
        background:
          'radial-gradient(ellipse at 50% 28%, #FFFDF8 0%, #F7EFE0 58%, #EEDEC3 100%)',
      }}
    >
      {/* WebGL 3D Canvas layer */}
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label="Hộp mô phỏng phân tử 3D tương tác"
      />

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-xs text-[#6B4E2E]">
          Trình duyệt chưa hỗ trợ WebGL 3D. Vui lòng xem đồ thị lực F(r) bên cạnh.
        </div>
      )}

      {/* Crisp floating UI pill (strictly separated from WebGL layer) */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 z-10 flex items-center gap-1.5">
        <span
          className={`px-2.5 py-1 rounded-full border text-[10.5px] font-extrabold shadow-2xs ${badgeTone}`}
        >
          {PHASE_LABEL[phase]}
        </span>
      </div>

      {/* Camera reset button */}
      <button
        type="button"
        onClick={handleResetView}
        title="Đặt lại góc nhìn 3D"
        aria-label="Đặt lại góc nhìn 3D"
        className="absolute top-2.5 right-2.5 z-10 p-1.5 rounded-full bg-[#FFFDF8]/92 border border-[#DFCFAF] text-[#6B4E2E] hover:bg-white hover:text-[#3E240D] shadow-2xs cursor-pointer transition-colors"
      >
        <RotateCcw className="w-3.5 h-3.5" />
      </button>

      {/* Subtle bottom orbit hint (pointer-events-none) */}
      <div className="pointer-events-none absolute bottom-2 left-2.5 right-2.5 z-10 flex items-center justify-between text-[10px] font-semibold text-[#7C5F3B]/90">
        <span className="px-2 py-0.5 rounded-full bg-[#FFFDF8]/85 border border-[#E5D5B8]">
          Kéo xoay 3D · Cuộn thu phóng
        </span>
        <span className="px-2 py-0.5 rounded-full bg-[#FFFDF8]/85 border border-[#E5D5B8] tabular-nums">
          r/r₀ = {rRatio.toFixed(2)}
        </span>
      </div>
    </div>
  );
}
