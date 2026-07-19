import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, Mail, Lock, ArrowLeft } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setError('');
      setLoading(true);
      const { error } = await signIn(email, password);
      if (error) throw error;
      navigate('/products');
    } catch (err) {
      setError(err.message || 'Failed to sign in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen overflow-hidden flex bg-white font-sans relative">
      {/* Page-wide seamless background grid */}
      <div className="absolute inset-0 bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:24px_24px] opacity-[0.03] pointer-events-none z-0"></div>
      
      {/* Floating animation styles */}
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
        .animate-float {
          animation: float 4s ease-in-out infinite;
        }
        @keyframes float-reverse {
          0%, 100% { transform: translateY(-12px) rotate(1deg); }
          50% { transform: translateY(0px) rotate(-1deg); }
        }
        .animate-float-reverse {
          animation: float-reverse 6s ease-in-out infinite;
        }
        @keyframes float-sideways {
          0%, 100% { transform: translateX(0px) translateY(0px); }
          50% { transform: translateX(8px) translateY(-4px); }
        }
        .animate-float-sideways {
          animation: float-sideways 5s ease-in-out infinite;
        }
      `}</style>

      {/* Left side - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-transparent relative h-full overflow-hidden">
        {/* Colorful background glowing blobs */}
        <div className="absolute top-12 left-12 w-48 h-48 bg-indigo-200/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-12 right-12 w-56 h-56 bg-purple-200/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="max-w-[380px] w-full space-y-6 relative z-10">
          
          {/* Back to Home Button (Card style) */}
          <Link 
            to="/" 
            className="group inline-flex items-center space-x-1.5 px-3 py-1.5 bg-slate-50/80 hover:bg-slate-100/80 border border-slate-100 hover:border-slate-200 rounded-xl text-xs text-slate-500 hover:text-primary transition-all shadow-sm hover:shadow self-start mb-2"
          >
            <ArrowLeft size={13} className="group-hover:-translate-x-0.5 transition-transform text-[#6366f1]" />
            <span className="font-bold">Back to Home</span>
          </Link>

          {/* Top Branding Logo */}
          <Link to="/" className="flex items-center space-x-2.5 self-start">
            <div className="w-9 h-9 flex items-center justify-center bg-gradient-to-tr from-primary to-purple-600 rounded-xl shadow-md shadow-primary/20">
              <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="currentColor" fillOpacity="0.8"/>
                <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.5"/>
              </svg>
            </div>
            <span className="text-xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-primary to-purple-600">
              DigiMarket
            </span>
          </Link>

          {/* Mid Container */}
          <div className="space-y-4">
            <div className="space-y-1">
              <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
                Hello, Welcome Back
              </h1>
              <p className="text-slate-400 text-xs font-semibold">Hey, welcome back to your special place</p>
            </div>

            {error && (
              <div className="bg-red-50/80 border border-red-200 text-red-600 p-3 rounded-xl text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="space-y-1">
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                    <Mail size={16} />
                  </span>
                  <input 
                    type="email"
                    required
                    className="w-full pl-10 pr-4 py-2 border border-slate-200 focus:border-[#6366f1] focus:ring-1 focus:ring-[#6366f1] rounded-xl text-sm bg-white focus:outline-none transition-all placeholder-slate-400 text-slate-800"
                    placeholder="stanley@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                    <Lock size={16} />
                  </span>
                  <input 
                    type="password"
                    required
                    className="w-full pl-10 pr-4 py-2 border border-slate-200 focus:border-[#6366f1] focus:ring-1 focus:ring-[#6366f1] rounded-xl text-sm bg-white focus:outline-none transition-all placeholder-slate-400 text-slate-800"
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs font-bold mt-1">
                <label className="flex items-center space-x-2 text-slate-400 cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    className="w-4 h-4 text-[#6366f1] border-slate-200 rounded focus:ring-[#6366f1] cursor-pointer"
                  />
                  <span>Remember me</span>
                </label>
                <a href="#" className="text-slate-400 hover:text-slate-600 transition-colors">
                  Forgot Password?
                </a>
              </div>

              <button 
                type="submit" 
                disabled={loading}
                className="w-auto px-10 py-2.5 bg-[#6366f1] hover:bg-[#5053e1] text-white rounded-xl font-bold text-sm transition-all shadow-md shadow-[#6366f1]/20 disabled:opacity-50 flex items-center justify-center mt-1"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          </div>

          {/* Bottom Sign Up Link */}
          <div className="text-xs text-slate-400 font-medium pt-3 border-t border-slate-100">
            <span>Don't have an account? </span>
            <Link to="/register" className="text-[#6366f1] font-bold hover:underline ml-1">
              Sign Up
            </Link>
          </div>
        </div>
      </div>

      {/* Right side - Animated Cartoon Illustration Panel */}
      <div className="hidden lg:flex w-1/2 h-full bg-transparent relative items-center justify-center p-12 overflow-hidden select-none">
        {/* Colorful background glowing blobs */}
        <div className="absolute top-12 right-12 w-64 h-64 bg-indigo-200/25 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-12 left-12 w-72 h-72 bg-purple-200/20 rounded-full blur-3xl pointer-events-none"></div>
        
        {/* Floating Glassmorphism Badge 1 - SaaS Codebase (Top Left) */}
        <div className="absolute top-[12%] left-[6%] z-10 bg-white/70 backdrop-blur-md border border-slate-100 p-2.5 rounded-2xl shadow-lg shadow-slate-100/50 flex items-center space-x-2 animate-float-reverse">
          <div className="w-7 h-7 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-500">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
            </svg>
          </div>
          <div>
            <span className="block text-[11px] font-bold text-slate-700 leading-tight">Verified Code</span>
            <span className="block text-[8px] font-semibold text-slate-400">Clean Files Only</span>
          </div>
        </div>

        {/* Floating Glassmorphism Badge 2 - Escrow Protection (Top Right) */}
        <div className="absolute top-[10%] right-[6%] z-10 bg-white/70 backdrop-blur-md border border-slate-100 p-2.5 rounded-2xl shadow-lg shadow-slate-100/50 flex items-center space-x-2 animate-float">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
            </svg>
          </div>
          <div>
            <span className="block text-[11px] font-bold text-slate-700 leading-tight">Escrow Protected</span>
            <span className="block text-[8px] font-semibold text-slate-400">Secure Payments</span>
          </div>
        </div>

        {/* Floating Glassmorphism Badge 3 - Seller Rating (Middle Left) */}
        <div className="absolute top-[44%] left-[4%] z-10 bg-white/70 backdrop-blur-md border border-slate-100 p-2.5 rounded-2xl shadow-lg shadow-slate-100/50 flex items-center space-x-2 animate-float-sideways">
          <div className="w-7 h-7 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-500">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
            </svg>
          </div>
          <div>
            <span className="block text-[11px] font-bold text-slate-700 leading-tight">Top Rated</span>
            <span className="block text-[8px] font-semibold text-slate-400">5-Star Sellers</span>
          </div>
        </div>

        {/* Floating Glassmorphism Badge 4 - Secure API Keys (Middle Right) */}
        <div className="absolute top-[42%] right-[4%] z-10 bg-white/70 backdrop-blur-md border border-slate-100 p-2.5 rounded-2xl shadow-lg shadow-slate-100/50 flex items-center space-x-2 animate-float-reverse">
          <div className="w-7 h-7 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-500">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
            </svg>
          </div>
          <div>
            <span className="block text-[11px] font-bold text-slate-700 leading-tight">Licensing API</span>
            <span className="block text-[8px] font-semibold text-slate-400">Secure Product Keys</span>
          </div>
        </div>

        {/* Floating Glassmorphism Badge 5 - Instant Delivery (Bottom Left) */}
        <div className="absolute bottom-[10%] left-[6%] z-10 bg-white/70 backdrop-blur-md border border-slate-100 p-2.5 rounded-2xl shadow-lg shadow-slate-100/50 flex items-center space-x-2 animate-float">
          <div className="w-7 h-7 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
          </div>
          <div>
            <span className="block text-[11px] font-bold text-slate-700 leading-tight">Fast Delivery</span>
            <span className="block text-[8px] font-semibold text-slate-400">Instant Download</span>
          </div>
        </div>

        {/* Floating Glassmorphism Badge 6 - Lowest Rates (Bottom Right) */}
        <div className="absolute bottom-[12%] right-[6%] z-10 bg-white/70 backdrop-blur-md border border-slate-100 p-2.5 rounded-2xl shadow-lg shadow-slate-100/50 flex items-center space-x-2 animate-float-sideways">
          <div className="w-7 h-7 rounded-lg bg-pink-500/10 flex items-center justify-center text-pink-500">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.214-.133c1.177-.73 2.93-.73 4.107 0l.214.133L12 18m0-12c-1.177 0-2.93.007-4.107.728L7.5 7.182 12 9m0-3c1.177 0 2.93.007 4.107.728l.393.242L12 9m0 0c-1.177 0-2.93-.007-4.107-.728L7.5 8M12 9v9" />
            </svg>
          </div>
          <div>
            <span className="block text-[11px] font-bold text-slate-700 leading-tight">Low Commission</span>
            <span className="block text-[8px] font-semibold text-slate-400">Lowest Industry Rate</span>
          </div>
        </div>

        {/* Cartoon character container with float animation */}
        <div className="max-w-[420px] w-full aspect-square relative animate-float">
          <img 
            src="/login-cartoon.png?v=2" 
            alt="AI Character Illustration" 
            className="w-full h-full object-contain"
          />
        </div>
      </div>

    </div>
  );
}
