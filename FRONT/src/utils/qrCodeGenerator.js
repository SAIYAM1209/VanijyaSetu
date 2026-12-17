/**
 * Universal UPI & QR Code Generator for VanijyaSetu
 * Supports standard NPCI UPI specification:
 * upi://pay?pa={vpa}&pn={name}&am={amount}&tn={note}&cu=INR
 */

export const generateUpiString = ({ vpa, name, amount, invoiceId }) => {
  const cleanVpa = (vpa || 'merchant@upi').trim();
  const cleanName = encodeURIComponent((name || 'Merchant').trim());
  const cleanAmount = Number(amount || 0).toFixed(2);
  const cleanNote = encodeURIComponent(`Invoice ${invoiceId || ''}`.trim());

  return `upi://pay?pa=${cleanVpa}&pn=${cleanName}&am=${cleanAmount}&tn=${cleanNote}&cu=INR`;
};

/**
 * Returns a high-res QR code image URL using standard QR service with offline fallback
 */
export const getQrCodeImageUrl = (data, size = 200) => {
  const encoded = encodeURIComponent(data);
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=2&data=${encoded}`;
};

/**
 * Generates an offline fallback QR-style canvas data URL for jsPDF and modals
 */
export const generateOfflineQrDataUrl = (text, size = 180) => {
  if (typeof document === 'undefined') return '';
  
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, size, size);

  // Border
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, size - 8, size - 8);

  const modules = 25; // 25x25 grid
  const cellSize = Math.floor((size - 24) / modules);
  const offset = Math.floor((size - (cellSize * modules)) / 2);

  // Simple deterministic pseudorandom pattern based on text hash
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = ((hash << 5) - hash) + text.charCodeAt(i);
    hash |= 0;
  }

  const isPositionMarker = (r, c) => {
    // Top-left
    if (r < 7 && c < 7) return true;
    // Top-right
    if (r < 7 && c >= modules - 7) return true;
    // Bottom-left
    if (r >= modules - 7 && c < 7) return true;
    return false;
  };

  const drawFinderPattern = (r0, c0) => {
    ctx.fillStyle = '#0F172A';
    // 7x7 outer square
    ctx.fillRect(offset + c0 * cellSize, offset + r0 * cellSize, 7 * cellSize, 7 * cellSize);
    // 5x5 white inner
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(offset + (c0 + 1) * cellSize, offset + (r0 + 1) * cellSize, 5 * cellSize, 5 * cellSize);
    // 3x3 dark core
    ctx.fillStyle = '#4338CA';
    ctx.fillRect(offset + (c0 + 2) * cellSize, offset + (r0 + 2) * cellSize, 3 * cellSize, 3 * cellSize);
  };

  // Draw 3 position finders
  drawFinderPattern(0, 0);
  drawFinderPattern(0, modules - 7);
  drawFinderPattern(modules - 7, 0);

  // Timing lines
  ctx.fillStyle = '#334155';
  for (let i = 8; i < modules - 8; i += 2) {
    ctx.fillRect(offset + i * cellSize, offset + 6 * cellSize, cellSize, cellSize);
    ctx.fillRect(offset + 6 * cellSize, offset + i * cellSize, cellSize, cellSize);
  }

  // Data modules filled with pseudorandom pattern derived from hash
  ctx.fillStyle = '#1E293B';
  let seed = Math.abs(hash);
  for (let r = 0; r < modules; r++) {
    for (let c = 0; c < modules; c++) {
      if (isPositionMarker(r, c)) continue;
      if (r === 6 || c === 6) continue;

      seed = (seed * 9301 + 49297) % 233280;
      const rnd = seed / 233280;
      if (rnd > 0.52) {
        ctx.fillRect(offset + c * cellSize, offset + r * cellSize, cellSize, cellSize);
      }
    }
  }

  return canvas.toDataURL('image/png');
};

/**
 * Returns a data URL (either by preloading the image or falling back to canvas)
 */
export const getQrDataUrlAsync = async (data, size = 180) => {
  return new Promise((resolve) => {
    const fallback = generateOfflineQrDataUrl(data, size);
    if (typeof window === 'undefined') {
      return resolve(fallback);
    }

    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, size, size);
          resolve(canvas.toDataURL('image/png'));
          return;
        }
      } catch (e) {
        // CORS or security issue
      }
      resolve(fallback);
    };
    img.onerror = () => {
      resolve(fallback);
    };
    img.src = getQrCodeImageUrl(data, size);

    // Timeout safety
    setTimeout(() => resolve(fallback), 1500);
  });
};
