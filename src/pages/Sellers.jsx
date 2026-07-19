import { useEffect, useState } from 'react';
import { Star, ShieldCheck, Sparkles, ShoppingBag, ArrowRight, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { parseFullName, renderBlueTick, getSellerRating } from '../lib/utils';

export default function Sellers() {
  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchLiveSellers() {
      try {
        setLoading(true);
        
        // 1. Fetch all seller profiles
        const { data: profiles, error: profErr } = await supabase
          .from('profiles')
          .select('*')
          .eq('role', 'seller');
          
        if (profErr) throw profErr;

        // 2. Fetch all products to count per seller
        const { data: products, error: prodErr } = await supabase
          .from('products')
          .select('seller_id');
        if (prodErr) throw prodErr;

        // 3. Fetch completed transactions to count sales per seller
        const { data: sales, error: salesErr } = await supabase
          .from('escrow_orders')
          .select('seller_id')
          .eq('status', 'Completed');
        if (salesErr) throw salesErr;

        // Map and compute live metrics
        const liveSellers = (profiles || []).map((prof) => {
          const { name: cleanName, visibleBadges } = parseFullName(prof.full_name);
          const hasBlueTick = visibleBadges.includes('blue_tick');
          
          const sellerProducts = (products || []).filter(p => p.seller_id === prof.id);
          const sellerSales = (sales || []).filter(s => s.seller_id === prof.id);
          const ratingData = getSellerRating(prof.id);

          return {
            id: prof.id,
            name: cleanName,
            email: prof.email,
            avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${cleanName}`, // Premium SVG avatars
            sales: sellerSales.length,
            rating: ratingData.rating,
            ratingCount: ratingData.count,
            productsCount: sellerProducts.length,
            isVerified: hasBlueTick,
            bio: hasBlueTick 
              ? 'Premium verified creator releasing high-fidelity escrow-secured digital assets.'
              : 'Digital creator publishing tools and templates on DigiMarket.',
            visibleBadges
          };
        });

        // Sort: Verified Blue Tick first, then by sales count desc, then by rating desc
        liveSellers.sort((a, b) => {
          if (a.isVerified && !b.isVerified) return -1;
          if (!a.isVerified && b.isVerified) return 1;
          if (b.sales !== a.sales) return b.sales - a.sales;
          return Number(b.rating) - Number(a.rating);
        });

        setSellers(liveSellers);
      } catch (err) {
        console.error('Error fetching live sellers:', err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchLiveSellers();
  }, []);

  return (
    <div className="min-h-screen pt-24 pb-12 bg-slate-50 relative overflow-hidden z-10">
      {/* Background Decorative Glows */}
      <div className="absolute top-20 left-1/4 w-[500px] h-[500px] bg-indigo-200/25 rounded-full blur-3xl -z-10 pointer-events-none animate-pulse duration-[8000ms]"></div>
      <div className="absolute top-40 right-1/4 w-[600px] h-[600px] bg-purple-200/20 rounded-full blur-3xl -z-10 pointer-events-none animate-pulse duration-[10000ms]"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight flex items-center justify-center gap-2">
            <Sparkles className="text-primary" size={28} />
            <span>Top Verified Sellers</span>
          </h1>
          <p className="text-slate-550 mt-2 text-sm font-semibold">Connect and purchase directly from the highest-rated creators in the digital ecosystem.</p>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <Loader2 className="animate-spin text-primary mb-4" size={32} />
            <p className="text-sm font-bold">Loading live creator rankings...</p>
          </div>
        ) : sellers.length === 0 ? (
          <div className="glass-panel p-16 text-center bg-white/70 max-w-lg mx-auto mt-12">
            <ShoppingBag className="text-slate-300 mx-auto mb-4" size={48} />
            <h2 className="text-xl font-bold mb-2">No creators found</h2>
            <p className="text-slate-500 text-sm font-medium">There are no digital creators listed in the directory yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {sellers.map((seller) => (
              <div key={seller.id} className="glass-panel bg-white/90 backdrop-blur-md p-6 border border-slate-200/80 flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-5 hover:shadow-xl hover:border-indigo-200/60 hover:-translate-y-0.5 transition-all duration-300">
                <div className="relative">
                  <img src={seller.avatar} alt={seller.name} className="w-20 h-20 rounded-2xl object-cover bg-slate-50 border border-slate-200/80 shadow-sm" />
                  {seller.isVerified && (
                    <span className="absolute -bottom-1 -right-1 bg-emerald-500 text-white w-5 h-5 rounded-full shadow-md border-2 border-white flex items-center justify-center">
                      <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                  )}
                </div>
                <div className="flex-grow space-y-2 min-w-0">
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
                    <div className="flex items-center space-x-1 min-w-0">
                      <h3 className="text-lg font-black text-slate-800 truncate flex items-center gap-1.5">
                        {seller.name}
                        {seller.isVerified && renderBlueTick(seller.visibleBadges)}
                      </h3>
                    </div>
                    <div className="flex items-center text-yellow-500 text-sm font-semibold">
                      <Star size={15} className="fill-current mr-1" />
                      <span className="text-slate-800">{seller.rating}</span>
                      <span className="text-slate-400 text-xs ml-1">({seller.ratingCount})</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 font-medium line-clamp-2">{seller.bio}</p>

                  <div className="pt-4 flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs font-bold text-slate-500">
                    <span className="flex items-center">
                      <ShoppingBag size={14} className="mr-1 text-primary" /> {seller.sales} Sales
                    </span>
                    <span className="w-1.5 h-1.5 bg-slate-300 rounded-full"></span>
                    <span>{seller.productsCount} Digital Products</span>
                  </div>
                </div>
                
                <div className="sm:self-center flex-shrink-0">
                  <Link to={`/products?seller=${seller.name}`} className="p-3 border border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-primary hover:text-primary rounded-2xl transition-all inline-flex items-center justify-center shadow-sm">
                    <ArrowRight size={18} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
