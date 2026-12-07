import { useState, useEffect } from 'react';
import { Eye, EyeOff, ExternalLink, Download, Smartphone, CheckCircle2, X, Monitor, Share2 } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { getApiBaseUrl } from '../utils/axiosInstance';
import { subscribePwaState, triggerPwaInstall } from '../utils/pwaInstall';

const Login = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [pwaState, setPwaState] = useState({ canInstall: false, isInstalled: false, isIos: false, isAndroid: false });
  const [showInstallHelpModal, setShowInstallHelpModal] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const unsubscribe = subscribePwaState(setPwaState);
    return unsubscribe;
  }, []);

  const handleDownloadApp = async () => {
    if (pwaState.canInstall) {
      const res = await triggerPwaInstall();
      if (res.outcome === 'accepted') {
        toast.success('App installation started! Check your home screen or desktop.');
        return;
      }
      if (res.outcome === 'dismissed') {
        return;
      }
    }
    setShowInstallHelpModal(true);
  };

  // If already logged in, redirect to dashboard
  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    if (token) {
      navigate('/dashboard', { replace: true });
    }
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const res = await axios.post(`${getApiBaseUrl()}/college-admin/login`, { username, password });
      
      localStorage.setItem('admin_token', res.data.token);
      localStorage.setItem('admin_info', JSON.stringify(res.data));
      window.dispatchEvent(new CustomEvent('auth_changed'));
      
      toast.success('Login successful!');
      
      // Redirect to the page they tried to access, or dashboard
      let from = location.state?.from || '/dashboard';
      if (from === '/dashboard') {
        const roleLower = (res.data.role || '').toLowerCase();
        if (roleLower === 'student') {
          from = '/student/dashboard';
        } else if (roleLower === 'teacher' || roleLower === 'teacher role') {
          from = '/teacher-portal/dashboard';
        } else if (roleLower === 'hostel' || roleLower.includes('warden')) {
          from = '/hostel-warden/dashboard';
        } else if (roleLower === 'mess manager' || roleLower === 'mess') {
          from = '/mess/dashboard';
        } else if (roleLower === 'librarian') {
          from = '/library/dashboard';
        }
      }
      navigate(from, { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Invalid credentials or server error');
    } finally {
      setLoading(false);
    }
  };

  /** Highlighted external attribution badge linking to DigiCoders. */
  const renderDigiCodersBadge = (compact = false) => (
    <a
      href="https://digicoders.in/"
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-accent border border-accent/70 shadow-[0_4px_16px_rgba(249,115,22,0.28)] backdrop-blur-sm transition-all duration-200 group ${
        compact ? 'px-3.5 py-1 mb-2.5' : 'px-4 py-1.5 mb-3'
      }`}
    >
      <span className={`text-white/90 font-semibold tracking-wide group-hover:text-white ${compact ? 'text-[11px]' : 'text-[12px]'}`}>
        By
      </span>
      <span className={`text-accent group-hover:text-white font-extrabold tracking-wide transition-colors ${compact ? 'text-[13px]' : 'text-[14px]'}`}>
        DigiCoders
      </span>
      <ExternalLink size={compact ? 12 : 13} className="text-accent group-hover:text-white transition-colors" />
    </a>
  );

  return (
    <div className="min-h-screen md:h-screen w-full md:overflow-hidden flex flex-col md:flex-row bg-[#F8F9FA] font-['Outfit']">
      
      {/* Left Sidebar Panel */}
      <div className="md:w-[40%] lg:w-[35%] h-full bg-sidebar text-white flex flex-col justify-between relative overflow-hidden hidden md:flex">
        <div className="z-10 flex flex-col items-center text-center mt-10 lg:mt-14 px-6">
          <div className="mb-4 bg-white rounded-2xl py-3 px-6 shadow-2xl border border-white/30 inline-flex items-center justify-center">
            <img 
              src="/DigiCampus Logo.png" 
              alt="DigiCampusPro Logo" 
              className="h-12 lg:h-14 w-auto max-w-[260px] object-contain"
            />
          </div>
          {renderDigiCodersBadge(false)}
          <p className="text-accent text-xs font-bold tracking-widest uppercase">Smart Campus • Bright Future</p>
          <p className="text-white/70 text-xs mt-1 font-medium">Enterprise College & Campus ERP</p>
        </div>

        {/* Building Image */}
        <div className="w-full relative z-10 flex justify-center items-end h-[50%] pb-10">
          <img 
            src="/images/sideImage.png" 
            alt="College Building" 
            className="w-[110%] max-w-none object-contain opacity-90 transform scale-[1.15]"
          />
        </div>
      </div>

      <div className="md:hidden bg-sidebar text-white py-10 px-6 flex flex-col items-center justify-center relative overflow-hidden">
        <div className="mb-3 bg-white rounded-xl py-2 px-4 shadow-xl border border-white/30 inline-flex items-center justify-center">
          <img 
            src="/DigiCampus Logo.png" 
            alt="DigiCampusPro Logo" 
            className="h-9 w-auto max-w-[200px] object-contain" 
          />
        </div>
        {renderDigiCodersBadge(true)}
        <p className="text-accent text-[11px] font-bold tracking-wider uppercase">Smart Campus • Bright Future</p>
      </div>

      {/* Right Login Panel */}
      <div className="flex-1 h-full flex flex-col justify-center items-center p-6 relative bg-[#F9FAFB]">
        <div className="w-full max-w-[480px] bg-white rounded-2xl p-8 lg:p-12 shadow-[0_4px_24px_rgb(0,0,0,0.03)] border border-gray-100 relative z-10">
          
          <div className="flex items-center gap-2.5 mb-6">
            <img src="/DigiCampus Logo.png" alt="DigiCampusPro" className="h-10 w-auto object-contain" />
          </div>

          <h2 className="text-[28px] font-bold text-primary mb-2 font-['Outfit']">Welcome!</h2>
          <p className="text-[#6B7280] mb-6 lg:mb-8 font-['Inter'] text-[15px]">Sign in to your DigiCampusPro portal account</p>

          <form onSubmit={handleLogin} className="space-y-4 lg:space-y-5">
            <div>
              <label className="block text-[13px] font-semibold text-[#4B5563] mb-1.5 font-['Inter']">Username / Email / App No.</label>
              <input 
                type="text" 
                placeholder="e.g. admin, email, or APP-2026-101"
                className="w-full px-4 py-2.5 lg:py-3 rounded-lg border border-gray-200 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all font-['Inter'] text-[14px] placeholder:text-[#9CA3AF]"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#4B5563] mb-1.5 font-['Inter']">Password / DOB</label>
              <div className="relative">
                <input 
                  type={showPassword ? "text" : "password"} 
                  placeholder="Enter password or DOB (YYYY-MM-DD)"
                  className="w-full px-4 py-2.5 lg:py-3 rounded-lg border border-gray-200 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all font-['Inter'] text-[14px] placeholder:text-[#9CA3AF] pr-12"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-gray-600 focus:outline-none"
                >
                  {showPassword ? <EyeOff size={18} strokeWidth={1.5} /> : <Eye size={18} strokeWidth={1.5} />}
                </button>
              </div>
            </div>

            {/* <div className="flex items-center justify-between pt-1 pb-1 lg:pt-2 lg:pb-2">
              <label className="flex items-center cursor-pointer group">
                <div className="relative flex items-center">
                  <input type="checkbox" className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary accent-primary cursor-pointer" />
                </div>
                <span className="ml-2 text-[13px] text-[#4B5563] font-['Inter'] font-medium group-hover:text-gray-800 transition-colors">Remember Me</span>
              </label>
              <a href="#" className="text-[13px] font-semibold text-primary hover:text-[#075340] transition-colors font-['Inter']">
                Forgot Password?
              </a>
            </div> */}

            <button 
              type="submit"
              disabled={loading}
              className="w-full bg-primary hover:bg-primary-hover disabled:bg-primary/70 text-white font-medium py-3 lg:py-3.5 rounded-lg transition-colors font-['Outfit'] text-[15px] mt-2 tracking-wide flex justify-center items-center"
            >
              {loading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'Login'}
            </button>
          </form>

          {/* Download / Install PWA App Option */}
          <div className="mt-4">
            {pwaState.isInstalled ? (
              <div className="w-full py-2.5 px-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-[13px] font-semibold flex items-center justify-center gap-2 font-['Inter']">
                <CheckCircle2 size={16} />
                DigiCampusPro App Installed
              </div>
            ) : (
              <button
                type="button"
                onClick={handleDownloadApp}
                className="w-full py-2.5 px-4 rounded-xl border border-primary/30 bg-primary/5 hover:bg-primary/10 text-primary font-semibold text-[13.5px] transition-all flex items-center justify-center gap-2 font-['Inter'] shadow-xs cursor-pointer"
              >
                <Download size={16} />
                Download App
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-primary/15 text-primary">
                  {pwaState.canInstall ? '1-Click Install' : 'Mobile & Desktop'}
                </span>
              </button>
            )}
          </div>

          {/* Footer inside form box */}
          <div className="mt-5 pt-4 border-t border-gray-100 text-center">
            <p className="text-gray-400 text-[12.5px] flex items-center justify-center gap-1.5 font-medium">
              Crafted with
              <span className="text-red-500 animate-pulse">♥</span>
              by
              <a
                href="https://DigiCoders.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-red-500 hover:text-red-600 underline underline-offset-2 transition-colors duration-200"
              >
                Team DigiCoders
              </a>
            </p>
          </div>

        </div>
      </div>

      {/* PWA Install Guide Modal (fallback when browser auto-prompt isn't active) */}
      {showInstallHelpModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4 font-['Inter']">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <img src="/pwa-192x192.png" alt="DigiCampusPro" className="w-11 h-11 rounded-xl border border-gray-200 shadow-xs" />
                <div>
                  <h3 className="text-[16px] font-bold text-gray-900 font-['Outfit']">Install DigiCampusPro App</h3>
                  <p className="text-[12px] text-gray-500">Use like a native app with instant notifications</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowInstallHelpModal(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 text-[13px] text-gray-700">
              {pwaState.isIos ? (
                <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 space-y-2">
                  <p className="font-bold text-blue-900 flex items-center gap-1.5">
                    <Share2 size={15} /> iPhone / iPad (Safari)
                  </p>
                  <ol className="list-decimal list-inside space-y-1 text-[12.5px] text-blue-800">
                    <li>Tap the <strong>Share</strong> icon in Safari bottom bar.</li>
                    <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                    <li>Tap <strong>Add</strong> in the top-right corner.</li>
                  </ol>
                </div>
              ) : (
                <>
                  <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100 space-y-1.5">
                    <p className="font-bold text-emerald-900 flex items-center gap-1.5">
                      <Smartphone size={15} /> Android (Chrome / Edge)
                    </p>
                    <p className="text-[12.5px] text-emerald-800">
                      Tap browser menu <strong>⋮</strong> (top-right) and select <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-1.5">
                    <p className="font-bold text-gray-900 flex items-center gap-1.5">
                      <Monitor size={15} /> Desktop (Chrome / Edge)
                    </p>
                    <p className="text-[12.5px] text-gray-600">
                      Click the <strong>Install icon</strong> in the browser address bar (or Menu <strong>⋮ → Cast, save, and share → Install page as app</strong>).
                    </p>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowInstallHelpModal(false)}
              className="mt-5 w-full bg-primary hover:bg-primary-hover text-white font-semibold py-2.5 rounded-xl text-[13.5px] transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default Login;
