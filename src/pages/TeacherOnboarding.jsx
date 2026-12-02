import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Copy, Check, MessageCircle, ExternalLink, Share2,
  Link as LinkIcon, QrCode, Download, ArrowLeft
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { checkPermission } from '../utils/checkPermission';
import AccessDenied from '../components/AccessDenied';
import toast from 'react-hot-toast';

const TeacherOnboarding = () => {
  const canViewTeacherOnboarding = checkPermission('Add Teacher') || checkPermission('View Teachers');
  const [copied, setCopied] = useState(false);

  if (!canViewTeacherOnboarding) {
    return <AccessDenied />;
  }

  const adminInfo = JSON.parse(localStorage.getItem('admin_info') || '{}');
  const collegeId = adminInfo?.collegeId || adminInfo?._id;
  const publicUrl = `${window.location.origin}/public/teacher/${collegeId}`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    toast.success('Teacher registration link copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const shareOnWhatsApp = () => {
    const text = encodeURIComponent(
      `Hello! Please use this link to complete your Teacher Onboarding / Faculty Registration form for ${adminInfo?.collegeName || 'our college'}:\n\n${publicUrl}`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const generateCompositeCanvas = () => {
    return new Promise((resolve) => {
      const qrCanvas = document.getElementById('teacher-qr-code-canvas');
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

      ctx.beginPath();
      ctx.roundRect(50, 50, 700, 1000, 30);
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      ctx.fillStyle = '#0f172a';
      ctx.font = '900 40px "Inter", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FACULTY ONBOARDING', width / 2, 130);

      ctx.fillStyle = '#10b981';
      ctx.font = '700 20px "Inter", Arial, sans-serif';
      ctx.fillText('SCAN TO FILL TEACHER REGISTRATION FORM', width / 2, 170);

      ctx.beginPath();
      ctx.moveTo(150, 210);
      ctx.lineTo(650, 210);
      ctx.strokeStyle = '#f1f5f9';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#334155';
      ctx.font = '800 28px "Inter", Arial, sans-serif';
      const cName = adminInfo?.collegeName || 'Our College';
      if (ctx.measureText(cName).width > 600) {
        ctx.font = '800 22px "Inter", Arial, sans-serif';
      }
      ctx.fillText(cName, width / 2, 270);

      ctx.fillStyle = '#64748b';
      ctx.font = '600 18px "Inter", Arial, sans-serif';
      ctx.fillText('TEACHER SELF-REGISTRATION PORTAL', width / 2, 310);

      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(150, 340, 500, 50);

      ctx.fillStyle = '#0ea5e9';
      ctx.font = '700 18px "Inter", Arial, sans-serif';
      ctx.fillText('All Departments  •  Verified by Administration', width / 2, 372);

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

  const downloadQR = async () => {
    const canvas = await generateCompositeCanvas();
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png').replace('image/png', 'image/octet-stream');
    const downloadLink = document.createElement('a');
    downloadLink.href = pngUrl;
    downloadLink.download = 'Teacher_Registration_QR.png';
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    toast.success('Teacher QR Code downloaded!');
  };

  const shareQR = async () => {
    const canvas = await generateCompositeCanvas();
    if (!canvas) return;

    canvas.toBlob(async (blob) => {
      if (!blob) return;
      try {
        const file = new File([blob], 'Teacher_Registration_QR.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'Teacher Registration Form QR',
            text: 'Scan this QR code to open our teacher registration form.',
            files: [file],
          });
        } else {
          toast.error('Direct sharing not supported on this browser. Please download the QR code instead.');
        }
      } catch (error) {
        if (error.name !== 'AbortError') {
          toast.error('Failed to share QR code.');
        }
      }
    }, 'image/png');
  };

  return (
    <div className="space-y-6 font-['Inter']">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-800 tracking-tight">Teacher Registration Link &amp; QR</h1>
          <p className="text-[13px] text-gray-500 font-medium mt-1">
            Share the public registration link or QR code with faculty members to onboard them.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/teachers"
            className="px-4 py-2 bg-white border border-gray-200 rounded-xl text-[13px] font-semibold text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1.5"
          >
            <ArrowLeft size={15} /> Teachers Directory
          </Link>
          <Link
            to="/teachers?tab=requests"
            className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-xl text-[13px] font-semibold inline-flex items-center gap-1.5"
          >
            Pending Approvals
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 max-w-3xl mx-auto text-center">
        <div className="mb-6 inline-flex items-center justify-center p-3 rounded-2xl bg-white shadow-md border border-gray-100">
          <img src="/DigiCampus Logo.png" alt="DigiCampusPro Logo" className="h-10 w-auto object-contain" />
        </div>

        <h2 className="text-xl font-bold text-gray-800 mb-2">Automated Teacher Onboarding Link</h2>
        <p className="text-[13px] text-gray-500 mb-8 max-w-lg mx-auto leading-relaxed">
          Teachers can submit their own profile, qualification, experience, and photo using this public link or QR code. Submitted entries appear under <b>Onboarding Requests</b> in Teachers Management for your verification and approval.
        </p>

        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 flex items-center justify-between gap-4 mb-8 text-left">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="bg-white p-2 rounded-lg border border-gray-100 shadow-sm flex-shrink-0">
              <LinkIcon size={18} className="text-gray-400" />
            </div>
            <p className="text-[13px] font-medium text-gray-700 truncate font-mono">{publicUrl}</p>
          </div>
          <button
            type="button"
            onClick={copyToClipboard}
            className="px-4 py-2 bg-white border border-gray-200 rounded-lg text-[12px] font-bold text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2 flex-shrink-0"
          >
            {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
          <button
            type="button"
            onClick={shareOnWhatsApp}
            className="px-6 py-3 bg-[#25D366] hover:bg-[#128C7E] text-white rounded-xl text-[13px] font-bold shadow-md shadow-[#25D366]/20 transition-colors flex items-center gap-2 w-full sm:w-auto justify-center"
          >
            <MessageCircle size={18} /> Share via WhatsApp
          </button>

          <a
            href={publicUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-3 bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 rounded-xl text-[13px] font-bold transition-colors flex items-center gap-2 w-full sm:w-auto justify-center"
          >
            Preview Form <ExternalLink size={16} />
          </a>
        </div>

        {/* QR Code Section */}
        <div className="border-t border-gray-100 pt-8 mt-4 flex flex-col items-center">
          <h3 className="text-sm font-bold text-gray-800 mb-6 flex items-center gap-2">
            <QrCode size={18} className="text-primary" /> Scan QR Code for Teacher Registration
          </h3>
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 inline-block mb-6">
            <QRCodeCanvas
              id="teacher-qr-code-canvas"
              value={publicUrl}
              size={180}
              bgColor="#ffffff"
              fgColor="#022a36"
              level="H"
              includeMargin={false}
            />
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={downloadQR}
              className="px-5 py-2.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg text-[12px] font-bold transition-colors flex items-center gap-2"
            >
              <Download size={14} /> Download QR
            </button>
            <button
              type="button"
              onClick={shareQR}
              className="px-5 py-2.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg text-[12px] font-bold transition-colors flex items-center gap-2"
            >
              <Share2 size={14} /> Share QR
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeacherOnboarding;
