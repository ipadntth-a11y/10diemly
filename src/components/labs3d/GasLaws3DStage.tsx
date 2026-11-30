import { useRef } from 'react';
import * as THREE from 'three';
import {
  createContactShadowTexture,
  createGaugeDialTexture,
  createLcdDisplayTexture,
  createVolumeScaleTexture,
} from './labTextureUtils';
import {
  ThreeLabCanvas,
  type CameraPreset,
  type ThreeSceneContext,
  type ThreeSceneController,
} from './ThreeLabCanvas';

export interface GasLaws3DProps {
  law: 'boyle' | 'charles';
  volumeL: number;
  pressureAtm: number;
  tempK: number;
}

const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'front',
    label: 'Góc chính diện',
    position: [0.2, 3.0, 7.8],
    target: [0.2, 1.35, 0],
  },
  {
    id: 'piston',
    label: 'Xi-lanh & Phân tử khí',
    position: [-1.4, 2.2, 4.8],
    target: [-0.8, 1.4, 0],
  },
  {
    id: 'gauge',
    label: 'Áp kế & Màn hình',
    position: [-2.6, 3.2, 4.2],
    target: [-2.4, 2.2, 0],
  },
];

const _dummy = new THREE.Object3D();
const _gasCool = new THREE.Color(0x38bdf8);
const _gasWarm = new THREE.Color(0xfb7185);
const _plateNeutral = new THREE.Color(0x334155);
const _plateHot = new THREE.Color(0xea580c);
const _plateCold = new THREE.Color(0x0284c7);

