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

export interface InternalEnergyTube3DProps {
  heating: boolean;
  tempC: number;
  popped: boolean;
  pressureAtm: number;
}

const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'front',
    label: 'Toàn cảnh giá đỡ',
    position: [0.6, 3.2, 7.6],
    target: [0.3, 1.8, 0],
  },
  {
    id: 'cork',
    label: 'Cận cảnh Nút bấc',
    position: [2.9, 3.4, 4.4],
    target: [1.3, 2.5, 0],
  },
  {
    id: 'flame',
    label: 'Ngọn lửa đèn cồn',
    position: [1.6, 1.9, 4.5],
    target: [0.0, 1.5, 0],
  },
];

const _dummy = new THREE.Object3D();
const _molCool = new THREE.Color(0x38bdf8);
const _molHot = new THREE.Color(0xef4444);
const _tubeCool = new THREE.Color(0xe0f2fe);
const _tubeHot = new THREE.Color(0xfca5a5);

export function InternalEnergyTube3DStage(props: InternalEnergyTube3DProps) {
  const stateRef = useRef(props);
  stateRef.current = props;

  const setupScene = (ctx: ThreeSceneContext): ThreeSceneController => {
    const { scene, maxAnisotropy, isSoftwareGl } = ctx;

    // Benchtop
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(9.6, 0.26, 4.2),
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
    const addShadow = (x: number, z: number, sx: number, sz: number) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(sx, sz),
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
        })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.02, z);
      scene.add(m);
    };

    const castIronMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.48,
      metalness: 0.72,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.22,
      metalness: 0.9,
    });

    // 1. Iron Retort Stand (x = -1.75)
    addShadow(-1.6, 0, 2.4, 2.0);
    const standGroup = new THREE.Group();
    const standBase = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.16, 1.45),
      castIronMat
    );
    standBase.position.set(-1.65, 0.08, 0);
    standBase.castShadow = true;
    standGroup.add(standBase);

    const standPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 3.85, 16),
      chromeMat
    );
    standPole.position.set(-2.2, 1.98, 0);
    standPole.castShadow = true;
    standGroup.add(standPole);

    const bosshead = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.26, 0.26),
      castIronMat
    );
    bosshead.position.set(-2.2, 2.1, 0);
    standGroup.add(bosshead);

    const clampArm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 1.85, 12),
      chromeMat
    );
    clampArm.rotation.z = Math.PI / 2;
    clampArm.position.set(-1.25, 2.1, 0);
    standGroup.add(clampArm);

    const clampCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.055, 12, 32),
      castIronMat
    );
    clampCollar.rotation.y = Math.PI / 2;
    clampCollar.rotation.x = 0.42;
    clampCollar.position.set(-0.35, 2.08, 0);
    standGroup.add(clampCollar);

    scene.add(standGroup);

    // 2. Tilted Borosilicate Test Tube Assembly (pivoted at (-0.35, 2.08, 0), tilted +24°)
    const tubePivot = new THREE.Group();
    tubePivot.position.set(-0.05, 2.22, 0);
    tubePivot.rotation.z = 0.42; // 24 degrees upward right

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.08,
      metalness: 0.04,
      transparent: true,
      opacity: isSoftwareGl ? 0.36 : 0.3,
      depthWrite: false,
      clearcoat: 1.0,
    });

    // Cylindrical tube along local X (-1.45 to +1.65)
    const tubeWall = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 3.1, 36, 1, true),
      glassMat
    );
    tubeWall.rotation.z = -Math.PI / 2;
    tubeWall.position.x = 0.1;
    tubeWall.renderOrder = 3;
    tubePivot.add(tubeWall);

    // Hemispherical rounded bottom on left end (x = -1.45)
    const tubeCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2),
      glassMat
    );
    tubeCap.rotation.z = Math.PI / 2;
    tubeCap.position.x = -1.45;
    tubeCap.renderOrder = 3;
    tubePivot.add(tubeCap);

    // Rim lip on mouth (x = +1.65)
    const tubeRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.43, 0.032, 12, 36),
      glassMat
    );
    tubeRim.rotation.y = Math.PI / 2;
    tubeRim.position.x = 1.65;
    tubeRim.renderOrder = 3;
    tubePivot.add(tubeRim);

    // Confined heated air glow volume inside tube
    const gasGlowMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    });
    const gasVolume = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 2.85, 28),
      gasGlowMat
    );
    gasVolume.rotation.z = -Math.PI / 2;
    gasVolume.position.x = 0.08;
    gasVolume.renderOrder = 1;
    tubePivot.add(gasVolume);

    // 22 animated 3D air molecules inside the tilted tube
    const MOL_COUNT = 22;
    const molMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.25,
      metalness: 0.15,
    });
    const molecules = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.068, 14, 14),
      molMat,
      MOL_COUNT
    );
    molecules.frustumCulled = false;
    const molStates = Array.from({ length: MOL_COUNT }, (_, i) => ({
      x: -1.1 + ((i * 0.37) % 2.4),
      y: ((i * 0.29) % 0.44) - 0.22,
      z: ((i * 0.41) % 0.44) - 0.22,
      vx: (i % 2 === 0 ? 1 : -1) * (1.2 + (i % 5) * 0.35),
      vy: (i % 3 === 0 ? 1 : -1) * (0.9 + (i % 4) * 0.3),
      vz: (i % 2 === 0 ? -1 : 1) * (0.85 + (i % 3) * 0.35),
    }));
    tubePivot.add(molecules);

    // 3. Tapered Cork Stopper (multi-part group inside tubePivot at mouth x = 1.62)
    const corkGroup = new THREE.Group();
    corkGroup.position.set(1.62, 0, 0);
    const corkMat = new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.85,
      metalness: 0.04,
    });
    const corkBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.37, 0.56, 28),
      corkMat
    );
    corkBody.rotation.z = -Math.PI / 2;
    corkBody.castShadow = true;
    corkGroup.add(corkBody);

    const corkCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.47, 0.45, 0.12, 28),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.82 })
    );
    corkCap.rotation.z = -Math.PI / 2;
    corkCap.position.x = 0.28;
    corkGroup.add(corkCap);
    tubePivot.add(corkGroup);

    scene.add(tubePivot);

    // 4. Alcohol Lamp beneath heated bottom of test tube (x = -0.35)
    addShadow(-0.35, 0, 1.8, 1.8);
    const lampGroup = new THREE.Group();
    lampGroup.position.set(-0.35, 0, 0);

    const lampPts = [
      new THREE.Vector2(0, 0.02),
      new THREE.Vector2(0.62, 0.02),
      new THREE.Vector2(0.66, 0.18),
      new THREE.Vector2(0.45, 0.82),
      new THREE.Vector2(0.2, 0.96),
      new THREE.Vector2(0.2, 1.12),
    ];
    const lampBody = new THREE.Mesh(
      new THREE.LatheGeometry(lampPts, 32),
      glassMat
    );
    lampBody.renderOrder = 3;
    lampGroup.add(lampBody);

    const alcoholLiquid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.56, 0.52, 28),
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        roughness: 0.15,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      })
    );
    alcoholLiquid.position.y = 0.34;
    alcoholLiquid.renderOrder = 2;
    lampGroup.add(alcoholLiquid);

    const brassCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.24, 0.2, 24),
      new THREE.MeshStandardMaterial({
        color: 0xd97706,
        metalness: 0.88,
        roughness: 0.25,
      })
    );
    brassCollar.position.y = 1.06;
    lampGroup.add(brassCollar);

    const wick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.26, 12),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.95 })
    );
    wick.position.y = 1.24;
    lampGroup.add(wick);

    // Volumetric dual-layer flame + PointLight
    const flameGroup = new THREE.Group();
    flameGroup.position.y = 1.32;
    const outerFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.62, 20),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.88,
      })
    );
    outerFlame.position.y = 0.3;
    const innerFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.095, 0.36, 16),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    innerFlame.position.y = 0.18;
    flameGroup.add(outerFlame, innerFlame);
    lampGroup.add(flameGroup);

    const flameLight = new THREE.PointLight(0xf97316, 0, 5.5, 2);
    flameLight.position.set(0, 1.7, 0.25);
    lampGroup.add(flameLight);
    scene.add(lampGroup);

    // 5. Right-side Digital Sensor Monitor (x = 2.65)
    const monitorBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 1.15, 0.22),
      castIronMat
    );
    monitorBox.position.set(2.65, 0.65, 0.2);
    monitorBox.castShadow = true;
    scene.add(monitorBox);

    const sensorLcd = createLcdDisplayTexture(512, 256, maxAnisotropy);
    const monitorScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.58, 0.98),
      new THREE.MeshBasicMaterial({ map: sensorLcd.texture })
    );
    monitorScreen.position.set(2.65, 0.65, 0.316);
    scene.add(monitorScreen);

    let corkFlight = 0;
    let corkFall = 0;
    let lastHudKey = '';

    return {
      update(deltaSec, elapsedSec) {
        const st = stateRef.current;
        const heatFrac = THREE.MathUtils.clamp((st.tempC - 25) / 90, 0, 1);

        // Flame flickering
        flameGroup.visible = st.heating;
        if (st.heating) {
          const flicker =
            1 +
            Math.sin(elapsedSec * 22) * 0.08 +
            Math.cos(elapsedSec * 31) * 0.05;
          flameGroup.scale.set(0.95, flicker, 0.95);
          flameGroup.rotation.z = Math.sin(elapsedSec * 14) * 0.05;
          flameLight.intensity = 2.6 + Math.sin(elapsedSec * 20) * 0.45;
        } else {
          flameLight.intensity = 0;
        }

        // Gas color & molecules speed
        gasGlowMat.color.copy(_tubeCool).lerp(_tubeHot, heatFrac);
        gasGlowMat.opacity = 0.14 + heatFrac * 0.24;
        molMat.color.copy(_molCool).lerp(_molHot, heatFrac);

        const speedScale = 0.65 + heatFrac * 2.1;
        const maxX = st.popped ? 1.75 : 1.32;
        for (let i = 0; i < MOL_COUNT; i++) {
          const m = molStates[i];
          m.x += m.vx * speedScale * deltaSec;
          m.y += m.vy * speedScale * deltaSec;
          m.z += m.vz * speedScale * deltaSec;

          if (m.x < -1.32) {
            m.x = -1.32;
            m.vx = Math.abs(m.vx);
          } else if (m.x > maxX) {
            m.x = maxX;
            m.vx = -Math.abs(m.vx);
          }
          if (m.y < -0.28 || m.y > 0.28) {
            m.y = THREE.MathUtils.clamp(m.y, -0.28, 0.28);
            m.vy *= -1;
          }
          if (m.z < -0.28 || m.z > 0.28) {
            m.z = THREE.MathUtils.clamp(m.z, -0.28, 0.28);
            m.vz *= -1;
          }

          _dummy.position.set(m.x, m.y, m.z);
          _dummy.scale.setScalar(1);
          _dummy.updateMatrix();
          molecules.setMatrixAt(i, _dummy.matrix);
        }
        molecules.instanceMatrix.needsUpdate = true;

        // Cork vibration right before popping & ballistic flight on pop
        if (st.popped) {
          corkFlight = Math.min(3.4, corkFlight + deltaSec * 6.8);
          corkFall = Math.min(1.65, corkFlight * corkFlight * 0.14);
          corkGroup.position.set(1.62 + corkFlight, -corkFall, 0);
          corkGroup.rotation.z = -corkFlight * 0.7;
          corkGroup.rotation.y = corkFlight * 1.1;
        } else {
          corkFlight = 0;
          corkFall = 0;
          const shake =
            st.heating && st.tempC > 85
              ? Math.sin(elapsedSec * 48) * 0.025 * ((st.tempC - 85) / 30)
              : 0;
          corkGroup.position.set(1.62 + shake, 0, 0);
          corkGroup.rotation.set(0, 0, 0);
        }

        const hudKey = `${st.tempC.toFixed(0)}|${st.pressureAtm.toFixed(2)}|${
          st.popped ? 1 : 0
        }`;
        if (hudKey !== lastHudKey) {
          lastHudKey = hudKey;
          sensorLcd.update({
            header: 'TRẠNG THÁI KHÍ TRONG ỐNG',
            primary: `${st.tempC.toFixed(0)}°C · ${st.pressureAtm.toFixed(2)} atm`,
            secondary: st.popped ? 'Nút bấc đã bật (A < 0)' : 'Đang đậy kín (A = 0)',
            primaryColor: st.popped ? '#34d399' : '#fbbf24',
          });
        }
      },
      dispose() {
        sensorLcd.dispose();
        shadowTex.dispose();
      },
    };
  };

  return (
    <ThreeLabCanvas
      title="Mô phỏng 3D: Biến thiên nội năng & Nút bấc bật ra"
      legendItems={[
        { colorClass: 'bg-sky-400', label: 'Phân tử khí lạnh -> nóng (đỏ)' },
        { colorClass: 'bg-amber-600', label: 'Nút bấc đậy kín miệng ống' },
        { colorClass: 'bg-orange-500', label: 'Ngọn lửa đèn cồn truyền nhiệt Q' },
      ]}
      readoutLabel="Áp suất & Nhiệt độ khí"
      readoutValue={`${props.pressureAtm.toFixed(2)} atm · ${props.tempC.toFixed(0)} °C`}
      readoutSubtext={
        props.popped ? 'Khí thực hiện công đẩy nút bấc!' : 'Nội năng U đang tăng'
      }
      readoutAccentClass={props.popped ? 'text-emerald-400' : 'text-amber-400'}
      cameraPresets={CAMERA_PRESETS}
      initialCamera={{
        position: CAMERA_PRESETS[0].position,
        target: CAMERA_PRESETS[0].target,
      }}
      setupScene={setupScene}
    />
  );
}
