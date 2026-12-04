import * as THREE from 'three';

/**
 * Generates an optimized procedural block-print fabric texture matching Dhyana's
 * cream-and-charcoal printed wide-leg trousers with ornate waistband and hem borders.
 */
export function createPrintedTrouserTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Cream cotton base
    ctx.fillStyle = '#F3ECE0';
    ctx.fillRect(0, 0, size, size);

    // Repeating charcoal-black floral & leaf block-print motifs
    ctx.strokeStyle = '#2B292B';
    ctx.fillStyle = '#2B292B';
    ctx.lineWidth = 1.4;

    const cols = 6;
    const rows = 5;
    const cellW = size / cols;
    const cellH = (size - 56) / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = (c + (r % 2 === 0 ? 0.5 : 0.05)) * cellW;
        const cy = 22 + (r + 0.5) * cellH;

        // Delicate 5-petal block-print blossom
        for (let p = 0; p < 5; p++) {
          const ang = (p / 5) * Math.PI * 2;
          const px = cx + Math.cos(ang) * 5.2;
          const py = cy + Math.sin(ang) * 5.2;
          ctx.beginPath();
          ctx.ellipse(px, py, 3.2, 2.1, ang, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(cx, cy, 2.0, 0, Math.PI * 2);
        ctx.fill();

        // Tiny flanking leaf sprigs
        ctx.beginPath();
        ctx.ellipse(cx - 10, cy + 7, 3.5, 1.4, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(cx + 10, cy - 6, 3.2, 1.4, 0.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Ornate dark border band along waistband (top)
    ctx.fillStyle = '#262426';
    ctx.fillRect(0, 0, size, 18);
    ctx.fillStyle = '#E8DFCF';
    for (let x = 6; x < size; x += 14) {
      ctx.fillRect(x, 5, 6, 8);
    }

    // Ornate dark border band along wide trouser hem (bottom)
    ctx.fillStyle = '#262426';
    ctx.fillRect(0, size - 34, size, 34);
    ctx.fillStyle = '#EAE1D2';
    for (let x = 8; x < size; x += 20) {
      ctx.beginPath();
      ctx.arc(x, size - 17, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#262426';
      ctx.beginPath();
      ctx.arc(x, size - 17, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#EAE1D2';
    }
    ctx.fillRect(0, size - 36, size, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates an optimized subtle eyelet/embroidered cotton texture for Dhyana's black square-neck top.
 */
export function createBlackEyeletTopTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#1B1A1E';
    ctx.fillRect(0, 0, size, size);

    // Subtle eyelet embroidery diamond & floral weave
    for (let y = 8; y < size; y += 16) {
      for (let x = 8; x < size; x += 16) {
        const ox = (y / 16) % 2 === 0 ? x : x + 8;
        ctx.strokeStyle = '#2D2B32';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(ox % size, y, 2.8, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#121114';
        ctx.beginPath();
        ctx.arc(ox % size, y, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
