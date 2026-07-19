import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Heart, Star, ShieldCheck } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { parseFullName, renderBlueTick, getSellerRating } from '../../lib/utils';

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  // Demo default data if not provided
  const p = {
    id: product?.id || '1',
    title: product?.title || 'Premium E-Commerce UI Kit',
    price: product?.price || 49.00,
    seller: product?.seller || 'DesignMaster',
    seller_id: product?.seller_id || 'mock-seller-id',
    rating: product?.rating || 4.8,
    category: product?.category || 'Templates',
    image: product?.image || 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60'
  };

  const { name: cleanSellerName, visibleBadges } = parseFullName(p.seller);
  const sellerRatingObj = getSellerRating(p.seller_id);
  const displayRating = sellerRatingObj.count > 0 ? sellerRatingObj.rating : p.rating;

  const handleAddToCart = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    addToCart(p);
  };

  return (
    <div className="glass-panel group flex flex-col h-full overflow-hidden hover:shadow-lg transition-all duration-300">
      {/* Image container */}
      <Link to={`/products/${p.id}`} className="relative aspect-video overflow-hidden block">
        <img 
          src={p.image} 
          alt={p.title} 
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute top-3 left-3">
          <span className="bg-background/80 backdrop-blur-md px-2.5 py-1 rounded-full text-xs font-semibold shadow-sm">
            {p.category}
          </span>
        </div>
        <button className="absolute top-3 right-3 p-2 bg-background/50 hover:bg-background backdrop-blur-md rounded-full text-foreground/70 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100">
          <Heart size={16} />
        </button>
      </Link>

      {/* Content container */}
      <div className="p-5 flex flex-col flex-grow">
        <div className="flex justify-between items-start mb-2">
          <Link to={`/products/${p.id}`} className="text-lg font-bold hover:text-primary transition-colors line-clamp-1">
            {p.title}
          </Link>
        </div>
        
        <div className="flex items-center space-x-1 mb-4 text-sm text-foreground/60 flex-wrap">
          <span>by</span>
          <Link to={`/seller/${cleanSellerName}`} className="font-medium text-foreground hover:text-primary transition-colors flex items-center gap-0.5">
            <span>{cleanSellerName}</span>
            {renderBlueTick(visibleBadges)}
            {(p.seller === 'DesignMaster' || p.seller === 'CodeCraft' || p.seller === 'AppStacker') && (
              <ShieldCheck size={13} className="text-green-500 fill-green-50/50 inline" title="Verified Escrow Seller" />
            )}
          </Link>
          <span className="mx-1">•</span>
          <div className="flex items-center text-yellow-500">
            <Star size={14} className="fill-current" />
            <span className="ml-1 text-foreground/80 font-medium">{displayRating}</span>
          </div>
        </div>

        <div className="mt-auto pt-4 border-t border-border flex items-center justify-between">
          <span className="text-xl font-extrabold">₹{p.price.toFixed(2)}</span>
          <button 
            onClick={handleAddToCart}
            className="flex items-center space-x-1.5 bg-primary/10 hover:bg-primary hover:text-white text-primary px-3 py-1.5 rounded-lg font-medium transition-colors"
          >
            <ShoppingCart size={16} />
            <span>Add</span>
          </button>
        </div>
      </div>
    </div>
  );
}
