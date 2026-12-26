import { RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mountPaper3DStage } from './paper3dUtils';

interface GasPistonPaper3DProps {
  tempK: number;
  volL: number;
  pressureAtm: number;
  showVectorLegend: boolean;
}

const DEFAULT_CAM_POS: [number, number, number] = [2.75, 2.25, 3.35];
const DEFAULT_CAM_TARGET: [number, number, number] = [0, 0.05, 0];

export function GasPistonPaper3D({
  tempK,
  volL,
  pressureAtm,
  showVectorLegend,
}: GasPistonPaper3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const camRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const [webglError, setWebglError] = useState(false);

  const stateRef = useRef({ tempK, volL, pressureAtm });
  stateRef.current = { tempK, volL, pressureAtm };

  const handleResetView = () => {
    const cam = camRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    cam.position.set(...DEFAULT_CAM_POS);
    ctrl.target.set(...DEFAULT_CAM_TARGET);
    ctrl.update();
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const cleanup = mountPaper3DStage({
      container,
      initialCameraPos: DEFAULT_CAM_POS,
      initialTarget: DEFAULT_CAM_TARGET,
      fov: 35,
      minDistance: 2.8,
      maxDistance: 7.5,
      shadowY: -0.98,
      contactSize: 3.4,
      onWebglError: () => setWebglError(true),
      onReady: (cam, ctrl) => {
        camRef.current = cam;
        controlsRef.current = ctrl;
      },
      setup: ({ scene }) => {
        const root = new THREE.Group();
        scene.add(root);

        const cylRadius = 0.72;
        const cylHeight = 1.65;

        // 1. Warm oak & brass plinth base
        const plinth = new THREE.Mesh(
          new THREE.CylinderGeometry(0.95, 1.02, 0.14, 28),
          new THREE.MeshStandardMaterial({ color: 0xc9a06c, roughness: 0.6, metalness: 0.06 })
        );
        plinth.position.y = -0.89;
        plinth.castShadow = true;
        plinth.receiveShadow = true;
        root.add(plinth);

        const brassCollar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.79, 0.82, 0.08, 28),
          new THREE.MeshStandardMaterial({ color: 0xd4a455, roughness: 0.25, metalness: 0.86 })
        );
        brassCollar.position.y = -0.78;
        brassCollar.castShadow = true;
        root.add(brassCollar);

        // 2. Transparent glass cylinder sleeve
        const glassMat = new THREE.MeshPhysicalMaterial({
          color: 0xe0f2fe,
          roughness: 0.08,
          metalness: 0.05,
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
          side: THREE.DoubleSide,
          clearcoat: 1.0,
        });
        const glassCyl = new THREE.Mesh(
          new THREE.CylinderGeometry(cylRadius, cylRadius, cylHeight, 28, 1, true),
          glassMat
        );
        glassCyl.position.y = 0.06;
        root.add(glassCyl);

        const rimRing = new THREE.Mesh(
          new THREE.TorusGeometry(cylRadius, 0.025, 10, 32),
          new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.3, metalness: 0.78 })
        );
        rimRing.rotation.x = Math.PI / 2;
        rimRing.position.y = 0.885;
        root.add(rimRing);

        // 3. Movable Steel Piston Head & Handle Rod
        const pistonGroup = new THREE.Group();
        root.add(pistonGroup);

        const pistonMat = new THREE.MeshStandardMaterial({
          color: 0x475569,
          roughness: 0.28,
          metalness: 0.82,
        });
        const pistonHead = new THREE.Mesh(
          new THREE.CylinderGeometry(cylRadius - 0.03, cylRadius - 0.03, 0.14, 26),
          pistonMat
        );
        pistonHead.castShadow = true;
        const pistonSeal = new THREE.Mesh(
          new THREE.TorusGeometry(cylRadius - 0.035, 0.024, 10, 28),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8, metalness: 0.05 })
        );
        pistonSeal.rotation.x = Math.PI / 2;
        const pistonRod = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.05, 0.9, 14),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.22, metalness: 0.88 })
        );
        pistonRod.position.y = 0.5;
        const handleKnob = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.22, 0.07, 18),
          new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.38, metalness: 0.25 })
        );
        handleKnob.position.y = 0.96;
        pistonGroup.add(pistonHead, pistonSeal, pistonRod, handleKnob);

        // 4. 18 Kinetic Gas Molecules bouncing inside cylinder below piston
        const count = 18;
        const sphereGeo = new THREE.SphereGeometry(0.068, 14, 12);
        const gasMat = new THREE.MeshPhysicalMaterial({
          color: 0x0284c7,
          emissive: 0x0369a1,
          emissiveIntensity: 0.2,
          roughness: 0.2,
          metalness: 0.1,
          clearcoat: 0.8,
        });
        const spheres: THREE.Mesh[] = [];
        const positions: THREE.Vector3[] = [];
        const velocities: THREE.Vector3[] = [];

        for (let i = 0; i < count; i++) {
          const m = new THREE.Mesh(sphereGeo, gasMat);
          m.castShadow = true;
          const angle = (i * 2.39996) % (Math.PI * 2);
          const rad = 0.15 + ((i * 19) % 100) / 100 * 0.42;
          positions.push(
            new THREE.Vector3(Math.cos(angle) * rad, -0.5 + (i % 5) * 0.12, Math.sin(angle) * rad)
          );
          velocities.push(
            new THREE.Vector3(
              Math.cos(i * 1.3) * 0.95,
              Math.sin(i * 2.1) * 0.85,
              Math.sin(i * 0.7) * 0.95
            )
          );
          root.add(m);
          spheres.push(m);
        }

        // Pressure Arrow pressing piston upward
        const pressureArrow = new THREE.ArrowHelper(
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3(0, 0, 0),
          0.32,
          0xc2410c,
          0.11,
          0.07
        );
        root.add(pressureArrow);

        let smoothPistonY = 0.1;

        return {
          update: (delta) => {
            const { tempK: tK, volL: vL, pressureAtm: pAtm } = stateRef.current;
            const normVol = THREE.MathUtils.clamp((vL - 1.5) / 6.5, 0.08, 1.0);
            const floorY = -0.72;
            const targetPistonY = floorY + 0.25 + normVol * 1.25;
            smoothPistonY = THREE.MathUtils.damp(smoothPistonY, targetPistonY, 10, delta);
            pistonGroup.position.y = smoothPistonY;

            // Color temperature interpolation (cool blue 200K -> amber 350K -> fiery orange 500K)
            const tFrac = THREE.MathUtils.clamp((tK - 200) / 300, 0, 1);
            gasMat.color.setRGB(0.05 + tFrac * 0.9, 0.55 - tFrac * 0.18, 0.88 - tFrac * 0.75);
            gasMat.emissive.setRGB(tFrac * 0.75, 0.22, 0.45 - tFrac * 0.4);

            const speedFactor = 0.7 + Math.sqrt(tK / 300) * 1.1;
            const maxR = cylRadius - 0.1;
            const minY = floorY + 0.08;
            const maxY = Math.max(minY + 0.12, smoothPistonY - 0.12);

            for (let i = 0; i < count; i++) {
              const p = positions[i];
              const v = velocities[i];
              p.addScaledVector(v, delta * speedFactor);
              if (p.y < minY) {
                p.y = minY;
                v.y = Math.abs(v.y);
              } else if (p.y > maxY) {
                p.y = maxY;
                v.y = -Math.abs(v.y);
              }
              const rSq = p.x * p.x + p.z * p.z;
              if (rSq > maxR * maxR) {
                const r = Math.sqrt(rSq) || 1;
                const nx = p.x / r;
                const nz = p.z / r;
                p.x = nx * maxR;
                p.z = nz * maxR;
                const dot = v.x * nx + v.z * nz;
                if (dot > 0) {
                  v.x -= 2 * dot * nx;
                  v.z -= 2 * dot * nz;
                }
              }
              spheres[i].position.copy(p);
            }

            pressureArrow.position.set(0, Math.max(minY + 0.05, smoothPistonY - 0.42), 0);
            const arrowLen = THREE.MathUtils.clamp(0.18 + (pAtm / 18) * 0.28, 0.18, 0.44);
            pressureArrow.setLength(arrowLen, 0.09, 0.06);
          },
        };
      },
    });

    return cleanup;
  }, []);

  return (
    <div
      className="relative w-full h-[245px] sm:h-[268px] rounded-2xl overflow-hidden border border-[#E2D0B1] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_12px_26px_-14px_rgba(92,59,23,0.34)]"
      style={{
        background:
          'radial-gradient(ellipse at 50% 28%, #FFFDF8 0%, #F7EFE0 58%, #EEDEC3 100%)',
      }}
    >
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label="Mô phỏng bình khí lí tưởng 3D"
      />

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-xs text-[#6B4E2E]">
          Trình duyệt chưa hỗ trợ WebGL 3D. Vui lòng xem đồ thị p–V bên cạnh.
        </div>
      )}

      <div className="pointer-events-none absolute top-2.5 left-2.5 z-10">
        <span className="px-2.5 py-1 rounded-full bg-[#FFFDF8]/95 border border-[#DFCFAF] text-[10.5px] font-extrabold text-[#B45309] shadow-2xs tabular-nums">
          p = {pressureAtm.toFixed(2)} atm
        </span>
      </div>

      <button
        type="button"
        onClick={handleResetView}
        title="Đặt lại góc nhìn 3D"
        aria-label="Đặt lại góc nhìn 3D"
        className="absolute top-2.5 right-2.5 z-10 p-1.5 rounded-full bg-[#FFFDF8]/95 border border-[#DFCFAF] text-[#6B4E2E] hover:bg-white hover:text-[#3E240D] shadow-2xs cursor-pointer transition-colors"
      >
        <RotateCcw className="w-3.5 h-3.5" />
      </button>

      {showVectorLegend && (
        <div className="pointer-events-none absolute top-11 right-2.5 z-10 max-w-[165px] rounded-xl bg-[#FFFDF8]/95 border border-[#DFCFAF] px-2.5 py-1.5 shadow-sm text-[10px] text-[#4A2611] space-y-0.5">
          <div className="font-extrabold text-[#C2410C]">Áp suất p lên pít-tông</div>
          <div>Mũi tên cam: F = p·S đẩy pít-tông lên</div>
          <div>T tăng → v_tb tăng</div>
        </div>
      )}

      <div className="pointer-events-none absolute bottom-2 left-2.5 right-2.5 z-10 flex items-center justify-between text-[10px] font-bold text-[#7C5F3B]">
        <span className="px-2 py-0.5 rounded-full bg-[#FFFDF8]/90 border border-[#E5D5B8]">
          V = {volL.toFixed(1)} L
        </span>
        <span className="px-2 py-0.5 rounded-full bg-[#FFFDF8]/90 border border-[#E5D5B8] tabular-nums">
          T = {tempK} K
        </span>
      </div>
    </div>
  );
}
