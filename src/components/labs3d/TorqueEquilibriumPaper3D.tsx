import { RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mountPaper3DStage } from './paper3dUtils';

export type TorqueSubMode = 'disc' | 'couple' | 'rod';

interface TorqueEquilibriumPaper3DProps {
  mode: TorqueSubMode;
  fLeft: number;
  fRight: number;
  dLeft: number;
  dRight: number;
  rodAngle: number;
  mu: number;
  showVectors: boolean;
}

const DEFAULT_CAM_POS: [number, number, number] = [0.25, 1.45, 4.15];
const DEFAULT_CAM_TARGET: [number, number, number] = [0, 0.05, 0];

export function TorqueEquilibriumPaper3D({
  mode,
  fLeft,
  fRight,
  dLeft,
  dRight,
  rodAngle,
  mu,
  showVectors,
}: TorqueEquilibriumPaper3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const camRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const [webglError, setWebglError] = useState(false);

  const stateRef = useRef({ mode, fLeft, fRight, dLeft, dRight, rodAngle, mu, showVectors });
  stateRef.current = { mode, fLeft, fRight, dLeft, dRight, rodAngle, mu, showVectors };

  const mLeft = fLeft * dLeft;
  const mRight = fRight * dRight;
  const netM = mRight - mLeft;
  const rodRad = (rodAngle * Math.PI) / 180;
  const minMuNeeded = 1 / (2 * Math.tan(rodRad));
  const rodSlips = mu < minMuNeeded;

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
      contactSize: 4.0,
      onWebglError: () => setWebglError(true),
      onReady: (cam, ctrl) => {
        camRef.current = cam;
        controlsRef.current = ctrl;
      },
      setup: ({ scene }) => {
        const root = new THREE.Group();
        scene.add(root);

        const woodMat = new THREE.MeshStandardMaterial({ color: 0xc9a06c, roughness: 0.56, metalness: 0.08 });
        const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a455, roughness: 0.25, metalness: 0.85 });
        const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.7 });

        // -------- Group A: Moment Disc --------
        const discGroup = new THREE.Group();
        root.add(discGroup);

        const standBase = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 0.72), steelMat);
        standBase.position.y = -0.9;
        standBase.castShadow = true;
        const standPost = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 1.15, 16), steelMat);
        standPost.position.set(0, -0.32, -0.14);
        standPost.castShadow = true;
        discGroup.add(standBase, standPost);

        const rotorDisc = new THREE.Group();
        rotorDisc.position.set(0, 0.16, 0);
        discGroup.add(rotorDisc);

        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.1, 32), woodMat);
        wheel.rotation.x = Math.PI / 2;
        wheel.castShadow = true;
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 16), brassMat);
        hub.rotation.x = Math.PI / 2;
        const crossBar = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.04, 0.13), brassMat);
        rotorDisc.add(wheel, hub, crossBar);

        const wLeftMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.09, 0.22, 16),
          new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.3, metalness: 0.65 })
        );
        const wRightMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.09, 0.22, 16),
          new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3, metalness: 0.65 })
        );
        const f1Arrow = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(), 0.4, 0x2563eb, 0.11, 0.07);
        const f2Arrow = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(), 0.4, 0xdc2626, 0.11, 0.07);
        rotorDisc.add(wLeftMesh, wRightMesh, f1Arrow, f2Arrow);

        // -------- Group B: Couple Bar --------
        const coupleGroup = new THREE.Group();
        root.add(coupleGroup);

        const coupleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.1, 20), steelMat);
        coupleBase.position.y = -0.9;
        const coupleShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.05, 14), steelMat);
        coupleShaft.position.set(0, -0.35, -0.1);
        coupleGroup.add(coupleBase, coupleShaft);

        const coupleBarPivot = new THREE.Group();
        coupleBarPivot.position.set(0, 0.16, 0);
        coupleGroup.add(coupleBarPivot);
        const barMesh = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 0.16), woodMat);
        barMesh.castShadow = true;
        const couplePivotHub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.22, 16), brassMat);
        couplePivotHub.rotation.x = Math.PI / 2;
        coupleBarPivot.add(barMesh, couplePivotHub);

        const coupleF1 = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 0.45, 0xdc2626, 0.12, 0.07);
        const coupleF2 = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(), 0.45, 0x2563eb, 0.12, 0.07);
        coupleBarPivot.add(coupleF1, coupleF2);

        // -------- Group C: Leaning Rod against Wall --------
        const rodGroup = new THREE.Group();
        root.add(rodGroup);

        const wallMesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 1.65, 1.05),
          new THREE.MeshStandardMaterial({ color: 0xe6d6bc, roughness: 0.78, metalness: 0.04 })
        );
        wallMesh.position.set(-0.92, -0.12, 0);
        wallMesh.castShadow = true;
        wallMesh.receiveShadow = true;

        const floorMesh = new THREE.Mesh(
          new THREE.BoxGeometry(2.4, 0.1, 1.05),
          new THREE.MeshStandardMaterial({ color: 0xc2a378, roughness: 0.68, metalness: 0.05 })
        );
        floorMesh.position.set(0.18, -0.9, 0);
        floorMesh.receiveShadow = true;
        rodGroup.add(wallMesh, floorMesh);

        const rodMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.4, metalness: 0.2 });
        const rodMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 1.48, 14), rodMat);
        rodMesh.castShadow = true;
        rodGroup.add(rodMesh);

        const arrowWeight = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(), 0.42, 0xb45309, 0.11, 0.065);
        const arrowFric = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), 0.4, 0x2563eb, 0.11, 0.065);
        const arrowWallN = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 0.38, 0x7c3aed, 0.11, 0.065);
        rodGroup.add(arrowWeight, arrowFric, arrowWallN);

        let curTilt = 0;
        let slipProgress = 0;

        return {
          update: (delta, elapsed) => {
            const st = stateRef.current;
            discGroup.visible = st.mode === 'disc';
            coupleGroup.visible = st.mode === 'couple';
            rodGroup.visible = st.mode === 'rod';

            if (st.mode === 'disc') {
              const targetTilt = -THREE.MathUtils.clamp((st.fRight * st.dRight - st.fLeft * st.dLeft) * 0.08, -0.42, 0.42);
              curTilt = THREE.MathUtils.damp(curTilt, targetTilt, 8, delta);
              rotorDisc.rotation.z = curTilt;

              const xl = -st.dLeft * 1.45;
              const xr = st.dRight * 1.45;
              wLeftMesh.position.set(xl, -0.14, 0.12);
              wLeftMesh.scale.y = 0.6 + st.fLeft * 0.05;
              wRightMesh.position.set(xr, -0.14, 0.12);
              wRightMesh.scale.y = 0.6 + st.fRight * 0.05;

              f1Arrow.visible = st.showVectors;
              f2Arrow.visible = st.showVectors;
              if (st.showVectors) {
                f1Arrow.position.set(xl, -0.04, 0.15);
                f1Arrow.setLength(0.24 + st.fLeft * 0.015, 0.1, 0.06);
                f2Arrow.position.set(xr, -0.04, 0.15);
                f2Arrow.setLength(0.24 + st.fRight * 0.015, 0.1, 0.06);
              }
            } else if (st.mode === 'couple') {
              coupleBarPivot.rotation.z = Math.sin(elapsed * 1.6) * 0.28 + 0.15;
              const arm = st.dLeft * 1.5;
              coupleF1.visible = st.showVectors;
              coupleF2.visible = st.showVectors;
              if (st.showVectors) {
                const len = 0.28 + st.fLeft * 0.014;
                coupleF1.position.set(-arm, 0.06, 0.12);
                coupleF1.setLength(len, 0.1, 0.065);
                coupleF2.position.set(arm, -0.06, 0.12);
                coupleF2.setLength(len, 0.1, 0.065);
              }
            } else {
              const rad = (st.rodAngle * Math.PI) / 180;
              const slips = st.mu < 1 / (2 * Math.tan(rad));
              slipProgress = THREE.MathUtils.damp(slipProgress, slips ? 1 : 0, 4, delta);
              rodMat.color.setHex(slips ? 0xdc2626 : 0x0f766e);

              const activeRad = Math.max(0.22, rad - slipProgress * 0.35);
              const L = 1.48;
              const wallX = -0.82;
              const floorY = -0.84;
              const bx = wallX + L * Math.cos(activeRad);
              const ty = floorY + L * Math.sin(activeRad);
              const mx = (wallX + bx) / 2;
              const my = (ty + floorY) / 2;
              rodMesh.position.set(mx, my, 0);
              rodMesh.rotation.z = Math.PI / 2 - activeRad;

              arrowWeight.visible = st.showVectors;
              arrowFric.visible = st.showVectors;
              arrowWallN.visible = st.showVectors;
              if (st.showVectors) {
                arrowWeight.position.set(mx, my, 0.09);
                arrowFric.position.set(bx, floorY + 0.04, 0.09);
                arrowWallN.position.set(wallX + 0.02, ty, 0.09);
              }
            }
          },
        };
      },
    });

    return cleanup;
  }, []);

  const topText =
    mode === 'disc'
      ? Math.abs(netM) < 0.05
        ? 'CÂN BẰNG QUAY (M₁ = M₂)'
        : `ΔM = ${netM > 0 ? '+' : ''}${netM.toFixed(1)} N·m`
      : mode === 'couple'
        ? `Ngẫu lực M = ${(fLeft * dLeft * 2).toFixed(1)} N·m`
        : rodSlips
          ? 'CẢNH BÁO: THANH TRƯỢT NGÃ'
          : 'THANH ĐỨNG CÂN BẰNG';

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
        aria-label="Mô phỏng Moment lực và Cân bằng vật rắn 3D"
      />

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-xs text-[#6B4E2E]">
          Trình duyệt chưa hỗ trợ WebGL 3D.
        </div>
      )}

      <div className="pointer-events-none absolute top-2.5 left-2.5 z-10">
        <span
          className={`px-2.5 py-1 rounded-full border text-[10.5px] font-extrabold shadow-2xs ${
            (mode === 'disc' && Math.abs(netM) < 0.05) || (mode === 'rod' && !rodSlips)
              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
              : mode === 'rod' && rodSlips
                ? 'bg-rose-50 border-rose-300 text-rose-800'
                : 'bg-[#FFFDF8]/95 border-[#DFCFAF] text-[#B45309]'
          }`}
        >
          {topText}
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

      <div className="pointer-events-none absolute bottom-2 left-2.5 right-2.5 z-10 flex items-center justify-between text-[10px] font-bold text-[#7C5F3B]">
        <span className="px-2 py-0.5 rounded-full bg-[#FFFDF8]/90 border border-[#E5D5B8]">
          Kéo xoay 3D · Cuộn thu phóng
        </span>
        {mode === 'rod' ? (
          <span className="px-2 py-0.5 rounded-full bg-[#FFFDF8]/90 border border-[#E5D5B8] tabular-nums">
            μ = {mu.toFixed(2)} (cần ≥ {minMuNeeded.toFixed(2)})
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded-full bg-[#FFFDF8]/90 border border-[#E5D5B8] tabular-nums">
            M₁ = {mLeft.toFixed(1)} · M₂ = {mRight.toFixed(1)} N·m
          </span>
        )}
      </div>
    </div>
  );
}
