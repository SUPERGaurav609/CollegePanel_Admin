import toast from 'react-hot-toast';

/**
 * Render a branded enrollment QR poster onto an offscreen canvas from a source QR canvas ID.
 */
export const generateEnrollmentQrCanvas = (canvasId, collegeName = 'Our College') => {
  return new Promise((resolve) => {
    const qrCanvas = document.getElementById(canvasId);
    if (!qrCanvas) return resolve(null);

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const width = 800;
    const height = 1100;
    canvas.width = width;
    canvas.height = height;

    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#f8fafc');
    gradient.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    ctx.shadowColor = 'rgba(0, 0, 0, 0.1)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 20;
    ctx.fillStyle = '#ffffff';

    const rectX = 50;
    const rectY = 50;
    const rectW = 700;
    const rectH = 1000;
    const radius = 30;

    ctx.beginPath();
    ctx.moveTo(rectX + radius, rectY);
    ctx.lineTo(rectX + rectW - radius, rectY);
    ctx.quadraticCurveTo(rectX + rectW, rectY, rectX + rectW, rectY + radius);
    ctx.lineTo(rectX + rectW, rectY + rectH - radius);
    ctx.quadraticCurveTo(rectX + rectW, rectY + rectH, rectX + rectW - radius, rectY + rectH);
    ctx.lineTo(rectX + radius, rectY + rectH);
    ctx.quadraticCurveTo(rectX, rectY + rectH, rectX, rectY + rectH - radius);
    ctx.lineTo(rectX, rectY + radius);
    ctx.quadraticCurveTo(rectX, rectY, rectX + radius, rectY);
    ctx.closePath();
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    ctx.fillStyle = '#0f172a';
    ctx.font = '900 42px "Inter", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STUDENT ENROLLMENT', width / 2, 130);

    ctx.fillStyle = '#10b981';
    ctx.font = '700 20px "Inter", Arial, sans-serif';
    ctx.fillText('SCAN TO FILL ENROLLMENT FORM', width / 2, 170);

    ctx.beginPath();
    ctx.moveTo(150, 210);
    ctx.lineTo(650, 210);
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#334155';
    ctx.font = '800 28px "Inter", Arial, sans-serif';
    const cName = collegeName || 'Our College';
    if (ctx.measureText(cName).width > 600) {
      ctx.font = '800 22px "Inter", Arial, sans-serif';
    }
    ctx.fillText(cName, width / 2, 270);

    ctx.fillStyle = '#64748b';
    ctx.font = '600 18px "Inter", Arial, sans-serif';
    ctx.fillText('NEW STUDENT REGISTRATION PORTAL', width / 2, 310);

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(150, 340, 500, 50);

    ctx.fillStyle = '#0ea5e9';
    ctx.font = '700 18px "Inter", Arial, sans-serif';
    ctx.fillText(`Batch ${new Date().getFullYear()}-${new Date().getFullYear() + 1}  •  All Branches`, width / 2, 372);

    ctx.lineWidth = 8;
    ctx.strokeStyle = '#10b981';
    const qrSize = 420;
    const qrX = (width - qrSize) / 2;
    const qrY = 460;

    ctx.beginPath();
    ctx.roundRect(qrX - 20, qrY - 20, qrSize + 40, qrSize + 40, 20);
    ctx.stroke();

    ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 16px "Inter", Arial, sans-serif';
    ctx.fillText('Powered by DigiCampusPro', width / 2, 980);

    resolve(canvas);
  });
};

export const downloadEnrollmentQr = async (canvasId, collegeName) => {
  const canvas = await generateEnrollmentQrCanvas(canvasId, collegeName);
  if (!canvas) return;
  const pngUrl = canvas.toDataURL('image/png').replace('image/png', 'image/octet-stream');
  const downloadLink = document.createElement('a');
  downloadLink.href = pngUrl;
  downloadLink.download = 'Enrollment_Form_QR.png';
  document.body.appendChild(downloadLink);
  downloadLink.click();
  document.body.removeChild(downloadLink);
  toast.success('QR Code downloaded!');
};

export const shareEnrollmentQr = async (canvasId, collegeName, publicUrl) => {
  const canvas = await generateEnrollmentQrCanvas(canvasId, collegeName);
  if (!canvas) return;

  canvas.toBlob(async (blob) => {
    if (!blob) return;
    try {
      const file = new File([blob], 'Enrollment_Form_QR.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'Student Enrollment Form QR',
          text: `Scan this QR code or use this link to complete your student enrollment form:\n${publicUrl}`,
          files: [file]
        });
      } else if (navigator.share) {
        await navigator.share({
          title: 'Student Enrollment Form Link',
          text: 'Complete your student enrollment registration form using this link:',
          url: publicUrl
        });
      } else {
        toast.error('Direct file sharing not supported on this browser. Downloading QR instead.');
        await downloadEnrollmentQr(canvasId, collegeName);
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.error('Error sharing QR', error);
        toast.error('Failed to share QR code.');
      }
    }
  }, 'image/png');
};

export const shareEnrollmentLinkWhatsApp = (publicUrl) => {
  const text = encodeURIComponent(`Hello! Please use this link to complete your student enrollment form for our college:\n\n${publicUrl}`);
  window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
};
