import { useRef } from 'react';
import * as THREE from 'three';
import {
  createContactShadowTexture,
  createLcdDisplayTexture,
} from './labTextureUtils';
import {
  ThreeLabCanvas,
  type CameraPreset,
  type ThreeSceneContext,
  type ThreeSceneController,
} from './ThreeLabCanvas';

export interface LatentFusion3DProps {
  mode: 'calorimeter' | 'two_funnels';
  powerW: number;
  tempC: number;
  meltedPct: number;
  elapsedSec: number;
  cupA: number;
  cupB: number;
  running: boolean;
}

const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'front',
    label: 'Góc chính diện',
    position: [0, 3.6, 8.2],
    target: [0, 1.55, 0],
  },
  {
    id: 'angle',
    label: 'Góc nghiêng 3D',
    position: [4.8, 3.8, 6.2],
    target: [0, 1.5, 0],
  },
  {
    id: 'top',
    label: 'Từ trên xuống',
    position: [0, 8.0, 2.2],
    target: [0, 1.2, 0],
  },
];

const _dummy = new THREE.Object3D();
const _coilIdle = new THREE.Color(0x64748b);
const _coilHot = new THREE.Color(0xf97316);

export function LatentFusion3DStage(props: LatentFusion3DProps) {
  const stateRef = useRef(props);
  stateRef.current = props;

  const setupScene = (ctx: ThreeSceneContext): ThreeSceneController => {
    const { scene, maxAnisotropy, isSoftwareGl } = ctx;

    // Benchtop
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(9.8, 0.26, 4.4),
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.55,
        metalness: 0.25,
      })
    );
    bench.position.y = -0.13;
    bench.receiveShadow = true;
    scene.add(bench);

    const shadowTex = createContactShadowTexture();
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.3,
      metalness: 0.8,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.08,
      metalness: 0.04,
      transparent: true,
      opacity: isSoftwareGl ? 0.34 : 0.28,
      depthWrite: false,
      clearcoat: 1.0,
    });
    const iceMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f7ff,
      roughness: 0.18,
      metalness: 0.02,
      transparent: true,
      opacity: 0.84,
      clearcoat: 0.85,
    });

    /* ---------------------------------------------------------------------- */
    /* MODE A GROUP: SINGLE CUTAWAY CALORIMETER WITH MELTING ICE CRYSTAL      */
    /* ---------------------------------------------------------------------- */
    const modeAGroup = new THREE.Group();
    const shadowA = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 3.0),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      })
    );
    shadowA.rotation.x = -Math.PI / 2;
    shadowA.position.set(0, 0.02, 0);
    modeAGroup.add(shadowA);

    const calOuterMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      roughness: 0.65,
      metalness: 0.06,
      side: THREE.DoubleSide,
    });
    const calWall = new THREE.Mesh(
      new THREE.CylinderGeometry(
        1.28,
        1.28,
        2.35,
        40,
        1,
        true,
        Math.PI * 0.3,
        Math.PI * 1.4
      ),
      calOuterMat
    );
    calWall.position.y = 1.22;
    calWall.castShadow = true;
    modeAGroup.add(calWall);

    const calBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.28, 1.28, 0.1, 40),
      calOuterMat
    );
    calBase.position.y = 0.05;
    modeAGroup.add(calBase);

    const innerVessel = new THREE.Mesh(
      new THREE.CylinderGeometry(1.08, 1.08, 2.22, 40, 1, true),
      glassMat
    );
    innerVessel.position.y = 1.2;
    innerVessel.renderOrder = 3;
    modeAGroup.add(innerVessel);

    // Liquid melt water (grows upward as meltedPct increases)
    const meltWaterMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.1,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    const meltWater = new THREE.Mesh(
      new THREE.CylinderGeometry(1.04, 1.04, 1.0, 36),
      meltWaterMat
    );
    meltWater.renderOrder = 2;
    modeAGroup.add(meltWater);

    // Multi-piece Ice cluster inside calorimeter
    const iceCluster = new THREE.Group();
    iceCluster.position.set(0, 0.88, 0);
    const mainIce = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.92, 0.92),
      iceMat
    );
    mainIce.rotation.set(0.22, 0.45, 0.14);
    const subIce1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.56, 0.56),
      iceMat
    );
    subIce1.position.set(0.45, -0.18, 0.24);
    subIce1.rotation.set(-0.3, 0.2, 0.4);
    const subIce2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.48, 0.48),
      iceMat
    );
    subIce2.position.set(-0.42, -0.22, -0.2);
    subIce2.rotation.set(0.4, -0.25, 0.15);
    iceCluster.add(mainIce, subIce1, subIce2);
    modeAGroup.add(iceCluster);

    // U-shaped immersion heater coil
    const coilApts = [
      new THREE.Vector3(-0.62, 2.55, -0.25),
      new THREE.Vector3(-0.62, 0.35, -0.25),
      new THREE.Vector3(-0.25, 0.22, 0.22),
      new THREE.Vector3(0.25, 0.22, 0.22),
      new THREE.Vector3(0.62, 0.35, -0.25),
      new THREE.Vector3(0.62, 2.55, -0.25),
    ];
    const coilAMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      emissive: 0x000000,
      roughness: 0.3,
      metalness: 0.78,
    });
    const coilAMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilApts), 64, 0.055, 12, false),
      coilAMat
    );
    modeAGroup.add(coilAMesh);

    // Digital Thermometer stand beside calorimeter
    const thermDisplayA = createLcdDisplayTexture(512, 256, maxAnisotropy);
    const thermHeadA = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.85, 0.18),
      darkMetalMat
    );
    thermHeadA.position.set(2.1, 2.25, 0);
    modeAGroup.add(thermHeadA);
    const thermPlaneA = new THREE.Mesh(
      new THREE.PlaneGeometry(1.32, 0.72),
      new THREE.MeshBasicMaterial({ map: thermDisplayA.texture })
    );
    thermPlaneA.position.set(2.1, 2.25, 0.095);
    modeAGroup.add(thermPlaneA);

    const thermProbe = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(1.5, 2.25, 0),
          new THREE.Vector3(0.75, 2.55, 0.25),
          new THREE.Vector3(0.55, 0.75, 0.35),
        ]),
        32,
        0.028,
        10,
        false
      ),
      darkMetalMat
    );
    modeAGroup.add(thermProbe);
    scene.add(modeAGroup);

    /* ---------------------------------------------------------------------- */
    /* MODE B GROUP: TWO FUNNELS (A WITH HEATER, B CONTROL) ON SCALES         */
    /* ---------------------------------------------------------------------- */
    const modeBGroup = new THREE.Group();

    const buildFunnelRig = (
      xPos: number,
      hasHeater: boolean,
      lcdTex: ReturnType<typeof createLcdDisplayTexture>
    ) => {
      const rig = new THREE.Group();
      rig.position.set(xPos, 0, 0);

      // Stand rod & ring clamp
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 3.85, 14),
        darkMetalMat
      );
      rod.position.set(-1.15, 1.92, -0.45);
      rig.add(rod);

      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.07, 0.08),
        darkMetalMat
      );
      arm.position.set(-0.58, 2.55, -0.22);
      rig.add(arm);

      const clampRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.52, 0.04, 10, 28),
        darkMetalMat
      );
      clampRing.rotation.x = Math.PI / 2;
      clampRing.position.set(0, 2.55, 0);
      rig.add(clampRing);

      // Glass conical funnel via LatheGeometry
      const funnelPts = [
        new THREE.Vector2(0.09, 1.72),
        new THREE.Vector2(0.09, 2.15),
        new THREE.Vector2(0.86, 3.25),
        new THREE.Vector2(0.9, 3.25),
      ];
      const funnel = new THREE.Mesh(
        new THREE.LatheGeometry(funnelPts, 36),
        glassMat
      );
      funnel.renderOrder = 3;
      rig.add(funnel);

      // Ice cubes inside funnel
      const cubes = [
        [-0.22, 2.75, 0.1],
        [0.24, 2.8, -0.08],
        [0, 2.45, 0.04],
        [0.08, 2.98, 0.14],
      ];
      cubes.forEach(([cx, cy, cz], idx) => {
        const cube = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.3, 0.32),
          iceMat
        );
        cube.position.set(cx, cy, cz);
        cube.rotation.set(idx * 0.4, idx * 0.6, idx * 0.25);
        rig.add(cube);
      });

      // Electronic Scale (bottom)
      const scale = new THREE.Mesh(
        new THREE.BoxGeometry(1.85, 0.3, 1.55),
        new THREE.MeshStandardMaterial({
          color: 0x334155,
          roughness: 0.35,
          metalness: 0.65,
        })
      );
      scale.position.y = 0.15;
      scale.castShadow = true;
      rig.add(scale);

      const scaleScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(1.38, 0.24),
        new THREE.MeshBasicMaterial({ map: lcdTex.texture })
      );
      scaleScreen.position.set(0, 0.16, 0.782);
      rig.add(scaleScreen);

      // Beaker on scale
      const beaker = new THREE.Mesh(
        new THREE.CylinderGeometry(0.64, 0.64, 1.15, 32, 1, true),
        glassMat
      );
      beaker.position.y = 0.9;
      beaker.renderOrder = 3;
      rig.add(beaker);

      const waterMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.61, 0.61, 1.0, 28),
        meltWaterMat
      );
      waterMesh.renderOrder = 2;
      rig.add(waterMesh);

      // Falling droplet
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 12, 12),
        new THREE.MeshStandardMaterial({
          color: hasHeater ? 0x38bdf8 : 0x94a3b8,
          roughness: 0.1,
        })
      );
      drop.position.set(0, 1.5, 0);
      rig.add(drop);

      let heaterMesh: THREE.Mesh | null = null;
      let heaterMat: THREE.MeshStandardMaterial | null = null;
      if (hasHeater) {
        heaterMat = new THREE.MeshStandardMaterial({
          color: 0x64748b,
          emissive: 0x000000,
          roughness: 0.3,
          metalness: 0.75,
        });
        heaterMesh = new THREE.Mesh(
          new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3([
              new THREE.Vector3(-0.2, 3.6, 0),
              new THREE.Vector3(-0.2, 2.55, 0),
              new THREE.Vector3(0.2, 2.55, 0),
              new THREE.Vector3(0.2, 3.6, 0),
            ]),
            40,
            0.042,
            10,
            false
          ),
          heaterMat
        );
        rig.add(heaterMesh);
      }

      return { rig, waterMesh, drop, heaterMat };
    };

    const lcdA = createLcdDisplayTexture(512, 256, maxAnisotropy);
    const lcdB = createLcdDisplayTexture(512, 256, maxAnisotropy);
    const funnelA = buildFunnelRig(-2.15, true, lcdA);
    const funnelB = buildFunnelRig(2.15, false, lcdB);
    modeBGroup.add(funnelA.rig, funnelB.rig);
    scene.add(modeBGroup);

    // Subtle rising bubbles in Mode A when water exists & heating
    const bubbles = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.032, 8, 8),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.65,
      }),
      18
    );
    bubbles.frustumCulled = false;
    modeAGroup.add(bubbles);

    let lastHudKey = '';
    let smoothMeltH = 0.25;
    let smoothIceScale = 1.0;

    return {
      update(deltaSec, elapsedSec) {
        const st = stateRef.current;
        const isCalo = st.mode === 'calorimeter';
        modeAGroup.visible = isCalo;
        modeBGroup.visible = !isCalo;

        const glow = st.running ? Math.min(1, st.powerW / 45) : 0;

        if (isCalo) {
          coilAMat.color.copy(_coilIdle).lerp(_coilHot, glow);
          coilAMat.emissive.copy(_coilHot);
          coilAMat.emissiveIntensity = glow * 1.4;

          const targetMeltH = THREE.MathUtils.clamp(
            0.18 + (st.meltedPct / 100) * 1.38,
            0.18,
            1.56
          );
          smoothMeltH = THREE.MathUtils.damp(
            smoothMeltH,
            targetMeltH,
            7,
            deltaSec
          );
          meltWater.scale.y = smoothMeltH;
          meltWater.position.y = 0.11 + smoothMeltH * 0.5;

          const targetIce =
            st.meltedPct >= 99.5
              ? 0.001
              : Math.max(0.16, 1 - (st.meltedPct / 100) * 0.88);
          smoothIceScale = THREE.MathUtils.damp(
            smoothIceScale,
            targetIce,
            7,
            deltaSec
          );
          iceCluster.visible = st.meltedPct < 99.8;
          iceCluster.scale.setScalar(smoothIceScale);
          iceCluster.position.y =
            0.35 + Math.max(0.2, smoothMeltH * 0.68) + Math.sin(elapsedSec * 1.6) * 0.02;
          iceCluster.rotation.y += deltaSec * 0.12;

          bubbles.visible = st.running && st.meltedPct > 4;
          if (bubbles.visible) {
            for (let i = 0; i < 18; i++) {
              const p = ((i * 0.13 + elapsedSec * 0.45) % 1);
              _dummy.position.set(
                Math.cos(i * 1.9 + elapsedSec) * 0.55,
                0.22 + p * (smoothMeltH - 0.12),
                Math.sin(i * 1.9 + elapsedSec) * 0.55
              );
              _dummy.scale.setScalar(0.75);
              _dummy.updateMatrix();
              bubbles.setMatrixAt(i, _dummy.matrix);
            }
            bubbles.instanceMatrix.needsUpdate = true;
          }
        } else {
          if (funnelA.heaterMat) {
            funnelA.heaterMat.color.copy(_coilIdle).lerp(_coilHot, glow);
            funnelA.heaterMat.emissive.copy(_coilHot);
            funnelA.heaterMat.emissiveIntensity = glow * 1.45;
          }

          const hA = THREE.MathUtils.clamp(0.05 + (st.cupA / 95) * 0.95, 0.05, 1.0);
          const hB = THREE.MathUtils.clamp(0.05 + (st.cupB / 95) * 0.95, 0.05, 1.0);
          funnelA.waterMesh.scale.y = hA;
          funnelA.waterMesh.position.y = 0.34 + hA * 0.5;
          funnelB.waterMesh.scale.y = hB;
          funnelB.waterMesh.position.y = 0.34 + hB * 0.5;

          funnelA.drop.visible = st.running;
          funnelB.drop.visible = st.running;
          if (st.running) {
            const pA = (elapsedSec * 2.2) % 1;
            const pB = (elapsedSec * 0.75) % 1;
            funnelA.drop.position.y = 1.72 - pA * 1.15;
            funnelB.drop.position.y = 1.72 - pB * 1.15;
          }
        }

        const hudKey = `${st.mode}|${st.tempC.toFixed(1)}|${st.meltedPct.toFixed(
          0
        )}|${st.cupA.toFixed(1)}|${st.cupB.toFixed(1)}`;
        if (hudKey !== lastHudKey) {
          lastHudKey = hudKey;
          thermDisplayA.update({
            header: 'NHIỆT ĐỘ TRONG BÌNH',
            primary: `${st.tempC.toFixed(1)} °C`,
            secondary: `Tan: ${st.meltedPct.toFixed(0)}%`,
            primaryColor: st.tempC <= 0.1 ? '#38bdf8' : '#fb7185',
          });
          lcdA.update({
            header: 'CỐC A (CÓ ĐUN)',
            primary: `m1 = ${st.cupA.toFixed(1)} g`,
            primaryColor: '#34d399',
          });
          lcdB.update({
            header: 'CỐC B (ĐỐI CHỨNG)',
            primary: `m2 = ${st.cupB.toFixed(1)} g`,
            primaryColor: '#fbbf24',
          });
        }
      },
      dispose() {
        thermDisplayA.dispose();
        lcdA.dispose();
        lcdB.dispose();
        shadowTex.dispose();
      },
    };
  };

  return (
    <ThreeLabCanvas
      title="Mô phỏng 3D: Đo nhiệt nóng chảy riêng của nước đá"
      legendItems={
        props.mode === 'calorimeter'
          ? [
              { colorClass: 'bg-sky-200', label: 'Khối nước đá đang tan (0 °C)' },
              { colorClass: 'bg-sky-400', label: 'Nước lỏng tạo thành' },
              { colorClass: 'bg-orange-500', label: 'Dây điện trở đun (P)' },
            ]
          : [
              { colorClass: 'bg-orange-500', label: 'Phễu A: Có dây đun + môi trường' },
              { colorClass: 'bg-slate-400', label: 'Phễu B: Đối chứng (chỉ môi trường)' },
              { colorClass: 'bg-emerald-400', label: 'Cân điện tử đo m₁, m₂' },
            ]
      }
      readoutLabel={
        props.mode === 'calorimeter'
          ? 'Nhiệt độ & Tỉ lệ tan'
          : 'Khối lượng chênh lệch (m₁ − m₂)'
      }
      readoutValue={
        props.mode === 'calorimeter'
          ? `${props.tempC.toFixed(1)} °C · ${props.meltedPct.toFixed(0)}%`
          : `${(props.cupA - props.cupB).toFixed(2)} g`
      }
      readoutSubtext={`t = ${Math.round(props.elapsedSec)} s · P = ${props.powerW} W`}
      readoutAccentClass="text-sky-400"
      cameraPresets={CAMERA_PRESETS}
      initialCamera={{
        position: CAMERA_PRESETS[0].position,
        target: CAMERA_PRESETS[0].target,
      }}
      setupScene={setupScene}
    />
  );
}