export function GasLaws3DStage(props: GasLaws3DProps) {
  const stateRef = useRef(props);
  stateRef.current = props;

  const setupScene = (ctx: ThreeSceneContext): ThreeSceneController => {
    const { scene, maxAnisotropy, isSoftwareGl } = ctx;

    // Benchtop
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(10.2, 0.26, 4.2),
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
      new THREE.PlaneGeometry(6.8, 3.0),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0.2, 0.02, 0);
    scene.add(shadow);

    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.24,
      metalness: 0.88,
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.36,
      metalness: 0.72,
    });

    // Apparatus Base Mount
    const rigBase = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 0.22, 2.1),
      darkMetalMat
    );
    rigBase.position.set(0.2, 0.11, 0);
    rigBase.castShadow = true;
    scene.add(rigBase);

    // Thermal Plate under Cylinder (for Charles heating/cooling cue)
    const thermalPlateMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      emissive: 0x000000,
      roughness: 0.4,
      metalness: 0.65,
    });
    const thermalPlate = new THREE.Mesh(
      new THREE.BoxGeometry(4.3, 0.12, 1.45),
      thermalPlateMat
    );
    thermalPlate.position.set(-0.55, 0.28, 0);
    scene.add(thermalPlate);

    // Cradle supports holding cylinder at y = 1.45, left cap at x = -2.6, max x = +1.7
    const cradleL = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.85, 1.15),
      darkMetalMat
    );
    cradleL.position.set(-2.65, 0.76, 0);
    const cradleR = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.62, 1.15),
      darkMetalMat
    );
    cradleR.position.set(1.55, 0.64, 0);
    scene.add(cradleL, cradleR);

    // Cylinder End Cap (left sealed wall at x = -2.6)
    const endCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 0.92, 0.18, 40),
      steelMat
    );
    endCap.rotation.z = Math.PI / 2;
    endCap.position.set(-2.65, 1.45, 0);
    endCap.castShadow = true;
    scene.add(endCap);

    // Transparent Glass Cylinder Chamber (x from -2.56 to +1.74, length = 4.30)
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.08,
      metalness: 0.04,
      transparent: true,
      opacity: isSoftwareGl ? 0.34 : 0.25,
      depthWrite: false,
      clearcoat: 1.0,
    });
    const cylWall = new THREE.Mesh(
      new THREE.CylinderGeometry(0.84, 0.84, 4.3, 44, 1, true),
      glassMat
    );
    cylWall.rotation.z = Math.PI / 2;
    cylWall.position.set(-0.41, 1.45, 0);
    cylWall.renderOrder = 3;
    scene.add(cylWall);

    // Volumetric scale overlay on front of cylinder
    const scaleTex = createVolumeScaleTexture(maxAnisotropy);
    const scaleDecal = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.855,
        0.855,
        4.25,
        36,
        1,
        true,
        -Math.PI * 0.25,
        Math.PI * 0.5
      ),
      new THREE.MeshBasicMaterial({
        map: scaleTex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    scaleDecal.rotation.z = Math.PI / 2;
    scaleDecal.rotation.x = Math.PI / 2;
    scaleDecal.position.set(-0.41, 1.45, 0);
    scaleDecal.renderOrder = 4;
    scene.add(scaleDecal);

    // Confined Gas Volume Tint Mesh (scales along X between -2.54 and pistonX)
    const gasMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    });
    const gasBlock = new THREE.Mesh(
      new THREE.CylinderGeometry(0.79, 0.79, 1.0, 36),
      gasMat
    );
    gasBlock.rotation.z = Math.PI / 2;
    gasBlock.position.y = 1.45;
    gasBlock.renderOrder = 1;
    scene.add(gasBlock);

    // 32 Bouncing Gas Molecules inside confined volume (InstancedMesh)
    const MOL_COUNT = 32;
    const molMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.22,
      metalness: 0.15,
    });
    const molecules = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.072, 14, 14),
      molMat,
      MOL_COUNT
    );
    molecules.frustumCulled = false;
    const mols = Array.from({ length: MOL_COUNT }, (_, i) => ({
      x: -2.3 + ((i * 0.23) % 2.0),
      y: 1.45 + (((i * 0.31) % 1.0) - 0.5),
      z: ((i * 0.43) % 1.0) - 0.5,
      vx: (i % 2 === 0 ? 1 : -1) * (1.25 + (i % 6) * 0.25),
      vy: (i % 3 === 0 ? 1 : -1) * (1.05 + (i % 5) * 0.25),
      vz: (i % 2 === 0 ? -1 : 1) * (1.0 + (i % 4) * 0.28),
    }));
    scene.add(molecules);

    // Machined 3D Piston Head + Rubber O-Rings + Steel Rod + Pull Handle
    const pistonGroup = new THREE.Group();
    pistonGroup.position.set(-0.4, 1.45, 0);

    const pistonHead = new THREE.Mesh(
      new THREE.CylinderGeometry(0.81, 0.81, 0.34, 36),
      steelMat
    );
    pistonHead.rotation.z = Math.PI / 2;
    pistonHead.castShadow = true;
    pistonGroup.add(pistonHead);

    const oRingMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.85,
    });
    const oRing1 = new THREE.Mesh(
      new THREE.TorusGeometry(0.81, 0.032, 10, 36),
      oRingMat
    );
    oRing1.rotation.y = Math.PI / 2;
    oRing1.position.x = -0.1;
    const oRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.81, 0.032, 10, 36),
      oRingMat
    );
    oRing2.rotation.y = Math.PI / 2;
    oRing2.position.x = 0.1;
    pistonGroup.add(oRing1, oRing2);

    const pistonRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 2.3, 20),
      steelMat
    );
    pistonRod.rotation.z = Math.PI / 2;
    pistonRod.position.x = 1.3;
    pistonGroup.add(pistonRod);

    const handleCross = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 1.05, 20),
      new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        roughness: 0.35,
        metalness: 0.15,
      })
    );
    handleCross.position.x = 2.48;
    pistonGroup.add(handleCross);
    scene.add(pistonGroup);

    // 3D Bourdon Analog Pressure Gauge connected to Left End Cap
    const gaugeStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.65, 16),
      new THREE.MeshStandardMaterial({
        color: 0xd97706,
        metalness: 0.88,
        roughness: 0.25,
      })
    );
    gaugeStem.position.set(-2.65, 2.25, 0);
    scene.add(gaugeStem);

    const gaugeGroup = new THREE.Group();
    gaugeGroup.position.set(-2.65, 2.98, 0);

    const brassCasing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, 0.18, 36),
      new THREE.MeshStandardMaterial({
        color: 0xd97706,
        metalness: 0.88,
        roughness: 0.22,
      })
    );
    brassCasing.rotation.x = Math.PI / 2;
    gaugeGroup.add(brassCasing);

    const dialTex = createGaugeDialTexture(
      { title: 'ÁP SUẤT', unit: 'atm', minVal: 0, maxVal: 3, ticks: 6 },
      maxAnisotropy
    );
    const dialPlane = new THREE.Mesh(
      new THREE.CircleGeometry(0.49, 36),
      new THREE.MeshBasicMaterial({ map: dialTex })
    );
    dialPlane.position.z = 0.095;
    gaugeGroup.add(dialPlane);

    // Rotating physical needle
    const needlePivot = new THREE.Group();
    needlePivot.position.set(0, 0, 0.105);
    const needleBlade = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.36, 0.015),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 })
    );
    needleBlade.position.y = 0.14;
    const needleHub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.03, 16),
      darkMetalMat
    );
    needleHub.rotation.x = Math.PI / 2;
    needlePivot.add(needleBlade, needleHub);
    gaugeGroup.add(needlePivot);
    scene.add(gaugeGroup);

    // Digital State Readout Display Board on Top-Right
    const lcd = createLcdDisplayTexture(512, 256, maxAnisotropy);
    const lcdFrame = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.05, 0.16),
      darkMetalMat
    );
    lcdFrame.position.set(0.4, 3.15, -0.35);
    scene.add(lcdFrame);
    const lcdPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.04, 0.9),
      new THREE.MeshBasicMaterial({ map: lcd.texture })
    );
    lcdPlane.position.set(0.4, 3.15, -0.264);
    scene.add(lcdPlane);

    let smoothPistonX = -0.4;
    let smoothNeedleRot = 0;
    let lastHudKey = '';

    return {
      update(deltaSec) {
        const st = stateRef.current;

        // Volume range 1.5L..7.5L mapped to piston face X (-1.9 to +1.45)
        const vNorm = THREE.MathUtils.clamp((st.volumeL - 1.5) / 6.0, 0, 1);
        const targetPistonX = -1.78 + vNorm * 3.18;
        smoothPistonX = THREE.MathUtils.damp(
          smoothPistonX,
          targetPistonX,
          10,
          deltaSec
        );
        pistonGroup.position.x = smoothPistonX;

        // Update gas tint cylinder length to fit [-2.54 .. smoothPistonX - 0.17]
        const rightWall = smoothPistonX - 0.17;
        const span = Math.max(0.2, rightWall - -2.54);
        gasBlock.scale.y = span;
        gasBlock.position.x = -2.54 + span * 0.5;

        // Gas & thermal plate color based on Temperature T(K)
        const hotFrac = THREE.MathUtils.clamp((st.tempK - 280) / 260, 0, 1);
        const coldFrac = THREE.MathUtils.clamp((280 - st.tempK) / 90, 0, 1);
        gasMat.color.copy(_gasCool).lerp(_gasWarm, hotFrac);
        molMat.color.copy(_gasCool).lerp(_gasWarm, hotFrac);

        if (st.law === 'charles') {
          if (hotFrac > 0.05) {
            thermalPlateMat.color.copy(_plateNeutral).lerp(_plateHot, hotFrac);
            thermalPlateMat.emissive.copy(_plateHot);
            thermalPlateMat.emissiveIntensity = hotFrac * 0.9;
          } else if (coldFrac > 0.05) {
            thermalPlateMat.color.copy(_plateNeutral).lerp(_plateCold, coldFrac);
            thermalPlateMat.emissive.copy(_plateCold);
            thermalPlateMat.emissiveIntensity = coldFrac * 0.7;
          } else {
            thermalPlateMat.color.copy(_plateNeutral);
            thermalPlateMat.emissiveIntensity = 0;
          }
        } else {
          thermalPlateMat.color.copy(_plateNeutral);
          thermalPlateMat.emissiveIntensity = 0;
        }

        // Bourdon gauge needle angle (0..3 atm mapped across 270 deg sweep)
        const pFrac = THREE.MathUtils.clamp(st.pressureAtm / 3.0, 0, 1);
        // Canvas dial starts at bottom-left (+135° from +X in screen, CW sweep)
        // Needle starts pointing +Y (12 o'clock): bottom-left = +135° (+0.75π), bottom-right = -135° (-0.75π)
        const targetNeedleRot = Math.PI * 0.75 - pFrac * Math.PI * 1.5;
        smoothNeedleRot = THREE.MathUtils.damp(
          smoothNeedleRot,
          targetNeedleRot,
          10,
          deltaSec
        );
        needlePivot.rotation.z = smoothNeedleRot;

        // Bounce gas molecules strictly inside confined cylinder volume
        const speedMult = Math.sqrt(Math.max(150, st.tempK) / 300) * 1.35;
        const maxMolX = rightWall - 0.08;
        const minMolX = -2.48;
        for (let i = 0; i < MOL_COUNT; i++) {
          const m = mols[i];
          m.x += m.vx * speedMult * deltaSec;
          m.y += m.vy * speedMult * deltaSec;
          m.z += m.vz * speedMult * deltaSec;

          if (m.x < minMolX) {
            m.x = minMolX;
            m.vx = Math.abs(m.vx);
          } else if (m.x > maxMolX) {
            m.x = maxMolX;
            m.vx = -Math.abs(m.vx);
          }

          // Radial confinement inside radius 0.70 around y=1.45, z=0
          const dy = m.y - 1.45;
          const dz = m.z;
          const distSq = dy * dy + dz * dz;
          const maxR = 0.68;
          if (distSq > maxR * maxR) {
            const dist = Math.sqrt(distSq);
            const ny = dy / dist;
            const nz = dz / dist;
            m.y = 1.45 + ny * maxR;
            m.z = nz * maxR;
            const dot = m.vy * ny + m.vz * nz;
            if (dot > 0) {
              m.vy -= 2 * dot * ny;
              m.vz -= 2 * dot * nz;
            }
          }

          _dummy.position.set(m.x, m.y, m.z);
          _dummy.scale.setScalar(1);
          _dummy.updateMatrix();
          molecules.setMatrixAt(i, _dummy.matrix);
        }
        molecules.instanceMatrix.needsUpdate = true;

        const hudKey = `${st.law}|${st.volumeL.toFixed(2)}|${st.pressureAtm.toFixed(
          2
        )}|${st.tempK}`;
        if (hudKey !== lastHudKey) {
          lastHudKey = hudKey;
          lcd.update({
            header:
              st.law === 'boyle'
                ? 'ĐẲNG NHIỆT (BOYLE · T=300K)'
                : 'ĐẲNG ÁP (CHARLES · p=1 atm)',
            primary: `V=${st.volumeL.toFixed(2)}L · p=${st.pressureAtm.toFixed(2)}`,
            secondary:
              st.law === 'boyle'
                ? `p·V = ${(st.pressureAtm * st.volumeL).toFixed(2)} atm·L`
                : `T=${st.tempK}K · V/T=${(st.volumeL / st.tempK).toFixed(4)}`,
            primaryColor: '#38bdf8',
          });
        }
      },
      dispose() {
        lcd.dispose();
        dialTex.dispose();
        scaleTex.dispose();
        shadowTex.dispose();
      },
    };
  };

  return (
    <ThreeLabCanvas
      title="Mô phỏng 3D: Kiểm chứng Định luật Boyle & Charles"
      legendItems={[
        { colorClass: 'bg-sky-400', label: 'Phân tử khí va chạm đàn hồi' },
        { colorClass: 'bg-slate-300', label: 'Pít-tông dịch chuyển chỉnh V' },
        { colorClass: 'bg-amber-500', label: 'Áp kế cơ Bourdon đo p (atm)' },
        { colorClass: 'bg-orange-500', label: 'Đế gia nhiệt (Chế độ Charles)' },
      ]}
      readoutLabel={
        props.law === 'boyle'
          ? 'Tích p·V (Định luật Boyle)'
          : 'Tỉ số V/T (Định luật Charles)'
      }
      readoutValue={
        props.law === 'boyle'
          ? `${(props.pressureAtm * props.volumeL).toFixed(2)} atm·L`
          : `${(props.volumeL / props.tempK).toFixed(4)} L/K`
      }
      readoutSubtext={`V = ${props.volumeL.toFixed(2)} L · p = ${props.pressureAtm.toFixed(2)} atm · T = ${props.tempK} K`}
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
