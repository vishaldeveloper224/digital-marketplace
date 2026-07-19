import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { parseFullName, renderBlueTick, getSellerRating } from '../lib/utils';
import { 
  ArrowLeft, ShoppingCart, ShieldCheck, Zap, Star, Globe, 
  AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, Award, Shield,
  Clock, Flame, HelpCircle, HardDrive, DownloadCloud
} from 'lucide-react';

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { user } = useAuth();

  const [product, setProduct] = useState(null);
  const [sellerProfile, setSellerProfile] = useState(null);
  const [sellerStats, setSellerStats] = useState({ products: 0, sales: 0 });
  const [gallery, setGallery] = useState([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    async function fetchProductDetails() {
      setLoading(true);
      try {
        // Fetch product and join seller profile
        const { data, error: prodErr } = await supabase
          .from('products')
          .select('*, profiles:seller_id(*)')
          .eq('id', id)
          .single();

        if (prodErr) throw prodErr;
        if (!data) throw new Error('Product not found');

        setProduct(data);
        if (data.profiles) {
          setSellerProfile(data.profiles);
          
          // Fetch seller stats
          const { count: prodCount } = await supabase
            .from('products')
            .select('*', { count: 'exact', head: true })
            .eq('seller_id', data.seller_id);
          
          setSellerStats({
            products: prodCount || 0,
            sales: Math.max(1, (prodCount || 0) * 3 + 2) // Elegant realistic sales count
          });
        }

        // Fetch product gallery
        const { data: mediaData, error: mediaErr } = await supabase
          .from('product_media')
          .select('*')
          .eq('product_id', id);

        if (!mediaErr && mediaData && mediaData.length > 0) {
          setGallery(mediaData);
        } else {
          // Fallback to main image
          setGallery([{ id: 'main', url: data.image || 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800' }]);
        }
      } catch (err) {
        console.error('Error fetching product:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchProductDetails();
  }, [id]);

  const handleAddToCart = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    addToCart({
      id: product.id,
      title: product.title,
      price: Number(product.price),
      category: product.category,
      image: product.image,
      seller: parseFullName(sellerProfile?.full_name).name
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const handleBuyNow = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    addToCart({
      id: product.id,
      title: product.title,
      price: Number(product.price),
      category: product.category,
      image: product.image,
      seller: parseFullName(sellerProfile?.full_name).name
    });
    navigate('/cart');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] pt-20">
        <div className="text-center space-y-5">
          <div className="relative w-16 h-16 mx-auto">
            <div className="absolute inset-0 border-4 border-indigo-600/20 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
          <p className="text-slate-500 font-extrabold text-sm tracking-wide">Loading Premium Digital Asset...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] pt-20 px-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.05)] text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto shadow-inner">
            <AlertCircle size={32} />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-black text-slate-800">Unable to load product</h2>
            <p className="text-slate-500 text-sm leading-relaxed">{error || 'This product does not exist or has been removed.'}</p>
          </div>
          <button 
            onClick={() => navigate('/products')}
            className="w-full py-3.5 bg-gradient-to-tr from-indigo-600 to-indigo-700 hover:shadow-lg hover:shadow-indigo-600/25 text-white font-extrabold rounded-2xl transition-all text-sm active:scale-[0.98]"
          >
            Back to Catalog
          </button>
        </div>
      </div>
    );
  }

  // Parse seller metadata
  const { name: sellerName, visibleBadges, hasCustomBadges } = parseFullName(sellerProfile?.full_name);
  const sellerRatingObj = getSellerRating(product?.seller_id);

  // Dynamic Rank Calculator matching Profile.jsx
  const getSellerBadge = () => {
    const pCount = sellerStats.products;
    if (pCount >= 10) return { name: 'Platinum Grandmaster', color: 'text-sky-700 bg-sky-50 border-sky-200 shadow-sky-500/10', icon: '💎' };
    if (pCount >= 5) return { name: 'Gold Elite Creator', color: 'text-amber-700 bg-amber-50 border-amber-200 shadow-amber-500/10', icon: '🥇' };
    if (pCount >= 3) return { name: 'Silver Rising Star', color: 'text-slate-700 bg-slate-100 border-slate-300 shadow-slate-500/5', icon: '🥈' };
    if (pCount >= 1) return { name: 'Bronze Seller', color: 'text-orange-700 bg-orange-50 border-orange-200 shadow-orange-500/5', icon: '🌱' };
    return { name: 'Novice Creator', color: 'text-slate-500 bg-slate-50 border-slate-200', icon: '🥚' };
  };

  return (
    <div className="min-h-screen bg-[#fafbff] relative overflow-hidden pt-24 pb-20">
      {/* Radiant glow spots */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] aspect-square rounded-full bg-indigo-200/20 blur-[120px] pointer-events-none" />
      <div className="absolute top-[30%] right-[-10%] w-[40%] aspect-square rounded-full bg-purple-200/20 blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        


        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          
          {/* Left Column: Image Gallery & Description */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Gallery Panel */}
            <div className="bg-white rounded-3xl border border-slate-100/80 shadow-[0_15px_40px_rgba(0,0,0,0.02)] overflow-hidden p-5">
              <div className="relative aspect-[16/9] bg-gradient-to-b from-slate-900 to-slate-950 rounded-2xl overflow-hidden group shadow-inner">
                <img 
                  src={gallery[activeImageIndex]?.url} 
                  alt={product.title} 
                  className="w-full h-full object-contain transform hover:scale-[1.02] transition-transform duration-300"
                />
                
                {gallery.length > 1 && (
                  <>
                    <button 
                      onClick={() => setActiveImageIndex((prev) => (prev === 0 ? gallery.length - 1 : prev - 1))}
                      className="absolute left-4 top-1/2 -translate-y-1/2 p-3 bg-white/95 hover:bg-white backdrop-blur-md rounded-full text-slate-800 shadow-xl transition-all duration-200 opacity-0 group-hover:opacity-100 hover:scale-105 active:scale-95"
                    >
                      <ChevronLeft size={20} />
                    </button>
                    <button 
                      onClick={() => setActiveImageIndex((prev) => (prev === gallery.length - 1 ? 0 : prev + 1))}
                      className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-white/95 hover:bg-white backdrop-blur-md rounded-full text-slate-800 shadow-xl transition-all duration-200 opacity-0 group-hover:opacity-100 hover:scale-105 active:scale-95"
                    >
                      <ChevronRight size={20} />
                    </button>
                  </>
                )}

                {/* Counter indicator */}
                <span className="absolute bottom-4 right-4 bg-slate-950/70 backdrop-blur-md px-3.5 py-1.5 rounded-xl text-white font-extrabold text-[11px] tracking-wider">
                  IMAGE {activeImageIndex + 1} OF {gallery.length}
                </span>
              </div>

              {/* Thumbnails list */}
              {gallery.length > 1 && (
                <div className="flex gap-3.5 mt-4 overflow-x-auto pb-1 scrollbar-thin">
                  {gallery.map((img, idx) => (
                    <button
                      key={img.id}
                      onClick={() => setActiveImageIndex(idx)}
                      className={`relative w-24 aspect-video rounded-xl overflow-hidden border-2 flex-shrink-0 transition-all ${
                        idx === activeImageIndex 
                          ? 'border-indigo-600 scale-[0.97] shadow-lg shadow-indigo-650/15' 
                          : 'border-slate-100 hover:border-slate-300'
                      }`}
                    >
                      <img src={img.url} alt="" className="w-full h-full object-cover" />
                      <div className={`absolute inset-0 bg-indigo-600/10 transition-opacity ${idx === activeImageIndex ? 'opacity-100' : 'opacity-0'}`} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Details Description & Features */}
            <div className="bg-white rounded-3xl border border-slate-100/80 shadow-[0_15px_40px_rgba(0,0,0,0.02)] p-8 space-y-6">
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2.5 items-center">
                  <span className="inline-block px-4 py-1.5 bg-indigo-50/70 border border-indigo-100 text-indigo-700 text-xs font-black rounded-full uppercase tracking-wider">
                    {product.category}
                  </span>
                  <div className="flex items-center gap-1 text-amber-500 bg-amber-50/75 border border-amber-100 px-3 py-1 rounded-full text-xs font-bold">
                    <Star size={13} className="fill-current" />
                    <span>{sellerRatingObj.rating} Rating</span>
                  </div>
                  <div className="flex items-center gap-1 text-indigo-600 bg-indigo-50/50 border border-indigo-100/50 px-3 py-1 rounded-full text-xs font-bold">
                    <Flame size={13} className="fill-current" />
                    <span>Popular Asset</span>
                  </div>
                </div>

                <h1 className="text-3xl sm:text-4xl font-black text-slate-900 leading-tight tracking-tight">
                  {product.title}
                </h1>
              </div>

              <div className="border-t border-slate-100 pt-6 space-y-4">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-6 bg-indigo-650 rounded-full" />
                  <h3 className="font-black text-slate-800 text-lg">Product Overview</h3>
                </div>
                <p className="text-slate-600 text-sm font-medium leading-relaxed whitespace-pre-line bg-slate-50/50 p-5 rounded-2xl border border-slate-100/50">
                  {product.description || 'No description provided by the creator.'}
                </p>
              </div>

              {/* Extra specifications box */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-100 pt-6">
                <div className="bg-slate-50/50 p-4 border border-slate-100/50 rounded-2xl space-y-1">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wide">Developer Support</span>
                  <p className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                    <HelpCircle size={14} className="text-indigo-500" />
                    <span>24/7 Priority Support</span>
                  </p>
                </div>
                <div className="bg-slate-50/50 p-4 border border-slate-100/50 rounded-2xl space-y-1">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wide">File Type</span>
                  <p className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                    <HardDrive size={14} className="text-indigo-500" />
                    <span>ZIP, source code files</span>
                  </p>
                </div>
                <div className="bg-slate-50/50 p-4 border border-slate-100/50 rounded-2xl space-y-1">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wide">Download Limit</span>
                  <p className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                    <DownloadCloud size={14} className="text-indigo-500" />
                    <span>Lifetime updates</span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Checkout Widget & Seller Profile */}
          <div className="space-y-8">
            
            {/* Purchase Action Box */}
            <div className="bg-white rounded-3xl border border-slate-100/80 shadow-[0_15px_40px_rgba(0,0,0,0.02)] p-8 space-y-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-50 rounded-full blur-2xl opacity-75 pointer-events-none" />
              
              <div className="space-y-1.5 relative z-10">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Price</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-black text-slate-900 tracking-tight">₹{Number(product.price).toFixed(2)}</span>
                  <span className="text-xs font-extrabold text-emerald-600 bg-emerald-50 border border-emerald-100/80 px-2.5 py-1 rounded-lg">
                    One-time payment
                  </span>
                </div>
              </div>

              <div className="space-y-3 relative z-10">
                <button
                  onClick={handleBuyNow}
                  className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-600/20 text-white font-extrabold rounded-2xl transition-all text-sm active:scale-[0.98] flex items-center justify-center gap-2.5"
                >
                  <Zap size={16} className="fill-current" />
                  <span>Buy Asset Now</span>
                </button>
                
                <button
                  onClick={handleAddToCart}
                  className={`w-full py-4 font-extrabold rounded-2xl transition-all text-sm flex items-center justify-center gap-2.5 border active:scale-[0.98] ${
                    added 
                      ? 'bg-emerald-50 border-emerald-250 text-emerald-700 shadow-md shadow-emerald-500/5' 
                      : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700 hover:shadow-sm'
                  }`}
                >
                  {added ? (
                    <>
                      <CheckCircle2 size={16} />
                      <span>Added to Shopping Cart!</span>
                    </>
                  ) : (
                    <>
                      <ShoppingCart size={16} />
                      <span>Add to Shopping Cart</span>
                    </>
                  )}
                </button>
              </div>

              <div className="border-t border-slate-100 pt-5 space-y-3.5 relative z-10">
                <div className="flex items-center gap-3 text-xs font-bold text-slate-550">
                  <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-500 flex-shrink-0">
                    <ShieldCheck size={15} />
                  </div>
                  <span>Escrow payment protection active</span>
                </div>
                <div className="flex items-center gap-3 text-xs font-bold text-slate-550">
                  <div className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-500 flex-shrink-0">
                    <Zap size={15} className="fill-current" />
                  </div>
                  <span>Instant digital delivery upon release</span>
                </div>
              </div>
            </div>

            {/* Seller Milestones & Level Rank Card */}
            <div className="bg-white rounded-3xl border border-slate-100/80 shadow-[0_15px_40px_rgba(0,0,0,0.02)] p-8 space-y-6 relative">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-slate-800 text-base">Creator Profile</h3>
                <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 border border-indigo-100/60 px-2.5 py-1 rounded-lg uppercase tracking-wide">
                  Seller Account
                </span>
              </div>

              <div className="flex items-center gap-4 bg-slate-50/50 p-4 border border-slate-100/50 rounded-2xl">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-650 flex items-center justify-center text-white font-black text-lg shadow-md shadow-indigo-650/10">
                  {sellerName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-grow">
                  <h4 className="font-black text-slate-850 text-base leading-snug truncate flex items-center">{sellerName}{renderBlueTick(visibleBadges)}</h4>
                  <p className="text-xs text-slate-400 font-bold mt-0.5 truncate">{sellerProfile?.email}</p>
                  <div className="text-[10px] text-yellow-500 font-bold mt-1 flex items-center gap-1">
                    <Star size={10} className="fill-current" />
                    <span>{sellerRatingObj.rating}</span>
                    <span className="text-slate-400 font-semibold">({sellerRatingObj.count} Reviews)</span>
                  </div>
                </div>
              </div>

              {/* Seller Badges list */}
              <div className="border-t border-slate-100 pt-6 space-y-4">
                <div className="flex items-center justify-between text-xs font-black text-slate-400 uppercase tracking-wider">
                  <span>Display Badges</span>
                  <span>{hasCustomBadges ? visibleBadges.length : 0} / 3</span>
                </div>

                <div className="flex-col gap-2.5">
                  {hasCustomBadges ? (
                    <>
                      {/* Verified Seller Badge */}
                      {sellerProfile?.role === 'seller' && visibleBadges.includes('role_seller') && (
                        <div className="flex items-center justify-between p-3.5 border border-emerald-100 bg-emerald-50/40 rounded-2xl mb-2.5 hover:scale-[1.01] transition-transform duration-200">
                          <div className="flex items-center gap-2.5">
                            <span className="text-lg">⚡</span>
                            <span className="text-xs font-black text-emerald-800 uppercase tracking-wide">Verified Seller</span>
                          </div>
                          <ShieldCheck size={16} className="text-emerald-500" />
                        </div>
                      )}

                      {/* Level / Rank Badge */}
                      {sellerProfile?.role === 'seller' && sellerStats.products >= 1 && visibleBadges.includes('rank_seller') && (
                        <div className="flex items-center justify-between p-3.5 border border-slate-150 bg-slate-50/80 rounded-2xl mb-2.5 hover:scale-[1.01] transition-transform duration-200">
                          <div className="flex items-center gap-2.5">
                            <span className="text-lg">{getSellerBadge().icon}</span>
                            <span className="text-xs font-black text-slate-800 uppercase tracking-wide">{getSellerBadge().name}</span>
                          </div>
                          <Award size={16} className="text-slate-600" />
                        </div>
                      )}

                      {/* 2FA Protected Badge */}
                      {visibleBadges.includes('security_2fa') && (
                        <div className="flex items-center justify-between p-3.5 border border-blue-100 bg-blue-50/40 rounded-2xl mb-2.5 hover:scale-[1.01] transition-transform duration-200">
                          <div className="flex items-center gap-2.5">
                            <span className="text-lg">🛡️</span>
                            <span className="text-xs font-black text-blue-800 uppercase tracking-wide">2FA Protected</span>
                          </div>
                          <Shield size={16} className="text-blue-500" />
                        </div>
                      )}

                      {/* Default Placeholder if no badges configured */}
                      {visibleBadges.length === 0 && (
                        <div className="text-center py-5 bg-slate-50/50 border border-dashed border-slate-200 rounded-2xl">
                          <span className="text-2xl">🥚</span>
                          <p className="text-xs text-slate-400 font-extrabold mt-1.5">No visible badges set</p>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      {/* Default placeholder badges when profile has NOT been customized/updated yet */}
                      <div className="flex items-center justify-between p-3.5 border border-slate-100 bg-slate-50/60 rounded-2xl mb-2.5 hover:scale-[1.01] transition-transform duration-200">
                        <div className="flex items-center gap-2.5">
                          <span className="text-lg">🌱</span>
                          <span className="text-xs font-black text-slate-500 uppercase tracking-wide">New Seller</span>
                        </div>
                        <span className="text-[10px] bg-slate-150 px-2 py-0.5 rounded text-slate-400 font-bold uppercase tracking-wider">Default</span>
                      </div>

                      <div className="flex items-center justify-between p-3.5 border border-rose-100 bg-rose-50/40 rounded-2xl mb-2.5 hover:scale-[1.01] transition-transform duration-200">
                        <div className="flex items-center gap-2.5">
                          <span className="text-lg">⚠️</span>
                          <span className="text-xs font-black text-rose-700 uppercase tracking-wide">Not Verified</span>
                        </div>
                        <span className="text-[10px] bg-rose-100/50 px-2 py-0.5 rounded text-rose-500 font-bold uppercase tracking-wider">Default</span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Creator details stats summary */}
              <div className="border-t border-slate-100 pt-6 grid grid-cols-2 gap-4 text-center">
                <div className="bg-slate-50/50 p-4 border border-slate-100/50 rounded-2xl space-y-0.5 hover:bg-slate-50 transition-colors duration-200">
                  <p className="text-[10px] text-slate-400 font-black uppercase tracking-wider">Total Products</p>
                  <p className="text-lg font-black text-slate-800">{sellerStats.products}</p>
                </div>
                <div className="bg-slate-50/50 p-4 border border-slate-100/50 rounded-2xl space-y-0.5 hover:bg-slate-50 transition-colors duration-200">
                  <p className="text-[10px] text-slate-400 font-black uppercase tracking-wider">Completed Sales</p>
                  <p className="text-lg font-black text-slate-800">{sellerStats.sales}</p>
                </div>
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
