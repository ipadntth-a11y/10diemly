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

export interface LatentVapor3DProps {
  powerW: number;
  initMassG: number;
  massG: number;
  elapsedSec: number;
  running: boolean;
  efficiencyPct: number;
}

const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'front',
    label: 'Góc chính diện',
    position: [0.4, 3.3, 7.6],
    target: [0, 1.5, 0],
  },
  {
    id: 'beaker',
    label: 'Cận cảnh Cốc đun sôi',
    position: [2.4, 2.8, 4.2],
    target: [0, 1.55, 0],
  },
  {
    id: 'top',
    label: 'Mặt thoáng bay hơi',
    position: [0.1, 6.8, 2.0],
    target: [0, 1.4, 0],
  },
];

const _dummy = new THREE.Object3D();
const _coilIdle = new THREE.Color(0x475569);
const _coilHot = new THREE.Color(0xf97316);

export function LatentVapor3DStage(props: LatentVapor3DProps) {
  const stateRef = useRef(props);
  stateRef.current = props;

  const setupScene = (ctx: ThreeSceneContext): ThreeSceneController => {
    const { scene, maxAnisotropy, isSoftwareGl } = ctx;

    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(8.8, 0.26, 4.2),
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
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 3.2),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    scene.add(shadow);

    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.35,
      metalness: 0.78,
    });

    // 1. Electronic Scale
    const scaleBase = new THREE.Mesh(
      new THREE.BoxGeometry(3.1, 0.44, 2.5),
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.3,
        metalness: 0.68,
      })
    );
    scaleBase.position.y = 0.22;
    scaleBase.castShadow = true;
    scene.add(scaleBase);

    const scalePlatter = new THREE.Mesh(
      new THREE.CylinderGeometry(1.22, 1.26, 0.08, 40),
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.2,
        metalness: 0.85,
      })
    );
    scalePlatter.position.set(0, 0.48, -0.08);
    scene.add(scalePlatter);

    const scaleLcd = createLcdDisplayTexture(512, 256, maxAnisotropy);
    const scaleScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 0.34),
      new THREE.MeshBasicMaterial({ map: scaleLcd.texture })
    );
    scaleScreen.position.set(0, 0.23, 1.258);
    scene.add(scaleScreen);

    // 2. Open Borosilicate Beaker via LatheGeometry
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.08,
      metalness: 0.03,
      transparent: true,
      opacity: isSoftwareGl ? 0.36 : 0.28,
      depthWrite: false,
      clearcoat: 1.0,
    });
    const beakerPts = [
      new THREE.Vector2(0, 0.54),
      new THREE.Vector2(1.06, 0.54),
      new THREE.Vector2(1.06, 2.65),
      new THREE.Vector2(1.16, 2.75),
    ];
    const beaker = new THREE.Mesh(
      new THREE.LatheGeometry(beakerPts, 42),
      glassMat
    );
    beaker.position.z = -0.08;
    beaker.renderOrder = 3;
    scene.add(beaker);

    // Boiling water column inside beaker
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      roughness: 0.14,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    });
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(1.02, 1.02, 1.0, 38),
      waterMat
    );
    water.position.z = -0.08;
    water.renderOrder = 2;
    scene.add(water);

    // Submerged helical immersion heater
    const coilPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 80; i++) {
      const t = i / 80;
      const ang = t * Math.PI * 2 * 4;
      coilPts.push(
        new THREE.Vector3(
          Math.cos(ang) * 0.42,
          0.74 + t * 0.65,
          -0.08 + Math.sin(ang) * 0.42
        )
      );
    }
    const coilMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      emissive: 0x000000,
      roughness: 0.3,
      metalness: 0.78,
    });
    const coil = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 100, 0.055, 10, false),
      coilMat
    );
    scene.add(coil);

    // Overhead support arm + Digital thermometer 100°C
    const standRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 3.6, 14),
      darkMetalMat
    );
    standRod.position.set(-1.95, 1.8, -0.35);
    scene.add(standRod);

    const standArm = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.08, 0.1),
      darkMetalMat
    );
    standArm.position.set(-0.95, 3.25, -0.2);
    scene.add(standArm);

    const thermLcd = createLcdDisplayTexture(512, 256, maxAnisotropy);
    const thermBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.72, 0.16),
      darkMetalMat
    );
    thermBox.position.set(1.9, 2.55, 0.25);
    scene.add(thermBox);
    const thermScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.22, 0.6),
      new THREE.MeshBasicMaterial({ map: thermLcd.texture })
    );
    thermScreen.position.set(1.9, 2.55, 0.335);
    scene.add(thermScreen);

    // Nucleate boiling bubbles (InstancedMesh)
    const BUBBLE_COUNT = 34;
    const bubbles = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.045, 10, 10),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.1,
        transparent: true,
        opacity: 0.85,
      }),
      BUBBLE_COUNT
    );
    bubbles.frustumCulled = false;
    const bubbleSeeds = Array.from({ length: BUBBLE_COUNT }, (_, i) => ({
      angle: i * 2.399,
      radius: 0.12 + (i % 6) * 0.13,
      phase: (i * 0.11) % 1,
      speed: 0.6 + (i % 5) * 0.18,
    }));
    scene.add(bubbles);

    // Volumetric rising steam plume (InstancedMesh)
    const STEAM_COUNT = 28;
    const steamMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.9,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    const steam = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.18, 12, 12),
      steamMat,
      STEAM_COUNT
    );
    steam.frustumCulled = false;
    steam.renderOrder = 4;
    const steamSeeds = Array.from({ length: STEAM_COUNT }, (_, i) => ({
      angle: i * 1.9,
      radius: 0.08 + (i % 5) * 0.14,
      phase: (i / STEAM_COUNT) % 1,
      speed: 0.32 + (i % 4) * 0.06,
    }));
    scene.add(steam);

    const boilerLight = new THREE.PointLight(0xf97316, 0, 4.2, 2);
    boilerLight.position.set(0, 1.05, 0);
    scene.add(boilerLight);

    let smoothWaterH = 1.6;
    let lastHudKey = '';

    return {
      update(deltaSec, elapsedSec) {
        const st = stateRef.current;
        const glow = st.running ? Math.min(1, st.powerW / 650) : 0;

        coilMat.color.copy(_coilIdle).lerp(_coilHot, glow);
        coilMat.emissive.copy(_coilHot);
        coilMat.emissiveIntensity = glow * 1.5;
        boilerLight.intensity = glow * 2.4;

        const targetH = THREE.MathUtils.clamp(
          0.25 + (st.massG / Math.max(100, st.initMassG)) * 1.65,
          0.25,
          1.92
        );
        smoothWaterH = THREE.MathUtils.damp(smoothWaterH, targetH, 8, deltaSec);
        water.scale.y = smoothWaterH;
        water.position.y = 0.56 + smoothWaterH * 0.5;

        bubbles.visible = st.running;
        steam.visible = st.running;

        if (st.running) {
          const boilRate = 0.65 + (st.powerW / 1000) * 1.1;
          for (let i = 0; i < BUBBLE_COUNT; i++) {
            const b = bubbleSeeds[i];
            const p = (b.phase + elapsedSec * b.speed * boilRate) % 1;
            const y = 0.64 + p * Math.max(0.15, smoothWaterH - 0.14);
            _dummy.position.set(
              Math.cos(b.angle + elapsedSec * 0.5) * b.radius,
              y,
              -0.08 + Math.sin(b.angle + elapsedSec * 0.5) * b.radius
            );
            _dummy.scale.setScalar(0.55 + p * 0.65);
            _dummy.updateMatrix();
            bubbles.setMatrixAt(i, _dummy.matrix);
          }
          bubbles.instanceMatrix.needsUpdate = true;

          const surfaceY = 0.56 + smoothWaterH;
          for (let i = 0; i < STEAM_COUNT; i++) {
            const s = steamSeeds[i];
            const p = (s.phase + elapsedSec * s.speed) % 1;
            const y = surfaceY + p * 2.65;
            const r = s.radius + p * 0.45;
            _dummy.position.set(
              Math.cos(s.angle + elapsedSec * 0.35) * r,
              y,
              -0.08 + Math.sin(s.angle + elapsedSec * 0.35) * r
            );
            const scale = Math.sin(p * Math.PI) * (0.7 + p * 1.1);
            _dummy.scale.setScalar(Math.max(0.01, scale));
            _dummy.updateMatrix();
            steam.setMatrixAt(i, _dummy.matrix);
          }
          steam.instanceMatrix.needsUpdate = true;
        }

        const hudKey = `${st.massG.toFixed(1)}|${Math.round(st.elapsedSec)}|${
          st.running ? st.powerW : 0
        }`;
        if (hudKey !== lastHudKey) {
          lastHudKey = hudKey;
          scaleLcd.update({
            header: 'CÂN ĐIỆN TỬ (m)',
            primary: `${st.massG.toFixed(1)} g`,
            primaryColor: '#34d399',
          });
          thermLcd.update({
            header: 'ĐANG SÔI ĐẲNG NHIỆT',
            primary: '100.0 °C',
            secondary: `P = ${st.running ? st.powerW : 0} W · H=${st.efficiencyPct}%`,
            primaryColor: '#fb7185',
          });
        }
      },
      dispose() {
        scaleLcd.dispose();
        thermLcd.dispose();
        shadowTex.dispose();
      },
    };
  };

  return (
    <ThreeLabCanvas
      title="Mô phỏng 3D: Đo nhiệt hóa hơi riêng của nước"
      legendItems={[
        { colorClass: 'bg-sky-400', label: 'Nước đang sôi ở 100 °C' },
        { colorClass: 'bg-orange-500', label: 'Dây đun nhúng chìm (P)' },
        { colorClass: 'bg-slate-200', label: 'Hơi nước bốc hơi ra ngoài' },
        { colorClass: 'bg-emerald-400', label: 'Cân điện tử theo dõi độ giảm m' },
      ]}
      readoutLabel="Số chỉ cân điện tử (m)"
      readoutValue={`${props.massG.toFixed(2)} g`}
      readoutSubtext={`T = 100.0 °C · τ = ${Math.round(props.elapsedSec)} s`}
      readoutAccentClass="text-emerald-400"
      cameraPresets={CAMERA_PRESETS}
      initialCamera={{
        position: CAMERA_PRESETS[0].position,
        target: CAMERA_PRESETS[0].target,
      }}
      setupScene={setupScene}
    />
  );
}
