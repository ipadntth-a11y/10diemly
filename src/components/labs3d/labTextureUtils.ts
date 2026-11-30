import * as THREE from 'three';

/**
 * Creates a crisp procedural LCD CanvasTexture for 3D instrument displays.
 */
export function createLcdDisplayTexture(
  width = 512,
  height = 256,
  maxAnisotropy = 4
) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;

  const update = (opts: {
    header: string;
    primary: string;
    secondary?: string;
    bgColor?: string;
    borderColor?: string;
    primaryColor?: string;
    secondaryColor?: string;
  }) => {
    if (!ctx) return;
    const {
      header,
      primary,
      secondary = '',
      bgColor = '#091426',
      borderColor = '#1e3a5f',
      primaryColor = '#38bdf8',
      secondaryColor = '#cbd5e1',
    } = opts;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, width - 20, height - 20);

    // Subtle scanline / grid feel
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let y = 24; y < height - 20; y += 16) {
      ctx.fillRect(16, y, width - 32, 2);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 26px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(header, width / 2, 58);

    ctx.fillStyle = primaryColor;
    ctx.font = 'bold 64px "JetBrains Mono", monospace';
    ctx.fillText(primary, width / 2, secondary ? 142 : 162);

    if (secondary) {
      ctx.fillStyle = secondaryColor;
      ctx.font = '600 28px "JetBrains Mono", monospace';
      ctx.fillText(secondary, width / 2, 206);
    }

    texture.needsUpdate = true;
  };

  return { texture, update, dispose: () => texture.dispose() };
}

/**
 * Creates a crisp circular analog pressure/temperature gauge dial face texture.
 */
export function createGaugeDialTexture(
  opts: {
    title: string;
    unit: string;
    minVal: number;
    maxVal: number;
    ticks: number;
  },
  maxAnisotropy = 4
) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const r = 230;

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Colored arc zones
    const startAngle = Math.PI * 0.75;
    const totalSweep = Math.PI * 1.5;

    ctx.lineWidth = 18;
    ctx.strokeStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(cx, cy, r - 28, startAngle, startAngle + totalSweep * 0.65);
    ctx.stroke();

    ctx.strokeStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(cx, cy, r - 28, startAngle + totalSweep * 0.65, startAngle + totalSweep);
    ctx.stroke();

    // Ticks & labels
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 26px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i <= opts.ticks; i++) {
      const frac = i / opts.ticks;
      const ang = startAngle + frac * totalSweep;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx + cos * (r - 44), cy + sin * (r - 44));
      ctx.lineTo(cx + cos * (r - 12), cy + sin * (r - 12));
      ctx.stroke();

      const val = opts.minVal + frac * (opts.maxVal - opts.minVal);
      ctx.fillText(
        val.toFixed(1),
        cx + cos * (r - 78),
        cy + sin * (r - 78)
      );
    }

    ctx.fillStyle = '#475569';
    ctx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(opts.title, cx, cy - 52);

    ctx.fillStyle = '#0284c7';
    ctx.font = 'bold 34px "JetBrains Mono", monospace';
    ctx.fillText(opts.unit, cx, cy + 92);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

/**
 * Creates a soft radial contact shadow texture placed beneath bench equipment.
 */
export function createContactShadowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      10,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, 'rgba(2, 6, 23, 0.65)');
    grad.addColorStop(0.55, 'rgba(2, 6, 23, 0.28)');
    grad.addColorStop(1, 'rgba(2, 6, 23, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Creates a subtle volumetric graduation scale texture for cylinders/beakers.
 */
export function createVolumeScaleTexture(maxAnisotropy = 4) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 256);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';

    for (let i = 1; i <= 7; i++) {
      const x = (i / 8) * 512;
      ctx.lineWidth = i % 2 === 0 ? 4 : 2.5;
      ctx.beginPath();
      ctx.moveTo(x, 180);
      ctx.lineTo(x, i % 2 === 0 ? 228 : 210);
      ctx.stroke();
      if (i % 2 === 0) {
        ctx.fillText(`${i}L`, x, 166);
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

/**
 * Disposes all geometries, materials, and textures attached to a Three.js scene subtree.
 */
export function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((mat) => {
        const record = mat as unknown as Record<string, unknown>;
        Object.values(record).forEach((val) => {
          if (val && typeof val === 'object' && 'isTexture' in val && (val as THREE.Texture).isTexture) {
            (val as THREE.Texture).dispose();
          }
        });
        mat.dispose();
      });
    }
  });
}
