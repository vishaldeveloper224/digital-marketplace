import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, Mail, Lock, User, Store, ArrowLeft } from 'lucide-react';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSeller, setIsSeller] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (password !== confirmPassword) {
      return setError('Passwords do not match');
    }
    if (!acceptedTerms) {
      return setError('You must accept the Terms and Conditions');
    }

    try {
      setError('');
      setLoading(true);
      const role = isSeller ? 'seller' : 'buyer';
      const { error } = await signUp(email, password, name, role);
      if (error) throw error;
      
      // Redirect directly to products marketplace
      navigate('/products');
    } catch (err) {
      setError(err.message || 'Failed to create an account');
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

      {/* Left side - Register Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-transparent relative h-full overflow-hidden">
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
                Hello, Join Us
              </h1>
              <p className="text-slate-400 text-xs font-semibold">Hey, fill in the credentials to create your place</p>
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
                    <User size={16} />
                  </span>
                  <input 
                    type="text"
                    required
                    className="w-full pl-10 pr-4 py-2 border border-slate-200 focus:border-[#6366f1] focus:ring-1 focus:ring-[#6366f1] rounded-xl text-sm bg-white focus:outline-none transition-all placeholder-slate-400 text-slate-800"
                    placeholder="John Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              </div>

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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                      <Lock size={16} />
                    </span>
                    <input 
                      type={showPassword ? "text" : "password"}
                      required
                      className="w-full pl-10 pr-4 py-2 border border-slate-200 focus:border-[#6366f1] focus:ring-1 focus:ring-[#6366f1] rounded-xl text-sm bg-white focus:outline-none transition-all placeholder-slate-400 text-slate-800"
                      placeholder="Password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                      <Lock size={16} />
                    </span>
                    <input 
                      type={showPassword ? "text" : "password"}
                      required
                      className="w-full pl-10 pr-4 py-2 border border-slate-200 focus:border-[#6366f1] focus:ring-1 focus:ring-[#6366f1] rounded-xl text-sm bg-white focus:outline-none transition-all placeholder-slate-400 text-slate-800"
                      placeholder="Confirm Password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end">
                <button 
                  type="button"
                  className="text-[11px] text-slate-400 hover:text-slate-600 transition-colors flex items-center font-bold"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={13} className="mr-1" /> : <Eye size={13} className="mr-1" />}
                  {showPassword ? 'Hide passwords' : 'Show passwords'}
                </button>
              </div>

              {/* Seller Option Card */}
              <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl">
                <label className="flex items-start cursor-pointer">
                  <div className="flex items-center h-5">
                    <input 
                      type="checkbox" 
                      className="w-4 h-4 text-[#6366f1] bg-white border-slate-300 rounded focus:ring-[#6366f1] cursor-pointer"
                      checked={isSeller}
                      onChange={(e) => setIsSeller(e.target.checked)}
                    />
                  </div>
                  <div className="ml-2.5 text-xs">
                    <span className="font-bold text-slate-700 flex items-center text-[13px]">
                      <Store size={14} className="mr-1 text-[#6366f1]" /> Register as a Seller
                    </span>
                    <p className="text-slate-400 text-[10px] mt-0.5 font-medium leading-tight">I want to sell digital products on DigiMarket.</p>
                  </div>
                </label>
              </div>

              {/* Terms Option Card */}
              <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl">
                <label className="flex items-start cursor-pointer">
                  <div className="flex items-center h-5">
                    <input 
                      type="checkbox" 
                      id="terms"
                      required
                      className="w-4 h-4 text-[#6366f1] bg-white border-slate-300 rounded focus:ring-[#6366f1] cursor-pointer"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                    />
                  </div>
                  <div className="ml-2.5 text-xs">
                    <span className="font-bold text-slate-700 flex items-center text-[13px]">
                      <svg className="w-3.5 h-3.5 mr-1 text-[#6366f1]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                        <polyline points="14 2 14 8 20 8"></polyline>
                        <line x1="16" y1="13" x2="8" y2="13"></line>
                        <line x1="16" y1="17" x2="8" y2="17"></line>
                        <polyline points="10 9 9 9 8 9"></polyline>
                      </svg> 
                      Terms & Conditions
                    </span>
                    <p className="text-slate-400 text-[10px] mt-0.5 font-medium leading-tight">
                      I agree to the platform <Link to="/legal#terms" className="text-[#6366f1] hover:underline font-bold">Terms of Service & Rules</Link>.
                    </p>
                  </div>
                </label>
              </div>

              <button 
                type="submit" 
                disabled={loading}
                className="w-auto px-10 py-2.5 bg-[#6366f1] hover:bg-[#5053e1] text-white rounded-xl font-bold text-sm transition-all shadow-md shadow-[#6366f1]/20 disabled:opacity-50 flex items-center justify-center mt-1"
              >
                {loading ? 'Creating account...' : 'Create Account'}
              </button>
            </form>
          </div>

          {/* Bottom Sign In Link */}
          <div className="text-xs text-slate-400 font-medium pt-3 border-t border-slate-100">
            <span>Already have an account? </span>
            <Link to="/login" className="text-[#6366f1] font-bold hover:underline ml-1">
              Sign In
            </Link>
          </div>
        </div>
      </div>

      {/* Right side - Animated Cartoon Illustration Panel */}
      <div className="hidden lg:flex w-1/2 h-full bg-transparent relative items-center justify-center p-12 overflow-hidden select-none">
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
            src="/register-cartoon.png?v=2" 
            alt="Registration Character Illustration" 
            className="w-full h-full object-contain"
          />
        </div>
      </div>

    </div>
  );
}
