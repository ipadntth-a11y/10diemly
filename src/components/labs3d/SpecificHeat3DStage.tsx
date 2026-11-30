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

export interface SpecificHeat3DProps {
  massGrams: number;
  powerW: number;
  tempC: number;
  elapsedSec: number;
  running: boolean;
  stirring: boolean;
  heatLossEnabled: boolean;
}

const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'front',
    label: 'Toàn bộ bàn TN',
    position: [0.3, 3.8, 8.8],
    target: [0.1, 1.35, 0],
  },
  {
    id: 'calorimeter',
    label: 'Cận cảnh Nhiệt lượng kế',
    position: [3.2, 2.9, 4.4],
    target: [2.2, 1.5, 0],
  },
  {
    id: 'top',
    label: 'Nhìn từ trên',
    position: [0.2, 7.6, 2.2],
    target: [0.2, 1.0, 0],
  },
];

const _dummy = new THREE.Object3D();
const _waterCool = new THREE.Color(0x38bdf8);
const _waterWarm = new THREE.Color(0xfb7185);
const _coilIdle = new THREE.Color(0x475569);
const _coilHot = new THREE.Color(0xf97316);

export function SpecificHeat3DStage(props: SpecificHeat3DProps) {
  const stateRef = useRef(props);
  stateRef.current = props;

  const setupScene = (ctx: ThreeSceneContext): ThreeSceneController => {
    const { scene, maxAnisotropy, isSoftwareGl } = ctx;

    // Benchtop slab
    const benchMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.55,
      metalness: 0.25,
    });
    const bench = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.28, 4.4), benchMat);
    bench.position.set(0.1, -0.14, 0);
    bench.receiveShadow = true;
    scene.add(bench);

    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.35,
      metalness: 0.7,
    });
    const benchTrim = new THREE.Mesh(
      new THREE.BoxGeometry(10.68, 0.08, 4.48),
      trimMat
    );
    benchTrim.position.set(0.1, -0.02, 0);
    scene.add(benchTrim);

    const shadowTex = createContactShadowTexture();
    const addShadow = (x: number, z: number, sx: number, sz: number) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(sx, sz),
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          opacity: 0.52,
          depthWrite: false,
        })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.025, z);
      scene.add(m);
    };

    // --- 1. POWER SUPPLY UNIT (Left: x = -3.4) ---
    const psuGroup = new THREE.Group();
    psuGroup.position.set(-3.4, 0, 0);
    addShadow(-3.4, 0, 2.7, 2.1);

    const chassisMat = new THREE.MeshStandardMaterial({
      color: 0xdbe4ee,
      roughness: 0.38,
      metalness: 0.35,
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.35,
      metalness: 0.75,
    });
    const psuBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 1.65, 1.55),
      chassisMat
    );
    psuBody.position.y = 0.85;
    psuBody.castShadow = true;
    psuGroup.add(psuBody);

    const psuTopCap = new THREE.Mesh(
      new THREE.BoxGeometry(2.14, 0.12, 1.58),
      darkMetalMat
    );
    psuTopCap.position.y = 1.69;
    psuGroup.add(psuTopCap);

    const psuLcd = createLcdDisplayTexture(512, 256, maxAnisotropy);
    const psuScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 0.56),
      new THREE.MeshBasicMaterial({ map: psuLcd.texture })
    );
    psuScreen.position.set(0, 1.25, 0.785);
    psuGroup.add(psuScreen);

    const dialKnob = new THREE.Group();
    dialKnob.position.set(-0.42, 0.58, 0.78);
    const knobCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.26, 0.18, 28),
      darkMetalMat
    );
    knobCyl.rotation.x = Math.PI / 2;
    dialKnob.add(knobCyl);
    const knobPointer = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.2, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 })
    );
    knobPointer.position.set(0, 0.08, 0.09);
    dialKnob.add(knobPointer);
    psuGroup.add(dialKnob);

    const statusLedMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0.8,
      roughness: 0.2,
    });
    const statusLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 20, 20),
      statusLedMat
    );
    statusLed.position.set(0.55, 0.58, 0.79);
    psuGroup.add(statusLed);

    scene.add(psuGroup);

    // --- 2. DIGITAL WATTMETER & TIMER (Center-Left: x = -0.7) ---
    const wattGroup = new THREE.Group();
    wattGroup.position.set(-0.7, 0, 0.15);
    addShadow(-0.7, 0.15, 2.3, 1.8);

    const wattChassis = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 1.32, 1.35),
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        roughness: 0.42,
        metalness: 0.15,
      })
    );
    wattChassis.position.y = 0.68;
    wattChassis.castShadow = true;
    wattGroup.add(wattChassis);

    const wattBezel = new THREE.Mesh(
      new THREE.BoxGeometry(1.58, 0.82, 0.08),
      darkMetalMat
    );
    wattBezel.position.set(0, 0.78, 0.66);
    wattGroup.add(wattBezel);

    const wattLcd = createLcdDisplayTexture(512, 256, maxAnisotropy);
    const wattScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.46, 0.72),
      new THREE.MeshBasicMaterial({ map: wattLcd.texture })
    );
    wattScreen.position.set(0, 0.78, 0.71);
    wattGroup.add(wattScreen);
    scene.add(wattGroup);

    // --- CONNECTING CABLES (TubeGeometry) ---
    const redCableMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.45,
      metalness: 0.1,
    });
    const blueCableMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      roughness: 0.45,
      metalness: 0.1,
    });
    const wire1 = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-2.35, 0.55, 0.35),
          new THREE.Vector3(-1.95, 0.18, 0.45),
          new THREE.Vector3(-1.62, 0.45, 0.3),
        ]),
        24,
        0.036,
        10,
        false
      ),
      redCableMat
    );
    const wire2 = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.22, 0.75, 0.2),
          new THREE.Vector3(0.95, 2.3, 0.15),
          new THREE.Vector3(1.65, 2.68, -0.15),
        ]),
        32,
        0.034,
        10,
        false
      ),
      redCableMat
    );
    const wire3 = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.22, 0.45, -0.1),
          new THREE.Vector3(1.05, 1.9, -0.35),
          new THREE.Vector3(2.75, 2.68, -0.15),
        ]),
        32,
        0.034,
        10,
        false
      ),
      blueCableMat
    );
    scene.add(wire1, wire2, wire3);

    // --- 3 & 4 & 5. ELECTRONIC SCALE + CUTAWAY CALORIMETER + THERMOMETER (x = 2.2) ---
    const calX = 2.2;
    addShadow(calX, 0, 3.2, 2.8);

    // Electronic scale base (5)
    const scaleGroup = new THREE.Group();
    scaleGroup.position.set(calX, 0, 0);

    const scaleBase = new THREE.Mesh(
      new THREE.BoxGeometry(2.65, 0.34, 2.35),
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.32,
        metalness: 0.65,
      })
    );
    scaleBase.position.y = 0.18;
    scaleBase.castShadow = true;
    scaleGroup.add(scaleBase);

    const scalePlatter = new THREE.Mesh(
      new THREE.CylinderGeometry(1.06, 1.1, 0.08, 40),
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.22,
        metalness: 0.85,
      })
    );
    scalePlatter.position.set(0, 0.39, -0.08);
    scaleGroup.add(scalePlatter);

    const scaleLcd = createLcdDisplayTexture(512, 256, maxAnisotropy);
    const scaleScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.26),
      new THREE.MeshBasicMaterial({ map: scaleLcd.texture })
    );
    scaleScreen.position.set(0, 0.2, 1.182);
    scaleGroup.add(scaleScreen);
    scene.add(scaleGroup);

    // Cutaway Calorimeter (4) resting on scale platter (base at y = 0.43)
    const calGroup = new THREE.Group();
    calGroup.position.set(calX, 0.43, -0.08);

    // Outer foam insulation cutaway (240° arc so inside is visible!)
    const outerFoamMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.68,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const outerWall = new THREE.Mesh(
      new THREE.CylinderGeometry(
        1.0,
        1.0,
        1.95,
        40,
        1,
        true,
        Math.PI * 0.32,
        Math.PI * 1.36
      ),
      outerFoamMat
    );
    outerWall.position.y = 0.98;
    outerWall.castShadow = true;
    calGroup.add(outerWall);

    const outerBottom = new THREE.Mesh(
      new THREE.CylinderGeometry(1.0, 1.0, 0.08, 40),
      outerFoamMat
    );
    outerBottom.position.y = 0.04;
    calGroup.add(outerBottom);

    // Inner glass/steel cup (transparent front optical wall)
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: isSoftwareGl ? 0.34 : 0.28,
      depthWrite: false,
      clearcoat: 1.0,
    });
    const innerCup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.84, 0.84, 1.85, 40, 1, true),
      glassMat
    );
    innerCup.position.y = 0.97;
    innerCup.renderOrder = 3;
    calGroup.add(innerCup);

    // Water cylinder inside cup (dynamic height & warm-cool color interpolation)
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.12,
      metalness: 0.02,
      transparent: true,
      opacity: 0.64,
      depthWrite: false,
    });
    const waterMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.81, 0.81, 1.0, 36),
      waterMat
    );
    waterMesh.renderOrder = 2;
    calGroup.add(waterMesh);

    // Helical heating resistor coil inside water
    const coilPts: THREE.Vector3[] = [];
    const turns = 5.5;
    for (let i = 0; i <= 90; i++) {
      const t = i / 90;
      const angle = t * Math.PI * 2 * turns;
      const r = 0.36;
      const y = 0.3 + t * 0.95;
      coilPts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
    }
    const coilMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.32,
      metalness: 0.78,
    });
    const coilMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 120, 0.042, 10, false),
      coilMat
    );
    calGroup.add(coilMesh);

    // Leads from lid to coil
    const leadGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.95, 12);
    const leadL = new THREE.Mesh(leadGeo, darkMetalMat);
    leadL.position.set(-0.55, 1.75, -0.07);
    const leadR = new THREE.Mesh(leadGeo, darkMetalMat);
    leadR.position.set(0.55, 1.75, -0.07);
    calGroup.add(leadL, leadR);

    // Lid ring
    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(1.04, 1.04, 0.14, 40),
      darkMetalMat
    );
    lid.position.y = 1.98;
    calGroup.add(lid);

    // Stirrer assembly (moves up & down smoothly)
    const stirrerGroup = new THREE.Group();
    const stirrerShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 2.25, 12),
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.85,
        roughness: 0.2,
      })
    );
    stirrerShaft.position.set(0.42, 1.45, 0.18);
    const stirrerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.024, 10, 28),
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.85,
        roughness: 0.2,
      })
    );
    stirrerRing.rotation.x = Math.PI / 2;
    stirrerRing.position.set(0.42, 0.35, 0.18);
    stirrerGroup.add(stirrerShaft, stirrerRing);
    calGroup.add(stirrerGroup);

    // Digital Thermometer (3)
    const probeRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.024, 2.25, 12),
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        metalness: 0.9,
        roughness: 0.18,
      })
    );
    probeRod.position.set(-0.34, 1.52, 0.25);
    calGroup.add(probeRod);

    const thermHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.56, 0.14),
      darkMetalMat
    );
    thermHead.position.set(-0.34, 2.72, 0.25);
    calGroup.add(thermHead);

    const thermLcd = createLcdDisplayTexture(512, 256, maxAnisotropy);
    const thermScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.84, 0.44),
      new THREE.MeshBasicMaterial({ map: thermLcd.texture })
    );
    thermScreen.position.set(-0.34, 2.72, 0.325);
    calGroup.add(thermScreen);

    // Convective micro-bubbles (InstancedMesh)
    const BUBBLE_COUNT = 26;
    const bubbleGeo = new THREE.SphereGeometry(0.036, 10, 10);
    const bubbleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.1,
      transparent: true,
      opacity: 0.78,
    });
    const bubbles = new THREE.InstancedMesh(bubbleGeo, bubbleMat, BUBBLE_COUNT);
    bubbles.frustumCulled = false;
    const bubbleSeeds = Array.from({ length: BUBBLE_COUNT }, (_, i) => ({
      angle: i * 2.399,
      radius: 0.14 + (i % 5) * 0.11,
      phase: (i * 0.17) % 1,
      speed: 0.38 + (i % 4) * 0.14,
    }));
    calGroup.add(bubbles);

    // Heat loss glowing aura rings (outside shell when heatLossEnabled & running)
    const heatRingGeo = new THREE.TorusGeometry(1.18, 0.022, 10, 44);
    const heatRingMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0,
    });
    const heatRing1 = new THREE.Mesh(heatRingGeo, heatRingMat);
    heatRing1.rotation.x = Math.PI / 2;
    heatRing1.position.y = 0.8;
    const heatRing2 = new THREE.Mesh(heatRingGeo, heatRingMat);
    heatRing2.rotation.x = Math.PI / 2;
    heatRing2.position.y = 1.35;
    calGroup.add(heatRing1, heatRing2);

    // Heater warm light inside calorimeter
    const heaterLight = new THREE.PointLight(0xf97316, 0, 3.8, 2);
    heaterLight.position.set(0, 0.7, 0);
    calGroup.add(heaterLight);

    scene.add(calGroup);

    let lastHudKey = '';
    let smoothWaterScale = 1;
    let smoothStirPhase = 0;

    return {
      update(deltaSec, elapsedSec) {
        const st = stateRef.current;
        const glowTarget = st.running ? Math.min(1, st.powerW / 40) : 0;

        // Dial knob rotation & LED
        const targetKnobRot = -((st.powerW - 10) / 40) * 2.3 + 1.15;
        dialKnob.rotation.z = THREE.MathUtils.damp(
          dialKnob.rotation.z,
          targetKnobRot,
          10,
          deltaSec
        );
        statusLedMat.color.setHex(st.running ? 0x10b981 : 0xef4444);
        statusLedMat.emissive.setHex(st.running ? 0x10b981 : 0xef4444);
        statusLedMat.emissiveIntensity = st.running ? 1.5 : 0.7;

        // Heating coil glow & internal light
        coilMat.color.copy(_coilIdle).lerp(_coilHot, glowTarget);
        coilMat.emissive.copy(_coilHot);
        coilMat.emissiveIntensity = glowTarget * 1.45;
        heaterLight.intensity = glowTarget * 2.2;

        // Water level & warm color shift
        const targetWaterH = THREE.MathUtils.clamp(
          0.65 + ((st.massGrams - 100) / 200) * 0.85,
          0.65,
          1.52
        );
        smoothWaterScale = THREE.MathUtils.damp(
          smoothWaterScale,
          targetWaterH,
          8,
          deltaSec
        );
        waterMesh.scale.y = smoothWaterScale;
        waterMesh.position.y = 0.09 + smoothWaterScale * 0.5;

        const heatFrac = THREE.MathUtils.clamp((st.tempC - 25) / 65, 0, 1);
        waterMat.color.copy(_waterCool).lerp(_waterWarm, heatFrac);

        // Stirrer vertical motion
        if (st.running && st.stirring) {
          smoothStirPhase += deltaSec * 5.2;
          stirrerGroup.position.y = Math.sin(smoothStirPhase) * 0.22 + 0.14;
        } else {
          stirrerGroup.position.y = THREE.MathUtils.damp(
            stirrerGroup.position.y,
            0,
            6,
            deltaSec
          );
        }

        // Convection bubbles
        bubbles.visible = st.running;
        if (st.running) {
          const speedBoost = 0.7 + (st.powerW / 50) * 1.1;
          for (let i = 0; i < BUBBLE_COUNT; i++) {
            const b = bubbleSeeds[i];
            const progress =
              (b.phase + elapsedSec * b.speed * speedBoost) % 1;
            const y = 0.2 + progress * (smoothWaterScale - 0.14);
            const r = b.radius + Math.sin(elapsedSec * 3 + i) * 0.04;
            _dummy.position.set(
              Math.cos(b.angle + elapsedSec * 0.4) * r,
              y,
              Math.sin(b.angle + elapsedSec * 0.4) * r
            );
            const sc = 0.7 + Math.sin(progress * Math.PI) * 0.6;
            _dummy.scale.setScalar(sc);
            _dummy.updateMatrix();
            bubbles.setMatrixAt(i, _dummy.matrix);
          }
          bubbles.instanceMatrix.needsUpdate = true;
        }

        // Heat loss visualization rings
        if (st.running && st.heatLossEnabled) {
          const pulse = (Math.sin(elapsedSec * 3.2) + 1) * 0.5;
          heatRingMat.opacity = 0.18 + pulse * 0.24;
          const sc = 1 + pulse * 0.08;
          heatRing1.scale.set(sc, sc, 1);
          heatRing2.scale.set(1.06 - pulse * 0.05, 1.06 - pulse * 0.05, 1);
        } else {
          heatRingMat.opacity = 0;
        }

        // Update 3D instrument LCD screens only when displayed values change
        const hudKey = `${st.running ? 1 : 0}|${st.powerW}|${Math.round(
          st.elapsedSec
        )}|${st.tempC.toFixed(1)}|${st.massGrams.toFixed(1)}`;
        if (hudKey !== lastHudKey) {
          lastHudKey = hudKey;
          psuLcd.update({
            header: '(1) BIẾN ÁP NGUỒN AC-DC',
            primary: st.running ? `${st.powerW.toFixed(0)} W` : 'NGẮT NGUỒN',
            secondary: st.running ? 'Đang cấp nhiệt' : 'Chế độ chờ',
            primaryColor: st.running ? '#34d399' : '#f87171',
          });
          wattLcd.update({
            header: '(2) OÁT KẾ & ĐỒNG HỒ',
            primary: st.running ? `${st.powerW.toFixed(1)} W` : '0.0 W',
            secondary: `t = ${Math.round(st.elapsedSec)} s`,
            primaryColor: '#fbbf24',
          });
          scaleLcd.update({
            header: 'CÂN ĐIỆN TỬ (m)',
            primary: `${st.massGrams.toFixed(1)} g`,
            primaryColor: '#34d399',
          });
          thermLcd.update({
            header: '(3) NHIỆT KẾ',
            primary: `${st.tempC.toFixed(1)}°C`,
            primaryColor: '#fb7185',
          });
        }
      },
      dispose() {
        psuLcd.dispose();
        wattLcd.dispose();
        scaleLcd.dispose();
        thermLcd.dispose();
        shadowTex.dispose();
      },
    };
  };

  return (
    <ThreeLabCanvas
      title="Mô phỏng 3D: Đo nhiệt dung riêng của nước"
      legendItems={[
        { colorClass: 'bg-sky-400', label: 'Nước trong nhiệt lượng kế (m)' },
        { colorClass: 'bg-orange-500', label: 'Dây điện trở tỏa nhiệt (P)' },
        { colorClass: 'bg-yellow-400', label: 'Vỏ xốp cách nhiệt cắt lớp' },
        { colorClass: 'bg-emerald-400', label: 'Que khuấy & Cân điện tử' },
      ]}
      readoutLabel="Nhiệt độ nước (T)"
      readoutValue={`${props.tempC.toFixed(2)} °C`}
      readoutSubtext={`P = ${props.running ? props.powerW.toFixed(1) : '0.0'} W · t = ${Math.round(props.elapsedSec)} s`}
      readoutAccentClass="text-rose-400"
      cameraPresets={CAMERA_PRESETS}
      initialCamera={{
        position: CAMERA_PRESETS[0].position,
        target: CAMERA_PRESETS[0].target,
      }}
      setupScene={setupScene}
    />
  );
}
