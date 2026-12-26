import { RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mountPaper3DStage } from './paper3dUtils';

interface ProjectilePaper3DProps {
  v0: number;
  angleDeg: number;
  showVectors: boolean;
}

const DEFAULT_CAM_POS: [number, number, number] = [0.2, 1.65, 4.3];
const DEFAULT_CAM_TARGET: [number, number, number] = [0.05, 0.05, 0];

export function ProjectilePaper3D({
  v0,
  angleDeg,
  showVectors,
}: ProjectilePaper3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const camRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const [webglError, setWebglError] = useState(false);

  const stateRef = useRef({ v0, angleDeg, showVectors });
  stateRef.current = { v0, angleDeg, showVectors };

  const g = 10;
  const rad = (angleDeg * Math.PI) / 180;
  const vx = v0 * Math.cos(rad);
  const vy = v0 * Math.sin(rad);
  const maxH = (vy * vy) / (2 * g);
  const rangeL = (v0 * v0 * Math.sin(2 * rad)) / g;
  const tFlight = (2 * vy) / g;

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
      maxDistance: 8.5,
      shadowY: -0.96,
      contactSize: 4.6,
      onWebglError: () => setWebglError(true),
      onReady: (cam, ctrl) => {
        camRef.current = cam;
        controlsRef.current = ctrl;
      },
      setup: ({ scene }) => {
        const root = new THREE.Group();
        scene.add(root);

        // Graduated range bench plank
        const bench = new THREE.Mesh(
          new THREE.BoxGeometry(3.4, 0.1, 1.15),
          new THREE.MeshStandardMaterial({ color: 0xc9a06c, roughness: 0.62, metalness: 0.05 })
        );
        bench.position.set(0.05, -0.88, 0);
        bench.receiveShadow = true;
        bench.castShadow = true;
        root.add(bench);

        // Launch platform + rotating brass barrel
        const launcherBase = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.22, 0.1, 18),
          new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.7 })
        );
        launcherBase.position.set(-1.35, -0.78, 0);
        root.add(launcherBase);

        const barrelPivot = new THREE.Group();
        barrelPivot.position.set(-1.35, -0.74, 0);
        root.add(barrelPivot);
        const barrel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.07, 0.38, 16),
          new THREE.MeshStandardMaterial({ color: 0xd4a455, roughness: 0.25, metalness: 0.86 })
        );
        barrel.rotation.z = -Math.PI / 2;
        barrel.position.x = 0.16;
        barrelPivot.add(barrel);

        // Animated projectile ball
        const ball = new THREE.Mesh(
          new THREE.SphereGeometry(0.085, 18, 16),
          new THREE.MeshPhysicalMaterial({
            color: 0xc2410c,
            emissive: 0x9a3412,
            emissiveIntensity: 0.22,
            roughness: 0.22,
            metalness: 0.25,
            clearcoat: 0.85,
          })
        );
        ball.castShadow = true;
        root.add(ball);

        // Parabolic trajectory line
        const segs = 44;
        const trajPositions = new Float32Array((segs + 1) * 3);
        const trajGeo = new THREE.BufferGeometry();
        trajGeo.setAttribute('position', new THREE.BufferAttribute(trajPositions, 3));
        const trajMat = new THREE.LineBasicMaterial({ color: 0xc2410c, linewidth: 2 });
        const trajLine = new THREE.Line(trajGeo, trajMat);
        root.add(trajLine);

        // Apex marker
        const apexDot = new THREE.Mesh(
          new THREE.SphereGeometry(0.055, 14, 14),
          new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.3, metalness: 0.2 })
        );
        root.add(apexDot);

        const v0Arrow = new THREE.ArrowHelper(new THREE.Vector3(1, 1, 0).normalize(), new THREE.Vector3(), 0.55, 0x2563eb, 0.12, 0.07);
        const vxArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 0.42, 0x0f766e, 0.11, 0.065);
        root.add(v0Arrow, vxArrow);

        let lastParamsKey = '';
        let worldScale = 0.03;
        let curRange = 40;
        let curMaxH = 10;

        return {
          update: (_delta, elapsed) => {
            const st = stateRef.current;
            const rRad = (st.angleDeg * Math.PI) / 180;
            const rVx = st.v0 * Math.cos(rRad);
            const rVy = st.v0 * Math.sin(rRad);
            const tF = (2 * rVy) / 10;
            curRange = (st.v0 * st.v0 * Math.sin(2 * rRad)) / 10;
            curMaxH = (rVy * rVy) / 20;

            worldScale = Math.min(2.75 / Math.max(20, curRange), 1.45 / Math.max(10, curMaxH));
            barrelPivot.rotation.z = rRad;

            const originX = -1.35;
            const originY = -0.74;

            const key = `${st.v0}_${st.angleDeg}`;
            if (key !== lastParamsKey) {
              lastParamsKey = key;
              const attr = trajGeo.getAttribute('position') as THREE.BufferAttribute;
              for (let i = 0; i <= segs; i++) {
                const t = (tF * i) / segs;
                const wx = originX + rVx * t * worldScale;
                const wy = originY + (rVy * t - 5 * t * t) * worldScale;
                attr.setXYZ(i, wx, wy, 0);
              }
              attr.needsUpdate = true;
              trajGeo.computeBoundingSphere();
            }

            const apexX = originX + (curRange / 2) * worldScale;
            const apexY = originY + curMaxH * worldScale;
            apexDot.position.set(apexX, apexY, 0);

            const phase = ((elapsed * 0.55) % 1 + 1) % 1;
            const tNow = phase * tF;
            ball.position.set(
              originX + rVx * tNow * worldScale,
              originY + (rVy * tNow - 5 * tNow * tNow) * worldScale,
              0
            );

            v0Arrow.visible = st.showVectors;
            vxArrow.visible = st.showVectors;
            if (st.showVectors) {
              v0Arrow.position.set(originX, originY, 0);
              v0Arrow.setDirection(new THREE.Vector3(Math.cos(rRad), Math.sin(rRad), 0));
              v0Arrow.setLength(0.4 + (st.v0 / 30) * 0.3, 0.11, 0.065);

              vxArrow.position.set(apexX, apexY, 0);
              vxArrow.setDirection(new THREE.Vector3(1, 0, 0));
              vxArrow.setLength(0.3 + (rVx / 30) * 0.28, 0.1, 0.06);
            }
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
        aria-label="Mô phỏng quỹ đạo ném xiên 3D"
      />

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-xs text-[#6B4E2E]">
          Trình duyệt chưa hỗ trợ WebGL 3D.
        </div>
      )}

      <div className="pointer-events-none absolute top-2.5 left-2.5 z-10">
        <span className="px-2.5 py-1 rounded-full bg-[#FFFDF8]/95 border border-[#DFCFAF] text-[10.5px] font-extrabold text-[#C2410C] shadow-2xs tabular-nums">
          g = 10 m/s² · α = {angleDeg}°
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

      <div className="pointer-events-none absolute bottom-2 left-2.5 right-2.5 z-10 flex flex-wrap items-center justify-between gap-1 text-[10px] font-bold text-[#7C5F3B]">
        <span className="px-2 py-0.5 rounded-full bg-[#FFFDF8]/90 border border-[#E5D5B8] tabular-nums">
          H_max = {maxH.toFixed(1)} m · L = {rangeL.toFixed(1)} m
        </span>
        <span className="px-2 py-0.5 rounded-full bg-[#FFFDF8]/90 border border-[#E5D5B8] tabular-nums">
          t = {tFlight.toFixed(2)} s · vₓ = {vx.toFixed(1)} m/s
        </span>
      </div>
    </div>
  );
}
