import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { ArrowRight, Search, Globe, Smartphone, Code, Box, Terminal, Database, MessageSquare, Layout, ShoppingBag, Users, TrendingUp, ShieldCheck, Check, Zap } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/ui/ProductCard';

export default function Home() {
  const [products, setProducts] = useState([]);
  const { user } = useAuth();
  const navigate = useNavigate();



  useEffect(() => {
    const isPlaceholder = false;
    if (isPlaceholder) {
      const customProducts = JSON.parse(localStorage.getItem('digimarket_custom_products') || '[]');
      setProducts(customProducts);
      return;
    }

    const fetchLiveProducts = async () => {
      try {
        const { data, error } = await supabase
          .from('products')
          .select('*, profiles:seller_id(full_name)');
        
        if (error) throw error;
        
        const mapped = (data || []).map(p => ({
          id: p.id,
          title: p.title,
          price: Number(p.price),
          category: p.category,
          image: p.image || null,
          seller: p.profiles?.full_name || 'Seller',
          seller_id: p.seller_id
        }));
        
        setProducts(mapped);
      } catch (err) {
        console.error('Error fetching live products:', err.message);
      }
    };

    fetchLiveProducts();
  }, []);

  const categories = [
    { icon: Globe, name: 'Websites', count: '1.2k+', color: 'from-blue-500 to-cyan-400' },
    { icon: Smartphone, name: 'Play Console', count: '800+', color: 'from-purple-500 to-pink-500' },
    { icon: Code, name: 'App Source Code', count: '3.5k+', color: 'from-emerald-500 to-teal-400' },
    { icon: Box, name: 'SaaS Products', count: '450+', color: 'from-orange-500 to-yellow-400' },
    { icon: Terminal, name: 'Scripts', count: '2.1k+', color: 'from-indigo-500 to-blue-500' },
    { icon: Layout, name: 'Templates', count: '5.4k+', color: 'from-pink-500 to-rose-400' },
    { icon: Database, name: 'APIs', count: '320+', color: 'from-cyan-500 to-blue-500' },
    { icon: MessageSquare, name: 'Telegram', count: '890+', color: 'from-blue-400 to-indigo-400' },
  ];

  return (
    <div className="min-h-screen pt-16 relative bg-[#F8FAFC]">
      {/* Global Background Grid Lines for Entire Home Page */}
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_95%,rgba(99,102,241,0.025)_95%)] bg-[size:100%_40px] pointer-events-none z-0"></div>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-16 lg:py-24 bg-transparent z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          
          {/* Custom CSS animations and 3D transforms */}
          <style>{`
            @keyframes float-slow {
              0%, 100% { transform: translateY(0px) rotate(0deg); }
              50% { transform: translateY(-10px) rotate(1deg); }
            }
            @keyframes float-delayed {
              0%, 100% { transform: translateY(-5px) rotate(-1deg); }
              50% { transform: translateY(5px) rotate(1deg); }
            }
            .animate-float-slow {
              animation: float-slow 7s ease-in-out infinite;
            }
            .animate-float-delayed {
              animation: float-delayed 6s ease-in-out infinite;
            }
            .perspective-container {
              perspective: 1200px;
            }
            .laptop-3d {
              transform: rotateY(-18deg) rotateX(15deg) rotateZ(4deg);
              transform-style: preserve-3d;
            }
          `}</style>

          <div className="grid lg:grid-cols-12 gap-12 items-center">
            
            {/* Left Column - Copy */}
            <div className="lg:col-span-5 text-left space-y-8 max-w-xl">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
                The Premium Digital <br/>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-purple-500">
                  Marketplace
                </span>
              </h1>
              <p className="text-lg text-slate-500 leading-relaxed">
                Discover a curated catalog of high-quality website templates, source codes, mobile apps, SaaS scripts, and digital services. All transactions are protected under our secure Escrow system.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4 pt-2">
                <Link to="/products" className="bg-primary hover:bg-primary-hover text-white px-8 py-3.5 rounded-xl font-bold text-sm transition-all shadow-[0_4px_20px_rgba(99,102,241,0.3)] hover:shadow-[0_4px_35px_rgba(99,102,241,0.5)] flex items-center justify-center space-x-2">
                  <span>Explore Catalog</span>
                  <ArrowRight size={16} />
                </Link>
                <Link to="/register?role=seller" className="glass-panel px-8 py-3.5 rounded-xl font-bold text-sm bg-white/40 hover:bg-white/80 border border-slate-200/60 transition-all flex items-center justify-center">
                  Become a Seller
                </Link>
              </div>
            </div>

            {/* Right Column - Coded Floating Laptop Mockup Element (Directly on Page Background) */}
            <div className="lg:col-span-7 min-h-[480px] flex items-center justify-center relative overflow-hidden">

              {/* Tilted 3D Laptop container */}
              <div className="perspective-container relative w-full max-w-[460px] animate-float-slow">
                
                {/* 1. LAPTOP LID / SCREEN (tilted back) */}
                <div className="laptop-3d flex flex-col items-center">
                  
                  {/* Laptop Screen Body */}
                  <div className="w-[280px] sm:w-[380px] h-[180px] sm:h-[245px] bg-[#0F172A] rounded-t-xl border-[5px] border-[#1E293B] relative shadow-2xl overflow-hidden flex flex-col">
                    {/* Screen Content - Dashboard Mockup */}
                    <div className="w-full h-full p-2 text-[7px] text-slate-400 bg-white flex flex-col font-sans">
                      
                      {/* Dashboard Header */}
                      <div className="flex justify-between items-center pb-1.5 border-b border-slate-100 mb-2">
                        <div className="flex items-center space-x-2">
                          <div className="w-2.5 h-2.5 rounded bg-slate-100"></div>
                          <span className="text-[6px] font-bold text-slate-700">Creator Panel</span>
                        </div>
                        <div className="bg-slate-50 border border-slate-200/50 px-2 py-0.5 rounded text-[5px]">Search...</div>
                        <div className="w-3 h-3 rounded-full bg-slate-200"></div>
                      </div>

                      {/* Dashboard Content columns */}
                      <div className="flex flex-grow gap-2 overflow-hidden">
                        {/* mini sidebar */}
                        <div className="w-1/5 border-r border-slate-100 pr-1 space-y-1 py-0.5 font-semibold text-[5px] text-slate-400">
                          <div className="bg-indigo-50 text-indigo-600 px-1 py-0.5 rounded">Dashboard</div>
                          <div className="px-1 py-0.5">Campaigns</div>
                          <div className="px-1 py-0.5">Payments</div>
                        </div>

                        {/* main mini grid */}
                        <div className="flex-grow space-y-2 overflow-hidden">
                          <div className="grid grid-cols-3 gap-1">
                            <div className="bg-slate-50 border border-slate-100 p-1 rounded-sm">
                              <span className="text-[4px] block uppercase text-slate-400">Sign-ups</span>
                              <span className="font-extrabold text-slate-800 text-[7px]">3,493 <span className="text-green-500 font-bold">▲</span></span>
                            </div>
                            <div className="bg-slate-50 border border-slate-100 p-1 rounded-sm">
                              <span className="text-[4px] block uppercase text-slate-400">Purchases</span>
                              <span className="font-extrabold text-slate-800 text-[7px]">3,206 <span className="text-red-500 font-bold">▼</span></span>
                            </div>
                            <div className="bg-slate-50 border border-slate-100 p-1 rounded-sm">
                              <span className="text-[4px] block uppercase text-slate-400">Follow rate</span>
                              <span className="font-extrabold text-slate-800 text-[7px]">1,007 <span className="text-green-500 font-bold">▲</span></span>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-1.5">
                            <div className="bg-slate-50 border border-slate-100 p-1 rounded-sm flex items-center justify-between">
                              <span className="text-[5px] font-bold text-slate-700">Completed Orders</span>
                              <div className="w-6 h-6 rounded-full border-4 border-indigo-500 border-t-transparent flex items-center justify-center font-extrabold text-[5px]">98%</div>
                            </div>
                            <div className="bg-slate-50 border border-slate-100 p-1 rounded-sm space-y-1">
                              <span className="text-[4px] uppercase text-slate-400 block font-bold">Earned value</span>
                              <div className="h-4 bg-indigo-100/50 rounded-xs relative overflow-hidden">
                                <div className="absolute inset-x-0 bottom-0 bg-indigo-500 h-[60%]"></div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 2. LAPTOP KEYBOARD BASE */}
                  <div className="w-[306px] sm:w-[416px] h-[10px] sm:h-[12px] bg-[#64748B] rounded-b-xl border-t-2 border-[#94A3B8] shadow-2xl relative">
                    <div className="absolute top-[1px] left-1/2 -translate-x-1/2 w-16 sm:w-20 h-1 sm:h-1.5 bg-[#475569] rounded-b-xs"></div>
                  </div>
                </div>

              </div>

              {/* 3. FLOATING GLASS SOCIAL MEDIA ICONS */}
              {/* Instagram Floating Icon - Right bottom */}
              <div className="absolute bottom-10 right-6 sm:right-12 w-14 h-14 sm:w-16 sm:h-16 backdrop-blur-md bg-white/60 border border-slate-200/50 shadow-xl rounded-2xl flex items-center justify-center animate-float-delayed z-20">
                <svg className="w-7 h-7 sm:w-8 sm:h-8 text-pink-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                </svg>
              </div>

              {/* Youtube Floating Icon - Right top */}
              <div className="absolute top-10 right-6 sm:right-12 w-12 h-12 sm:w-14 sm:h-14 backdrop-blur-md bg-white/60 border border-slate-200/50 shadow-xl rounded-xl flex items-center justify-center animate-float-slow z-20">
                <svg className="w-6 h-6 sm:w-7 sm:h-7 text-red-600 fill-current" viewBox="0 0 24 24">
                  <path d="M23.5 6.2c-.3-1.1-1.1-1.9-2.2-2.2C19.3 3.5 12 3.5 12 3.5s-7.3 0-9.3.5c-1.1.3-1.9 1.1-2.2 2.2C0 8.2 0 12 0 12s0 3.8.5 5.8c.3 1.1 1.1 1.9 2.2 2.2 2 1 9.3 1 9.3 1s7.3 0 9.3-.5c1.1-.3 1.9-1.1 2.2-2.2.5-2 .5-5.8.5-5.8s0-3.8-.5-5.8zM9.5 15.5V8.5l6.5 3.5-6.5 3.5z" />
                </svg>
              </div>

              {/* TikTok Floating Icon - Left bottom */}
              <div className="absolute bottom-10 left-6 sm:left-12 w-12 h-12 sm:w-14 sm:h-14 backdrop-blur-md bg-white/60 border border-slate-200/50 shadow-xl rounded-xl flex items-center justify-center animate-float-slow z-20">
                {/* TikTok custom path */}
                <svg className="w-6 h-6 sm:w-7 sm:h-7 text-slate-800 fill-current" viewBox="0 0 24 24">
                  <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.17-2.86-.74-3.94-1.72-.49-.44-.9-.97-1.24-1.55v7.27c.07 1.64-.33 3.32-1.32 4.63-1.07 1.48-2.82 2.37-4.63 2.39-1.89.08-3.81-.66-5.01-2.11-1.33-1.56-1.73-3.85-1.01-5.79.62-1.72 2.12-3.09 3.92-3.51.52-.13 1.06-.18 1.6-.19v3.94c-.4.04-.81.16-1.16.37-.8.46-1.29 1.36-1.22 2.28.06.96.69 1.84 1.6 2.1 1 .31 2.14-.11 2.66-1 .44-.71.51-1.58.48-2.4V.02h.02z"/>
                </svg>
              </div>

            </div>

          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-20 bg-transparent relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Centered decorated header */}
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <span className="inline-flex items-center space-x-1 bg-indigo-50 border border-indigo-100 text-primary text-[9px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">
              <span>🏷️ Curated Selection</span>
            </span>
            <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">Browse Categories</h2>
            <p className="text-slate-500 text-sm">Find exactly what you need from our curated collections</p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
            {categories.map((cat, i) => (
              <Link to={`/products?category=${cat.name}`} key={i} className="glass-panel p-6 flex flex-col items-center justify-center text-center cursor-pointer group hover:border-primary/30 relative overflow-hidden">
                <div className={`absolute inset-0 bg-gradient-to-br ${cat.color} opacity-0 group-hover:opacity-10 transition-opacity duration-300`}></div>
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${cat.color} p-[1px] mb-4 group-hover:-translate-y-1 transition-transform duration-300 shadow-lg`}>
                  <div className="w-full h-full bg-card rounded-2xl flex items-center justify-center">
                    <cat.icon size={26} className="text-foreground" />
                  </div>
                </div>
                <h3 className="text-lg font-bold group-hover:text-primary transition-colors">{cat.name}</h3>
                <p className="text-sm text-foreground/60 mt-1 font-medium">{cat.count} items</p>
              </Link>
            ))}
          </div>

          {/* Centered Action Button */}
          <div className="flex justify-center">
            <Link to="/categories" className="glass-panel bg-white hover:bg-slate-50 border border-slate-200/60 px-6 py-3 rounded-xl text-xs font-bold shadow-sm hover:shadow-md transition-all flex items-center text-slate-700 space-x-2">
              <span>View all categories</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      {products.length > 0 && (
        <section className="py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            
            {/* Centered decorated header */}
            <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
              <span className="inline-flex items-center space-x-1 bg-purple-50 border border-purple-100 text-purple-600 text-[9px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">
                <span>✨ Hand-Picked Items</span>
              </span>
              <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">Featured Products</h2>
              <p className="text-slate-500 text-sm">Hand-picked premium digital assets for your next project</p>
            </div>

            <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-6 mb-12">
              {products.slice(0, 4).map(product => (
                <ProductCard key={`featured-${product.id}`} product={product} />
              ))}
            </div>

            {/* Centered Action Button */}
            <div className="flex justify-center">
              <Link to="/products" className="glass-panel bg-white hover:bg-slate-50 border border-slate-200/60 px-6 py-3 rounded-xl text-xs font-bold shadow-sm hover:shadow-md transition-all flex items-center text-slate-700 space-x-2">
                <span>Explore all products</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Stats Section */}
      <section className="py-20 relative overflow-hidden bg-transparent border-t border-slate-100 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          
          {/* Coded Section Header Decoration */}
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <span className="inline-flex items-center space-x-1 bg-indigo-50 border border-indigo-100 text-primary text-[10px] font-bold px-3 py-1.5 rounded-full uppercase tracking-wider">
              <span>📊 Platform Milestones</span>
            </span>
            <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">
              Empowering Digital Commerce
            </h2>
            <p className="text-slate-500 text-sm leading-relaxed">
              We provide the secure infrastructure, licensing systems, and escrow safety layers that allow developers and digital product buyers to trade with absolute confidence.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Card 1 - Digital Products */}
            <div className="glass-panel bg-white/80 border border-slate-100 hover:border-primary/20 shadow-xl hover:shadow-2xl p-8 rounded-3xl text-center group hover:-translate-y-1.5 transition-all duration-300 flex flex-col items-center">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-primary flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300">
                <ShoppingBag size={24} />
              </div>
              <div className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-primary to-purple-500 mb-2">15k+</div>
              <div className="text-slate-800 font-bold text-base">Digital Products</div>
              <p className="text-slate-400 text-xs mt-1.5 leading-relaxed">Templates, scripts, apps & source codes ready to deploy.</p>
            </div>

            {/* Card 2 - Active Buyers */}
            <div className="glass-panel bg-white/80 border border-slate-100 hover:border-primary/20 shadow-xl hover:shadow-2xl p-8 rounded-3xl text-center group hover:-translate-y-1.5 transition-all duration-300 flex flex-col items-center">
              <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300">
                <Users size={24} />
              </div>
              <div className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-pink-500 mb-2">50k+</div>
              <div className="text-slate-800 font-bold text-base">Active Buyers</div>
              <p className="text-slate-400 text-xs mt-1.5 leading-relaxed">Worldwide developers and agencies trust our catalog.</p>
            </div>

            {/* Card 3 - Seller Earnings */}
            <div className="glass-panel bg-white/80 border border-slate-100 hover:border-primary/20 shadow-xl hover:shadow-2xl p-8 rounded-3xl text-center group hover:-translate-y-1.5 transition-all duration-300 flex flex-col items-center">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300">
                <TrendingUp size={24} />
              </div>
              <div className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-500 mb-2">₹20Cr+</div>
              <div className="text-slate-800 font-bold text-base">Seller Earnings</div>
              <p className="text-slate-400 text-xs mt-1.5 leading-relaxed">Top creators withdraw profits instantly with 0% hassle.</p>
            </div>

            {/* Card 4 - Secure Escrow */}
            <div className="glass-panel bg-white/80 border border-slate-100 hover:border-primary/20 shadow-xl hover:shadow-2xl p-8 rounded-3xl text-center group hover:-translate-y-1.5 transition-all duration-300 flex flex-col items-center">
              <div className="w-14 h-14 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300">
                <ShieldCheck size={24} />
              </div>
              <div className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-amber-500 mb-2">100%</div>
              <div className="text-slate-800 font-bold text-base">Secure Escrow</div>
              <p className="text-slate-400 text-xs mt-1.5 leading-relaxed">Funds are only released once you inspect the purchase.</p>
            </div>

          </div>
        </div>
      </section>

      {/* Premium Designed Footer */}
      <footer className="bg-slate-900 text-slate-400 py-16 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12">
            
            {/* Logo and Description */}
            <div className="lg:col-span-2 space-y-6">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 flex items-center justify-center bg-gradient-to-tr from-primary to-purple-600 rounded-xl shadow-lg shadow-primary/20">
                  <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="currentColor" fillOpacity="0.9"/>
                    <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.5"/>
                  </svg>
                </div>
                <span className="text-xl font-bold tracking-tight text-white">
                  DigiMarket
                </span>
              </div>
              <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
                The ultimate secure escrow-protected digital marketplace. Discover, buy, and deploy premium templates, web apps, source codes, and digital assets instantly.
              </p>
              
              {/* Social handles */}
              <div className="flex space-x-3">
                <a href="#" className="w-9 h-9 border border-slate-800 hover:border-primary hover:text-white rounded-xl flex items-center justify-center transition-all bg-slate-950/20">
                  <span className="text-sm font-bold">𝕏</span>
                </a>
                <a href="#" className="w-9 h-9 border border-slate-800 hover:border-primary hover:text-white rounded-xl flex items-center justify-center transition-all bg-slate-950/20">
                  <span className="text-sm font-bold">in</span>
                </a>
                <a href="#" className="w-9 h-9 border border-slate-800 hover:border-primary hover:text-white rounded-xl flex items-center justify-center transition-all bg-slate-950/20">
                  <span className="text-sm font-bold">tg</span>
                </a>
              </div>
            </div>

            {/* Quick Links Column 1 */}
            <div>
              <h4 className="text-white font-bold text-sm tracking-wider uppercase mb-5">Marketplace</h4>
              <ul className="space-y-3 text-sm">
                <li><Link to="/products" className="hover:text-white transition-colors">All Products</Link></li>
                <li><Link to="/categories" className="hover:text-white transition-colors">Categories</Link></li>
                <li><Link to="/sellers" className="hover:text-white transition-colors">Top Sellers</Link></li>
                <li><Link to="/register?role=seller" className="hover:text-white transition-colors">Become a Seller</Link></li>
              </ul>
            </div>

            {/* Quick Links Column 2 */}
            <div>
              <h4 className="text-white font-bold text-sm tracking-wider uppercase mb-5">Support Portal</h4>
              <ul className="space-y-3 text-sm">
                <li><Link to="/support" className="hover:text-white transition-colors">Help & FAQ</Link></li>
                <li><Link to="/support" className="hover:text-white transition-colors">Escrow Protection</Link></li>
                <li><Link to="/support" className="hover:text-white transition-colors">File a Dispute</Link></li>
                <li><Link to="/support" className="hover:text-white transition-colors">Live Support</Link></li>
              </ul>
            </div>

            {/* Quick Links Column 3 */}
            <div>
              <h4 className="text-white font-bold text-sm tracking-wider uppercase mb-5">Platform Trust</h4>
              <ul className="space-y-3 text-sm">
                <li><Link to="/legal#privacy" className="hover:text-white transition-colors">Privacy Shield</Link></li>
                <li><Link to="/legal#terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
                <li><Link to="/legal#refunds" className="hover:text-white transition-colors">Refund Guidelines</Link></li>
                <li><Link to="/legal#security" className="hover:text-white transition-colors">SSL Secured</Link></li>
              </ul>
            </div>

          </div>

          <div className="mt-16 pt-8 border-t border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs">
            <span>© 2026 DigiMarket Platform. All rights reserved.</span>
            <div className="flex space-x-6">
              <Link to="/legal#security" className="hover:text-white">Security Policy</Link>
              <Link to="/support" className="hover:text-white">API Docs</Link>
              <Link to="/categories" className="hover:text-white">Sitemap</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
