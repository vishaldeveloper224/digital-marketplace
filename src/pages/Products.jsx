import { useState, useEffect } from 'react';
import { Search, Filter, LayoutGrid, List, Plus, X, ShoppingCart, ShoppingBag, Zap, ShieldCheck, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { parseFullName, renderBlueTick } from '../lib/utils';

const MOCK_PRODUCTS = [];

export default function Products() {
  const [products, setProducts] = useState(MOCK_PRODUCTS);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryFilter = searchParams.get('category');
  const sellerFilter = searchParams.get('seller');
  const { addToCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const [sortBy, setSortBy] = useState('default');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [activePremiumIndex, setActivePremiumIndex] = useState(0);

  const premiumProducts = products.filter(p => p.price >= 499).slice(0, 4);
  const displayPremium = premiumProducts.length > 0 ? premiumProducts : products.slice(0, 4);

  useEffect(() => {
    const isPlaceholder = false;
    if (isPlaceholder) {
      const customProducts = JSON.parse(localStorage.getItem('digimarket_custom_products') || '[]');
      setProducts([...MOCK_PRODUCTS, ...customProducts]);
      setLoading(false);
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
        
        if (mapped.length > 0) {
          setProducts(mapped);
        } else {
          setProducts(MOCK_PRODUCTS);
        }
      } catch (err) {
        console.error('Error fetching live products:', err.message);
        setProducts(MOCK_PRODUCTS);
      } finally {
        setLoading(false);
      }
    };

    fetchLiveProducts();
  }, []);

  useEffect(() => {
    if (displayPremium.length <= 1) return;
    const interval = setInterval(() => {
      setActivePremiumIndex((prev) => (prev === displayPremium.length - 1 ? 0 : prev + 1));
    }, 4000);
    return () => clearInterval(interval);
  }, [displayPremium.length]);

  let filteredProducts = products;

  if (categoryFilter) {
    filteredProducts = filteredProducts.filter(p => p.category && p.category.toLowerCase().includes(categoryFilter.toLowerCase()));
  }

  if (sellerFilter) {
    filteredProducts = filteredProducts.filter(p => p.seller && p.seller.toLowerCase().includes(sellerFilter.toLowerCase()));
  }

  if (searchTerm) {
    filteredProducts = filteredProducts.filter(p => p.title && p.title.toLowerCase().includes(searchTerm.toLowerCase()));
  }

  if (sortBy === 'price-low-high') {
    filteredProducts = [...filteredProducts].sort((a, b) => a.price - b.price);
  } else if (sortBy === 'price-high-low') {
    filteredProducts = [...filteredProducts].sort((a, b) => b.price - a.price);
  }



  const handleAddToCart = (e, product) => {
    if (e && e.stopPropagation) {
      e.stopPropagation();
      e.preventDefault();
    }
    if (!user) {
      navigate('/login');
      return;
    }
    addToCart(product);
  };

  const handleBuyNow = (e, product) => {
    if (e && e.stopPropagation) {
      e.stopPropagation();
      e.preventDefault();
    }
    if (!user) {
      navigate('/login');
      return;
    }
    addToCart(product);
    navigate('/cart');
  };

  const clearFilter = () => {
    setSearchParams({});
    setSortBy('default');
    setSearchTerm('');
  };

  return (
    <div className="min-h-screen pt-24 pb-12 bg-slate-50 relative overflow-hidden z-10">
      {/* Background Decorative Glows */}
      <div className="absolute top-20 left-1/4 w-[500px] h-[500px] bg-indigo-200/20 rounded-full blur-3xl -z-10 pointer-events-none animate-pulse duration-[8000ms]"></div>
      <div className="absolute top-40 right-1/4 w-[600px] h-[600px] bg-purple-200/15 rounded-full blur-3xl -z-10 pointer-events-none animate-pulse duration-[10000ms]"></div>
      <div className="absolute bottom-20 left-10 w-[400px] h-[400px] bg-blue-100/15 rounded-full blur-3xl -z-10 pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {displayPremium.length > 0 && (
          <div className="glass-panel bg-white/90 backdrop-blur-md p-8 md:p-12 mb-8 border border-slate-200/80 shadow-lg min-h-[350px] flex flex-col justify-between items-center relative z-20">
            
            <div className="w-full text-center mb-6">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 border border-indigo-100 text-indigo-650 text-[10px] font-black uppercase tracking-wider rounded-xl">
                <span>🔥</span>
                <span>DigiMarket Premium Spotlight</span>
              </span>
            </div>

            <div className="relative w-full max-w-5xl flex items-center justify-center">
              {/* Slider Content - Single Product */}
              <div className="flex-grow flex justify-center animate-fadeIn w-full">
                {(() => {
                  const item = displayPremium[activePremiumIndex];
                  if (!item) return null;
                  return (
                    <div className="w-full flex flex-col md:flex-row items-center gap-8 md:gap-12 transition-all">
                      {/* Image Container */}
                      <Link to={`/products/${item.id}`} className="w-full md:w-[45%] aspect-video rounded-2xl bg-slate-100 overflow-hidden relative border border-slate-200/80 flex-shrink-0 group shadow-md">
                        {item.image ? (
                          <img src={item.image} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400">
                            <ShoppingBag size={48} />
                          </div>
                        )}
                        <span className="absolute top-3 right-3 text-[10px] font-black text-amber-700 bg-amber-100 border border-amber-200 px-3.5 py-1.5 rounded-xl uppercase tracking-wider">
                          Premium Choice
                        </span>
                      </Link>

                      {/* Info & Actions */}
                      <div className="w-full md:w-[55%] flex flex-col justify-between space-y-6 text-left">
                        <div className="space-y-3.5">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 border border-indigo-100 text-indigo-600 text-[10px] font-black uppercase tracking-wider rounded-xl">
                            <span>💎</span>
                            <span>Featured Asset</span>
                          </span>
                          <Link to={`/products/${item.id}`} className="hover:text-primary transition-colors block">
                            <h2 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight leading-tight">{item.title}</h2>
                          </Link>
                          <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">
                            by <span className="text-slate-650">{item.seller}</span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-slate-100">
                          <div className="space-y-0.5">
                            <p className="text-[10px] text-slate-400 font-black uppercase tracking-wider">Price</p>
                            <p className="text-2xl font-black text-primary">₹{item.price.toFixed(2)}</p>
                          </div>
                          
                          <div className="flex items-center gap-3">
                            <button
                              onClick={(e) => handleAddToCart(e, item)}
                              className="flex items-center gap-2 text-xs font-black py-3 px-5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl transition-all active:scale-95 shadow-sm"
                            >
                              <ShoppingCart size={16} />
                              <span>Add to Cart</span>
                            </button>
                            <button
                              onClick={(e) => handleBuyNow(e, item)}
                              className="flex items-center gap-2 text-xs font-black py-3 px-6 bg-primary hover:bg-primary/90 text-white rounded-xl transition-all shadow-lg shadow-primary/10 active:scale-95"
                            >
                              <Zap size={16} className="fill-current" />
                              <span>Buy Now</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

            </div>

            {/* Slider Dots */}
            <div className="flex gap-2 mt-6">
              {displayPremium.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setActivePremiumIndex(idx)}
                  className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${activePremiumIndex === idx ? 'bg-primary w-6' : 'bg-slate-200 hover:bg-slate-350'}`}
                />
              ))}
            </div>

          </div>
        )}

        {/* Unified Product List Card View */}
        <div className="glass-panel bg-white/90 backdrop-blur-md p-8 border border-slate-200/80 mb-6 relative z-20 space-y-6">
          
          {/* Header & Controls row */}
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 pb-6 border-b border-slate-100">
            <div>
              <h1 className="text-2xl font-black text-gray-900 tracking-tight">
                Product List 
                {categoryFilter && (
                  <span className="ml-2 text-indigo-650 text-lg">({categoryFilter})</span>
                )}
                {sellerFilter && (
                  <span className="ml-2 text-indigo-650 text-lg">(by {sellerFilter})</span>
                )}
              </h1>
              <p className="text-xs text-gray-500 font-bold mt-1">Track stock levels, availability, and restocking needs in real time.</p>
            </div>
          
          <div className="mt-4 md:mt-0 flex flex-wrap items-center gap-3 relative">
            {window.location.hostname === 'localhost' && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    const { data: { session } } = await supabase.auth.getSession();
                    if (!session) {
                      alert('Please login first to seed products!');
                      return;
                    }
                    // Promote user to seller
                    const { error: profileErr } = await supabase
                      .from('profiles')
                      .upsert({ 
                        id: session.user.id, 
                        role: 'seller', 
                        email: session.user.email, 
                        full_name: session.user.user_metadata?.full_name || 'Test Seller' 
                      });
                    if (profileErr) throw profileErr;

                    // Insert products (only valid columns: title, price, category, image, seller_id)
                    const demoList = [
                      { title: 'SaaS Analytics Dashboard Template', price: 1499, category: 'templates', image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=400&q=80', seller_id: session.user.id },
                      { title: 'E-Commerce Mobile App (React Native)', price: 4999, category: 'mobile_apps', image: 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?auto=format&fit=crop&w=400&q=80', seller_id: session.user.id },
                      { title: 'AI Image Generator Web App', price: 2499, category: 'websites', image: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=400&q=80', seller_id: session.user.id },
                      { title: 'Python Web Scraper Tool', price: 299, category: 'scripts', image: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=400&q=80', seller_id: session.user.id },
                      { title: 'Custom REST API Gateway Wrapper', price: 599, category: 'apis', image: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=400&q=80', seller_id: session.user.id },
                      { title: 'Portfolio Website Template for Developers', price: 199, category: 'templates', image: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=400&q=80', seller_id: session.user.id },
                      { title: 'Crypto Trading Bot Script', price: 999, category: 'scripts', image: 'https://images.unsplash.com/photo-1621761191319-c6fb62004040?auto=format&fit=crop&w=400&q=80', seller_id: session.user.id },
                      { title: 'Premium domain: DevTools.io', price: 12500, category: 'domains', image: 'https://images.unsplash.com/photo-1545239351-ef35f43d514b?auto=format&fit=crop&w=400&q=80', seller_id: session.user.id },
                      { title: 'Telegram Auto-Moderator Bot', price: 499, category: 'telegram', image: 'https://images.unsplash.com/photo-1614741118887-7a4ee193a5fa?auto=format&fit=crop&w=400&q=80', seller_id: session.user.id },
                      { title: 'On-Demand SEO Optimization Service', price: 3499, category: 'digital_services', image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=400&q=80', seller_id: session.user.id },
                      { title: 'Ultimate WordPress Starter Pack', price: 899, category: 'source_code', image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80', seller_id: session.user.id },
                      { title: 'Job Board Web Portal (PHP)', price: 1299, category: 'source_code', image: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=400&q=80', seller_id: session.user.id }
                    ];

                    const { error: insertErr } = await supabase
                      .from('products')
                      .insert(demoList);
                    if (insertErr) throw insertErr;

                    alert('🎉 Successfully seeded 12 demo products!');
                    window.location.reload();
                  } catch (err) {
                    alert('Seeding failed: ' + err.message);
                  }
                }}
                className="text-xs font-black text-amber-700 bg-amber-50 border border-amber-250/80 px-3.5 py-2 rounded-xl transition-all shadow-sm hover:bg-amber-100"
              >
                🛠️ Seed 12 Products
              </button>
            )}

            {(categoryFilter || sellerFilter) && (
              <button 
                onClick={clearFilter}
                className="flex items-center space-x-1 border border-red-200 text-red-500 hover:bg-red-50 px-3 py-2 rounded-xl text-sm font-medium transition-colors"
              >
                <X size={16} />
                <span>Clear Filter</span>
              </button>
            )}

            <div className="relative flex items-center">
              <span className="absolute left-3 text-slate-400">
                <Search size={16} />
              </span>
              <input 
                type="text" 
                placeholder="Search products..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-primary w-40 sm:w-56 transition-all"
              />
            </div>
            
            <div className="relative">
              <button 
                onClick={() => setShowSortDropdown(!showSortDropdown)}
                className={`flex items-center space-x-2 border border-slate-200 hover:bg-slate-50 text-gray-700 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${showSortDropdown ? 'bg-slate-50 border-primary' : ''}`}
              >
                <Filter size={16} />
                <span>Sort / Filter</span>
              </button>

              {showSortDropdown && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white border border-slate-100 shadow-xl z-50 p-2 space-y-1">
                  <button 
                    onClick={() => { setSortBy('default'); setShowSortDropdown(false); }}
                    className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition-colors ${sortBy === 'default' ? 'bg-primary/5 text-primary' : 'text-gray-700 hover:bg-slate-50'}`}
                  >
                    Default
                  </button>
                  <button 
                    onClick={() => { setSortBy('price-low-high'); setShowSortDropdown(false); }}
                    className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition-colors ${sortBy === 'price-low-high' ? 'bg-primary/5 text-primary' : 'text-gray-700 hover:bg-slate-50'}`}
                  >
                    Price: Low to High
                  </button>
                  <button 
                    onClick={() => { setSortBy('price-high-low'); setShowSortDropdown(false); }}
                    className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition-colors ${sortBy === 'price-high-low' ? 'bg-primary/5 text-primary' : 'text-gray-700 hover:bg-slate-50'}`}
                  >
                    Price: High to Low
                  </button>
                </div>
              )}
            </div>

            <div className="flex bg-slate-100 p-1 rounded-xl">
              <button 
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-white shadow-sm text-gray-700' : 'text-gray-400 hover:text-gray-600'}`}
              >
                <LayoutGrid size={16} />
              </button>
              <button 
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-white shadow-sm text-gray-700' : 'text-gray-400 hover:text-gray-600'}`}
              >
                <List size={16} />
              </button>
            </div>
          </div>
          </div>

          {/* Horizontal scrollable category filters */}
          <div className="flex items-center gap-2 overflow-x-auto pb-4 pt-2 no-scrollbar border-b border-slate-100/80">
            <button
              onClick={() => {
                setSearchParams({});
              }}
              className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all whitespace-nowrap ${!categoryFilter ? 'bg-primary text-white shadow-md shadow-primary/10' : 'bg-slate-50 text-slate-650 hover:bg-slate-100'}`}
            >
              All Assets
            </button>
            {[
              { id: 'templates', label: 'Templates', icon: '🎨' },
              { id: 'mobile_apps', label: 'Mobile Apps', icon: '📱' },
              { id: 'websites', label: 'Websites', icon: '🌐' },
              { id: 'scripts', label: 'Scripts & Tools', icon: '💻' },
              { id: 'apis', label: 'APIs', icon: '🔌' },
              { id: 'domains', label: 'Premium Domains', icon: '🏷️' },
              { id: 'telegram', label: 'Telegram Bots', icon: '🤖' },
              { id: 'digital_services', label: 'Services', icon: '⚙️' },
              { id: 'source_code', label: 'Source Code', icon: '📦' }
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  setSearchParams({ category: cat.id });
                }}
                className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-black transition-all whitespace-nowrap ${categoryFilter === cat.id ? 'bg-primary text-white shadow-md shadow-primary/10' : 'bg-slate-50 text-slate-650 hover:bg-slate-100'}`}
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>

        {/* Product Grid / List view */}
        {filteredProducts.length === 0 ? (
          <div className="glass-panel p-16 text-center bg-white/70 max-w-lg mx-auto mt-12">
            <div className="w-16 h-16 rounded-full bg-indigo-50 text-indigo-650 flex items-center justify-center mx-auto mb-6">
              <ShoppingBag size={28} />
            </div>
            <h2 className="text-xl font-bold mb-2">No products found</h2>
            <p className="text-foreground/60 mb-4">There are no digital assets listed under this search or filter category yet.</p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <div key={product.id} className="bg-white rounded-2xl shadow-sm hover:shadow-2xl border border-slate-100 hover:border-indigo-200 hover:-translate-y-1 transition-all duration-300 group flex flex-col h-full overflow-hidden relative">
                
                <Link to={`/products/${product.id}`} className="flex flex-col flex-grow">
                  {/* Image Container */}
                  <div className="bg-gradient-to-b from-slate-50 to-white m-3 rounded-2xl aspect-square flex items-center justify-center overflow-hidden relative border border-slate-100">
                    {product.image ? (
                      <img 
                        src={product.image} 
                        alt={product.title} 
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-tr from-indigo-650 to-purple-650 flex items-center justify-center text-white p-12 group-hover:scale-110 transition-transform duration-500">
                        <svg className="w-16 h-16 text-white" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="currentColor" fillOpacity="0.8"/>
                          <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                          <path d="M2 12L17L22 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.5"/>
                        </svg>
                      </div>
                    )}
                    {/* Floating Action Button (Optional visual flair) */}
                    <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <span className="bg-white/90 backdrop-blur-sm text-slate-800 text-[10px] font-bold px-2 py-1 rounded-full shadow-sm">
                        {product.category}
                      </span>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="px-4 pb-4 flex-grow flex flex-col">
                    <div className="flex justify-between items-start mb-1 gap-2">
                      <h3 className="font-extrabold text-gray-900 text-sm line-clamp-2 leading-snug group-hover:text-indigo-600 transition-colors">{product.title}</h3>
                      <span className="font-black text-indigo-600 text-lg whitespace-nowrap">₹{product.price}</span>
                    </div>
                    {(() => {
                      const { name: cleanSellerName, visibleBadges } = parseFullName(product.seller);
                      return (
                        <div className="flex items-center gap-1 mb-4">
                          <span className="text-[11px] font-medium text-slate-400 tracking-wide uppercase">By {cleanSellerName}</span>
                          {renderBlueTick(visibleBadges)}
                          {(product.seller === 'DesignMaster' || product.seller === 'CodeCraft' || product.seller === 'AppStacker') && (
                            <ShieldCheck size={12} className="text-green-500 fill-green-50/50" title="Verified Escrow Seller" />
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </Link>

                <div className="px-4 pb-4">
                  <div className="mt-auto grid grid-cols-2 gap-3 pt-3 border-t border-slate-50">
                    <button 
                      onClick={(e) => handleAddToCart(e, product)}
                      className="flex items-center justify-center gap-1.5 text-[11px] font-bold py-2.5 px-2 bg-slate-50 border border-slate-200 hover:bg-slate-100 hover:border-slate-300 text-slate-700 rounded-xl transition-colors whitespace-nowrap"
                    >
                      <ShoppingCart size={13} />
                      <span>Add to Cart</span>
                    </button>
                    <button 
                      onClick={(e) => handleBuyNow(e, product)}
                      className="flex items-center justify-center gap-1.5 text-[11px] font-bold py-2.5 px-2 bg-indigo-600 hover:bg-indigo-700 hover:shadow-md hover:shadow-indigo-600/20 text-white rounded-xl transition-all whitespace-nowrap"
                    >
                      <Zap size={13} className="fill-current" />
                      <span>Buy Now</span>
                    </button>
                  </div>
                </div>

              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredProducts.map((product) => (
              <div key={product.id} className="bg-white rounded-2xl shadow-sm hover:shadow-xl border border-slate-100 hover:border-indigo-200 transition-all duration-300 group flex flex-col sm:flex-row items-center gap-6 p-4">
                
                <Link to={`/products/${product.id}`} className="flex flex-col sm:flex-row items-center gap-6 flex-grow">
                  {/* Left side Image */}
                  <div className="w-32 h-32 bg-gradient-to-br from-slate-50 to-white rounded-2xl flex-shrink-0 flex items-center justify-center overflow-hidden border border-slate-100">
                    {product.image ? (
                      <img 
                        src={product.image} 
                        alt={product.title} 
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-tr from-indigo-650 to-purple-650 flex items-center justify-center text-white p-6 group-hover:scale-110 transition-transform duration-500">
                        <svg className="w-10 h-10 text-white" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="currentColor" fillOpacity="0.8"/>
                          <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                          <path d="M2 12L17L22 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.5"/>
                        </svg>
                      </div>
                    )}
                  </div>

                  {/* Center Content details */}
                  <div className="flex-grow text-center sm:text-left space-y-2">
                    <span className="inline-block px-2.5 py-1 bg-indigo-50 text-indigo-600 text-[10px] font-bold tracking-wider uppercase rounded-full">{product.category}</span>
                    <h3 className="font-extrabold text-gray-900 text-lg group-hover:text-indigo-600 transition-colors">{product.title}</h3>
                    {(() => {
                      const { name: cleanSellerName, visibleBadges } = parseFullName(product.seller);
                      return (
                        <p className="text-sm font-medium text-slate-500 flex items-center gap-1 justify-center sm:justify-start">
                          <span>Sold by {cleanSellerName}</span>
                          {renderBlueTick(visibleBadges)}
                          {(product.seller === 'DesignMaster' || product.seller === 'CodeCraft' || product.seller === 'AppStacker') && (
                            <ShieldCheck size={14} className="text-green-500 fill-green-50/50" title="Verified Escrow Seller" />
                          )}
                        </p>
                      );
                    })()}
                  </div>
                </Link>

                {/* Right side Price & Actions */}
                <div className="flex-shrink-0 flex flex-col items-center sm:items-end gap-4 w-full sm:w-auto sm:pl-6 sm:border-l border-slate-100">
                  <span className="font-black text-indigo-600 text-2xl">₹{product.price}</span>
                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <button 
                      onClick={(e) => handleAddToCart(e, product)}
                      className="flex items-center gap-2 text-xs font-bold py-2.5 px-4 bg-slate-50 border border-slate-200 hover:bg-slate-100 hover:border-slate-300 text-slate-700 rounded-xl transition-colors whitespace-nowrap"
                    >
                      <ShoppingCart size={16} />
                      <span>Add to Cart</span>
                    </button>
                    <button 
                      onClick={(e) => handleBuyNow(e, product)}
                      className="flex items-center gap-2 text-xs font-bold py-2.5 px-5 bg-indigo-600 hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-600/20 text-white rounded-xl transition-all whitespace-nowrap text-center"
                    >
                      <Zap size={16} className="fill-current" />
                      <span>Buy Now</span>
                    </button>
                  </div>
                </div>

              </div>
            ))}
          </div>
        )}
        
        </div>



      </div>
    </div>
  );
}
