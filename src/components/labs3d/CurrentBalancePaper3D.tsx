import { RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createLcdDisplayTexture } from './labTextureUtils';
import { mountPaper3DStage } from './paper3dUtils';

export type ForceTargetView = 'wire' | 'magnet';

interface CurrentBalancePaper3DProps {
  magnetOn: boolean;
  currentOn: boolean;
  reversedI: boolean;
  currentA: number;
  fieldT: number;
  forceTarget: ForceTargetView;
  showVectorLegend: boolean;
}

const DEFAULT_CAM_POS: [number, number, number] = [2.95, 2.35, 3.65];
const DEFAULT_CAM_TARGET: [number, number, number] = [0, 0.12, 0];

function createPoleBadgeTexture(letter: 'N' | 'S', bg: string, maxAnisotropy: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 112, 112);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 72px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, 64, 66);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function CurrentBalancePaper3D({
  magnetOn,
  currentOn,
  reversedI,
  currentA,
  fieldT,
  forceTarget,
  showVectorLegend,
}: CurrentBalancePaper3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const camRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const [webglError, setWebglError] = useState(false);

  const stateRef = useRef({
    magnetOn,
    currentOn,
    reversedI,
    currentA,
    fieldT,
    forceTarget,
    showVectorLegend,
  });
  stateRef.current = {
    magnetOn,
    currentOn,
    reversedI,
    currentA,
    fieldT,
    forceTarget,
    showVectorLegend,
  };

  // Live physics telemetry (for always-visible digital balance readout)
  const wireLengthM = 0.1; // 10 cm conductor inside uniform gap
  const baseMagnetMassG = magnetOn ? 120.0 : 0.0;
  const magneticForceN = magnetOn && currentOn ? currentA * fieldT * wireLengthM : 0;
  const magneticForceMN = magneticForceN * 1000;
  // With B from -X (N) -> +X (S):
  // If I (+) flows along +Z: F_wire = I*l x B -> +Y (upward on wire) => reaction on magnet is -Y (downward) => scale increases (+Δm)
  // If I (-) flows along -Z: F_wire -> -Y (downward on wire) => reaction on magnet is +Y (upward) => scale decreases (-Δm)
  const wireForceSign = reversedI ? -1 : 1; // +1 = UP on wire, -1 = DOWN on wire
  const magnetReactionSign = -wireForceSign; // -1 = DOWN on magnet (+mass), +1 = UP on magnet (-mass)
  const deltaMassG = magnetOn && currentOn ? ((magneticForceN / 9.8) * 1000) * (-magnetReactionSign) : 0;
  const scaleReadingG = Math.max(0, baseMagnetMassG + deltaMassG);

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
      contactSize: 4.4,
      onWebglError: () => setWebglError(true),
      onReady: (cam, ctrl) => {
        camRef.current = cam;
        controlsRef.current = ctrl;
      },
      setup: ({ scene, maxAnisotropy }) => {
        const root = new THREE.Group();
        scene.add(root);

        // 1. Electronic Digital Scale Base (multi-part)
        const scaleGroup = new THREE.Group();
        scaleGroup.position.set(0, -0.76, 0);
        root.add(scaleGroup);

        const bodyMat = new THREE.MeshStandardMaterial({
          color: 0x334155,
          roughness: 0.48,
          metalness: 0.35,
        });
        const scaleBody = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.34, 1.75), bodyMat);
        scaleBody.castShadow = true;
        scaleBody.receiveShadow = true;
        scaleGroup.add(scaleBody);

        // Angled front bezel with crisp LCD readout
        const bezelMesh = new THREE.Mesh(
          new THREE.BoxGeometry(1.38, 0.24, 0.14),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.5 })
        );
        bezelMesh.position.set(0, -0.02, 0.88);
        bezelMesh.rotation.x = -0.32;
        scaleGroup.add(bezelMesh);

        const lcd = createLcdDisplayTexture(512, 224, maxAnisotropy);
        const lcdMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(1.22, 0.19),
          new THREE.MeshBasicMaterial({ map: lcd.texture })
        );
        lcdMesh.position.set(0, 0, 0.075);
        bezelMesh.add(lcdMesh);

        // Weighing Pan Assembly (moves subtly along Y with magnetic reaction force)
        const panGroup = new THREE.Group();
        panGroup.position.set(0, 0.22, -0.06);
        scaleGroup.add(panGroup);

        const panCollar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.32, 0.08, 20),
          new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.7 })
        );
        panGroup.add(panCollar);

        const panPlate = new THREE.Mesh(
          new THREE.BoxGeometry(1.55, 0.05, 1.18),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.26, metalness: 0.78 })
        );
        panPlate.position.y = 0.05;
        panPlate.castShadow = true;
        panPlate.receiveShadow = true;
        panGroup.add(panPlate);

        // 2. U-Magnet Assembly (mounted on scale pan)
        const magnetGroup = new THREE.Group();
        magnetGroup.position.set(0, 0.08, 0);
        panGroup.add(magnetGroup);

        const yokeMat = new THREE.MeshStandardMaterial({
          color: 0x475569,
          roughness: 0.32,
          metalness: 0.72,
        });
        const northMat = new THREE.MeshStandardMaterial({
          color: 0xdc2626,
          roughness: 0.36,
          metalness: 0.28,
        });
        const southMat = new THREE.MeshStandardMaterial({
          color: 0x2563eb,
          roughness: 0.36,
          metalness: 0.28,
        });

        const yoke = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.14, 0.62), yokeMat);
        yoke.position.y = 0.07;
        yoke.castShadow = true;
        magnetGroup.add(yoke);

        const northArm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 0.62), northMat);
        northArm.position.set(-0.46, 0.51, 0);
        northArm.castShadow = true;
        magnetGroup.add(northArm);

        const southArm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 0.62), southMat);
        southArm.position.set(0.46, 0.51, 0);
        southArm.castShadow = true;
        magnetGroup.add(southArm);

        const texN = createPoleBadgeTexture('N', '#b91c1c', maxAnisotropy);
        const texS = createPoleBadgeTexture('S', '#1d4ed8', maxAnisotropy);
        const badgeGeo = new THREE.PlaneGeometry(0.2, 0.2);
        const badgeN = new THREE.Mesh(badgeGeo, new THREE.MeshBasicMaterial({ map: texN }));
        badgeN.position.set(-0.46, 0.72, 0.315);
        magnetGroup.add(badgeN);
        const badgeS = new THREE.Mesh(badgeGeo, new THREE.MeshBasicMaterial({ map: texS }));
        badgeS.position.set(0.46, 0.72, 0.315);
        magnetGroup.add(badgeS);

        // 3. Magnetic Field Lines: strictly exiting North (-X) and entering South (+X)
        const fieldLinesGroup = new THREE.Group();
        fieldLinesGroup.position.set(0, 0.58, 0);
        magnetGroup.add(fieldLinesGroup);

        const fieldLineMat = new THREE.MeshStandardMaterial({
          color: 0x7c3aed,
          emissive: 0x5b21b6,
          emissiveIntensity: 0.28,
          roughness: 0.35,
          metalness: 0.25,
          transparent: true,
          opacity: 0.88,
        });
        const fieldConeGeo = new THREE.ConeGeometry(0.036, 0.11, 12);
        fieldConeGeo.rotateZ(-Math.PI / 2); // Point along +X (from N to S)

        const lineOffsets: Array<[number, number, number]> = [
          [0, 0, 0],
          [0.14, 0, 0.04],
          [-0.14, 0, -0.04],
          [0.08, -0.18, 0.03],
          [-0.08, 0.18, 0.03],
        ];
        lineOffsets.forEach(([dy, dz, curveBow]) => {
          const curve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(-0.33, dy, dz),
            new THREE.Vector3(0, dy + curveBow, dz),
            new THREE.Vector3(0.33, dy, dz)
          );
          const tubeGeo = new THREE.TubeGeometry(curve, 16, 0.011, 8, false);
          const tube = new THREE.Mesh(tubeGeo, fieldLineMat);
          const cone = new THREE.Mesh(fieldConeGeo, fieldLineMat);
          cone.position.set(0.18, dy + curveBow * 0.5, dz);
          fieldLinesGroup.add(tube, cone);
        });

        // 4. Independent Conductor Support Frame & Horizontal Copper Wire (along Z)
        const standGroup = new THREE.Group();
        root.add(standGroup);

        const postMat = new THREE.MeshStandardMaterial({
          color: 0x92400e,
          roughness: 0.52,
          metalness: 0.25,
        });
        const clampMat = new THREE.MeshStandardMaterial({
          color: 0xd4a455,
          roughness: 0.25,
          metalness: 0.85,
        });

        const wireY = 0.12;
        [-1.12, 1.12].forEach((zPos) => {
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.08, 16), postMat);
          base.position.set(0, -0.9, zPos);
          base.castShadow = true;
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 1.14, 12), postMat);
          post.position.set(0, -0.32, zPos);
          post.castShadow = true;
          const clamp = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 14), clampMat);
          clamp.position.set(0, wireY, zPos);
          standGroup.add(base, post, clamp);
        });

        const wireMat = new THREE.MeshStandardMaterial({
          color: 0xd97706,
          roughness: 0.24,
          metalness: 0.86,
          emissive: 0x92400e,
          emissiveIntensity: 0.15,
        });
        const copperWire = new THREE.Mesh(
          new THREE.CylinderGeometry(0.032, 0.032, 2.24, 16),
          wireMat
        );
        copperWire.rotation.x = Math.PI / 2;
        copperWire.position.set(0, wireY, 0);
        copperWire.castShadow = true;
        standGroup.add(copperWire);

        // Moving current tracer beads along wire
        const beadGeo = new THREE.SphereGeometry(0.048, 12, 12);
        const beadMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        const beads: THREE.Mesh[] = Array.from({ length: 5 }, () => {
          const b = new THREE.Mesh(beadGeo, beadMat);
          b.position.set(0, wireY, 0);
          standGroup.add(b);
          return b;
        });

        // Current Direction Arrow alongside the wire
        const currentArrow = new THREE.ArrowHelper(
          new THREE.Vector3(0, 0, 1),
          new THREE.Vector3(-0.12, wireY + 0.08, -0.3),
          0.6,
          0xd97706,
          0.14,
          0.08
        );
        standGroup.add(currentArrow);

        // 5. Electromagnetic Force Arrow (on wire OR reaction force on magnet)
        const forceArrow = new THREE.ArrowHelper(
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3(0, wireY, 0),
          0.55,
          0x059669,
          0.16,
          0.09
        );
        root.add(forceArrow);

        let lastDisplayKey = '';
        let panDeflectY = 0;
        let magnetLiftOffset = 0;

        return {
          update: (delta, elapsed) => {
            const st = stateRef.current;
            const forceMagN = st.magnetOn && st.currentOn ? st.currentA * st.fieldT * 0.1 : 0;
            const wSign = st.reversedI ? -1 : 1;
            const mReactionSign = -wSign;
            const dMass = st.magnetOn && st.currentOn ? (forceMagN / 9.8) * 1000 * (-mReactionSign) : 0;
            const readingG = Math.max(0, (st.magnetOn ? 120.0 : 0.0) + dMass);

            // Smoothly update LCD readout only when value changes
            const key = `${st.magnetOn}_${st.currentOn}_${readingG.toFixed(2)}_${forceMagN.toFixed(3)}`;
            if (key !== lastDisplayKey) {
              lastDisplayKey = key;
              lcd.update({
                header: st.magnetOn ? 'CÂN ĐIỆN TỬ · NAM CHÂM BẬT' : 'CÂN ĐIỆN TỬ · NAM CHÂM TẮT',
                primary: `${readingG.toFixed(2)} g`,
                secondary: st.magnetOn && st.currentOn
                  ? `F = ${(forceMagN * 1000).toFixed(1)} mN`
                  : 'F = 0.0 mN',
                bgColor: '#091426',
                borderColor: st.magnetOn && st.currentOn ? '#10b981' : '#334155',
                primaryColor: st.magnetOn ? '#4ade80' : '#94a3b8',
              });
            }

            // Smooth magnet visibility / placement
            const targetLift = st.magnetOn ? 0 : 0.55;
            magnetLiftOffset = THREE.MathUtils.damp(magnetLiftOffset, targetLift, 9, delta);
            magnetGroup.position.y = 0.08 + magnetLiftOffset;
            magnetGroup.visible = magnetLiftOffset < 0.5;
            fieldLinesGroup.visible = st.magnetOn;

            // Smooth scale pan deflection under magnetic reaction force
            const targetDeflect = st.magnetOn && st.currentOn
              ? THREE.MathUtils.clamp(mReactionSign * forceMagN * 0.28, -0.055, 0.055)
              : 0;
            panDeflectY = THREE.MathUtils.damp(panDeflectY, targetDeflect, 8, delta);
            panGroup.position.y = 0.22 + panDeflectY;

            // Animate current tracer beads & wire glow
            wireMat.emissiveIntensity = st.currentOn ? 0.35 + (st.currentA / 5) * 0.25 : 0.05;
            currentArrow.visible = st.currentOn;
            if (st.currentOn) {
              const dirZ = st.reversedI ? -1 : 1;
              currentArrow.setDirection(new THREE.Vector3(0, 0, dirZ));
              currentArrow.position.set(-0.14, wireY + 0.09, -0.32 * dirZ);
              currentArrow.setLength(0.64, 0.14, 0.08);
            }
            beads.forEach((b, i) => {
              b.visible = st.currentOn;
              if (!st.currentOn) return;
              const speed = (0.45 + st.currentA * 0.18) * (st.reversedI ? -1 : 1);
              const u = (((elapsed * speed + i / beads.length) % 1) + 1) % 1;
              b.position.z = -1.0 + u * 2.0;
            });

            // Position 3D Force Arrow on either wire OR magnet
            const showF = st.magnetOn && st.currentOn && forceMagN > 0.0005;
            forceArrow.visible = showF;
            if (showF) {
              const arrowLen = THREE.MathUtils.clamp(0.28 + forceMagN * 1.4, 0.28, 0.72);
              if (st.forceTarget === 'wire') {
                forceArrow.position.set(0, wireY, 0);
                forceArrow.setDirection(new THREE.Vector3(0, wSign, 0));
                forceArrow.setLength(arrowLen, 0.14, 0.085);
                forceArrow.setColor(0x059669);
              } else {
                forceArrow.position.set(0, -0.18 + panDeflectY, 0);
                forceArrow.setDirection(new THREE.Vector3(0, mReactionSign, 0));
                forceArrow.setLength(arrowLen, 0.14, 0.085);
                forceArrow.setColor(0xe11d48);
              }
            }
          },
          dispose: () => {
            lcd.dispose();
            texN.dispose();
            texS.dispose();
          },
        };
      },
    });

    return cleanup;
  }, []);

  const wireDirLabel = reversedI ? 'Ra sau (−Z)' : 'Ra trước (+Z)';
  const forceDirectionText = !magnetOn || !currentOn
    ? 'F = 0 mN'
    : forceTarget === 'wire'
      ? `F_dây ${wireForceSign > 0 ? 'hướng lên ↑' : 'hướng xuống ↓'}`
      : `F_nam châm ${magnetReactionSign < 0 ? 'đè xuống ↓ (+Δm)' : 'nâng lên ↑ (−Δm)'}`;

  return (
    <div
      className="relative w-full h-[270px] sm:h-[295px] rounded-2xl overflow-hidden border border-[#E2D0B1] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_12px_26px_-14px_rgba(92,59,23,0.34)]"
      style={{
        background:
          'radial-gradient(ellipse at 50% 25%, #FFFDF8 0%, #F7EFE0 58%, #EEDEC3 100%)',
      }}
    >
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label="Mô phỏng Cân dòng điện 3D"
      />

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-xs text-[#6B4E2E]">
          Trình duyệt chưa hỗ trợ WebGL 3D. Vui lòng kiểm tra số liệu cân bên dưới.
        </div>
      )}

      {/* Always-visible Crisp Digital Balance Readout (corner away from center vectors) */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 z-10 flex flex-col gap-1">
        <div className="px-3 py-1.5 rounded-xl bg-[#0F172A] border border-emerald-400/50 shadow-sm text-left">
          <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
            Số chỉ cân điện tử
          </div>
          <div className="text-base sm:text-lg font-extrabold font-mono text-emerald-400 tabular-nums leading-tight">
            {scaleReadingG.toFixed(2)} g
          </div>
          <div className="text-[10px] font-bold text-slate-200 tabular-nums">
            F = {magneticForceMN.toFixed(1)} mN · Δm = {deltaMassG >= 0 ? '+' : ''}
            {deltaMassG.toFixed(2)} g
          </div>
        </div>
      </div>

      {/* Camera Reset */}
      <button
        type="button"
        onClick={handleResetView}
        title="Đặt lại góc nhìn 3D"
        aria-label="Đặt lại góc nhìn 3D"
        className="absolute top-2.5 right-2.5 z-10 p-1.5 rounded-full bg-[#FFFDF8]/95 border border-[#DFCFAF] text-[#6B4E2E] hover:bg-white hover:text-[#3E240D] shadow-2xs cursor-pointer transition-colors"
      >
        <RotateCcw className="w-3.5 h-3.5" />
      </button>

      {/* Optional Vector Legend Card (bright box away from arrows, shown only when toggled) */}
      {showVectorLegend && (
        <div className="pointer-events-none absolute top-12 right-2.5 z-10 max-w-[185px] rounded-xl bg-[#FFFDF8]/95 border border-[#DFCFAF] px-2.5 py-2 shadow-sm text-[10px] space-y-1 text-[#4A2611]">
          <div className="font-extrabold uppercase tracking-wider text-[#8B5A2B]">
            Chú thích vectơ
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#7C3AED] shrink-0" />
            <span>
              <strong>B</strong>: Ra Bắc (N) → Vào Nam (S)
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D97706] shrink-0" />
            <span>
              <strong>I</strong>: {currentOn ? wireDirLabel : 'Đang ngắt'}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                forceTarget === 'wire' ? 'bg-[#059669]' : 'bg-[#E11D48]'
              }`}
            />
            <span>{forceDirectionText}</span>
          </div>
        </div>
      )}

      {/* Bright Bottom Callout Pills */}
      <div className="pointer-events-none absolute bottom-2 left-2.5 right-2.5 z-10 flex flex-wrap items-center justify-between gap-1.5 text-[10px] font-bold">
        <span className="px-2 py-0.5 rounded-full bg-[#FFFDF8]/95 border border-[#E2D0B1] text-[#5B3A1B]">
          Đường sức: N → S · Kéo xoay 3D
        </span>
        <span className="px-2 py-0.5 rounded-full bg-[#FFFDF8]/95 border border-[#E2D0B1] text-[#0F766E]">
          {forceDirectionText}
        </span>
      </div>
    </div>
  );
}
