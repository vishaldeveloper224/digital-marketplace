import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { 
  LayoutDashboard, TrendingUp, Package, Users, Plus, ArrowLeft, Loader2, X, PlusCircle, Check, Trash2, 
  ShieldCheck, AlertTriangle, Clock, CheckCircle2, Send, Bookmark
} from 'lucide-react';
import { parseFullName, renderBlueTick, getSellerRating } from '../lib/utils';

const isPlaceholder = false;

export default function SellerDashboard() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const userRole = profile?.role || user?.user_metadata?.role || 'buyer';

  const [products, setProducts] = useState([]);
  const [escrowOrders, setEscrowOrders] = useState([]);
  const [earnings, setEarnings] = useState(0);
  const [salesCount, setSalesCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Add product form states
  const [showAddModal, setShowAddModal] = useState(false);
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Websites');
  const [quantity, setQuantity] = useState('1');
  const [image, setImage] = useState('');
  const [productFile, setProductFile] = useState(null);
  const [screenshots, setScreenshots] = useState([]);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Submit Proof states
  const [showProofModal, setShowProofModal] = useState(false);
  const [selectedEscrowOrder, setSelectedEscrowOrder] = useState(null);
  const [proofType, setProofType] = useState('Domain Transfer');
  const [proofDetails, setProofDetails] = useState('');
  const [submittingProof, setSubmittingProof] = useState(false);
  const [proofError, setProofError] = useState('');

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      if (isPlaceholder) {
        const customProducts = JSON.parse(localStorage.getItem('digimarket_custom_products') || '[]');
        const updated = customProducts.filter(p => p.id !== productId);
        localStorage.setItem('digimarket_custom_products', JSON.stringify(updated));
      } else {
        const { error } = await supabase
          .from('products')
          .delete()
          .eq('id', productId);
        
        if (error) throw error;
      }
      await fetchData();
    } catch (err) {
      alert(err.message || 'Failed to delete product');
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      if (isPlaceholder) {
        // Fetch Mock data from localStorage
        const customProducts = JSON.parse(localStorage.getItem('digimarket_custom_products') || '[]');
        const sellerProducts = customProducts.filter(p => p.seller_id === user.id);
        setProducts(sellerProducts);

        // Fetch mock transactions to calculate stats
        const mockPurchases = JSON.parse(localStorage.getItem('digimarket_mock_purchases') || '[]');
        const sellerSales = mockPurchases.filter(p => p.seller_id === user.id);
        
        const completedSales = sellerSales.filter(tx => tx.status === 'Completed');
        const sum = completedSales.reduce((acc, curr) => acc + curr.price, 0);
        setEarnings(sum);
        setSalesCount(completedSales.length);

        // Mock escrow orders
        const mockEscrow = JSON.parse(localStorage.getItem('digimarket_mock_escrow') || '[]');
        const sellerEscrow = mockEscrow.filter(e => e.seller_id === user.id);
        setEscrowOrders(sellerEscrow);
      } else {
        // Fetch Real Supabase data
        const { data: dbProducts, error: prodError } = await supabase
          .from('products')
          .select('*')
          .eq('seller_id', user.id);
        
        if (prodError) throw prodError;
        setProducts(dbProducts || []);

        // Fetch sales transactions
        const { data: dbTransactions, error: txError } = await supabase
          .from('transactions')
          .select('*')
          .eq('seller_id', user.id)
          .eq('type', 'sale');
        
        if (txError) throw txError;
        
        // Sum earnings (only Completed sales)
        const completedSales = dbTransactions.filter(tx => tx.status === 'Completed');
        const sum = completedSales.reduce((acc, curr) => acc + Number(curr.amount), 0);
        setEarnings(sum);
        setSalesCount(completedSales.length);

        // Fetch escrow orders
        const { data: dbEscrow, error: escrowError } = await supabase
          .from('escrow_orders')
          .select('*, transaction:transaction_id(*, product:product_id(*)), buyer:buyer_id(full_name, email)')
          .eq('seller_id', user.id)
          .order('created_at', { ascending: false });

        if (escrowError) throw escrowError;
        setEscrowOrders(dbEscrow || []);
      }
    } catch (err) {
      console.error('Error fetching dashboard statistics:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user || userRole !== 'seller') {
      navigate('/products');
      return;
    }
    fetchData();
  }, [user, userRole, navigate]);

  const handleAddProduct = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');

    try {
      const parsedPrice = parseFloat(price);
      const parsedQuantity = parseInt(quantity);
      if (isNaN(parsedPrice) || parsedPrice <= 0) {
        throw new Error('Please enter a valid price');
      }
      if (isNaN(parsedQuantity) || parsedQuantity <= 0) {
        throw new Error('Please enter a valid quantity');
      }
      if (!description.trim()) {
        throw new Error('Please enter a product description');
      }
      if (!image.trim()) {
        throw new Error('Please enter a product main image URL');
      }
      if (!productFile) {
        throw new Error('Please select a product delivery file');
      }
      if (!screenshots || screenshots.length === 0) {
        throw new Error('Please upload at least one product screenshot');
      }

      if (isPlaceholder) {
        const customProducts = JSON.parse(localStorage.getItem('digimarket_custom_products') || '[]');
        const newProduct = {
          id: 'custom-' + Math.random().toString(36).substr(2, 9),
          title,
          price: parsedPrice,
          category,
          quantity: parsedQuantity,
          image: image || 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
          description,
          file_name: productFile ? productFile.name : null,
          file_size: productFile ? (productFile.size / (1024 * 1024)).toFixed(2) + ' MB' : null,
          seller: profile?.full_name || user.email,
          seller_id: user.id
        };
        if (screenshots && screenshots.length > 0) {
          newProduct.screenshots = screenshots.map(f => URL.createObjectURL(f));
        }
        customProducts.push(newProduct);
        localStorage.setItem('digimarket_custom_products', JSON.stringify(customProducts));
      } else {
        await supabase
          .from('profiles')
          .upsert({ 
            id: user.id, 
            email: user.email, 
            full_name: profile?.full_name || user.user_metadata?.full_name || 'Seller',
            role: 'seller'
          });

        const { data: newProd, error: insertError } = await supabase
          .from('products')
          .insert([
            {
              title,
              price: parsedPrice,
              category,
              quantity: parsedQuantity,
              image: image || null,
              description: description || null,
              seller_id: user.id
            }
          ])
          .select()
          .single();
        
        if (insertError) throw insertError;

        if (productFile && newProd) {
          const fileExt = productFile.name.split('.').pop();
          const filePath = `${user.id}/${newProd.id}.${fileExt}`;
          
          const { error: uploadError } = await supabase.storage
            .from('product_files')
            .upload(filePath, productFile);
          
          if (uploadError) {
            throw new Error('Product listed, but file upload failed: ' + uploadError.message);
          }
          
          const { data: urlData } = supabase.storage.from('product_files').getPublicUrl(filePath);
          const fileUrl = urlData?.publicUrl;

          const { error: fileTableError } = await supabase
            .from('product_files')
            .insert([
              {
                product_id: newProd.id,
                file_url: fileUrl,
                version: '1.0'
              }
            ]);
          if (fileTableError) throw fileTableError;
        }

        // Upload Screenshots to product_media
        if (screenshots && screenshots.length > 0) {
          const mediaRows = [];
          for (let i = 0; i < screenshots.length; i++) {
            const file = screenshots[i];
            const fileExt = file.name.split('.').pop();
            const filePath = `${user.id}/media/${newProd.id}_${i}_${Date.now()}.${fileExt}`;
            
            const { error: uploadError } = await supabase.storage
              .from('product_files')
              .upload(filePath, file);
              
            if (!uploadError) {
              const { data: urlData } = supabase.storage.from('product_files').getPublicUrl(filePath);
              const fileUrl = urlData?.publicUrl;
              mediaRows.push({
                product_id: newProd.id,
                url: fileUrl,
                is_main: i === 0
              });
            }
          }
          if (mediaRows.length > 0) {
            const { error: mediaTableError } = await supabase
              .from('product_media')
              .insert(mediaRows);
            if (mediaTableError) console.error('Media insert error:', mediaTableError.message);
          }
        }
      }

      setTitle('');
      setPrice('');
      setCategory('Websites');
      setQuantity('1');
      setImage('');
      setDescription('');
      setProductFile(null);
      setScreenshots([]);
      setShowAddModal(false);
      await fetchData();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to list product');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePublishProof = async (e) => {
    e.preventDefault();
    if (!proofDetails.trim()) return;
    setSubmittingProof(true);
    setProofError('');

    try {
      const now = new Date().toISOString();
      if (isPlaceholder) {
        const allEscrow = JSON.parse(localStorage.getItem('digimarket_mock_escrow') || '[]');
        const updated = allEscrow.map(o => {
          if (o.id === selectedEscrowOrder.id) {
            o.status = 'Proof Submitted';
            o.proof_type = proofType;
            o.proof_details = proofDetails;
            o.proof_submitted_at = now;
            o.activity_logs.push({ action: `Delivery Proof uploaded (${proofType})`, timestamp: now, user: 'Seller' });
          }
          return o;
        });
        localStorage.setItem('digimarket_mock_escrow', JSON.stringify(updated));
      } else {
        const updatedLogs = [...(selectedEscrowOrder.activity_logs || []), { action: `Delivery Proof uploaded (${proofType})`, timestamp: now, user: 'Seller' }];
        const { error } = await supabase
          .from('escrow_orders')
          .update({
            status: 'Proof Submitted',
            proof_type: proofType,
            proof_details: proofDetails,
            proof_submitted_at: now,
            activity_logs: updatedLogs
          })
          .eq('id', selectedEscrowOrder.id);
        
        if (error) throw error;
      }

      alert('Delivery proof successfully submitted!');
      setShowProofModal(false);
      setProofDetails('');
      await fetchData();
    } catch (err) {
      setProofError(err.message || 'Failed to submit proof');
    } finally {
      setSubmittingProof(false);
    }
  };

  // Trust score calculations based on real outcomes
  const completedOrders = escrowOrders.filter(e => e.status === 'Completed').length;
  const disputedOrders = escrowOrders.filter(e => e.status === 'Disputed' || e.status === 'Refunded').length;
  const totalFinishedOrders = completedOrders + disputedOrders;
  const successRate = totalFinishedOrders > 0 ? Math.round((completedOrders / totalFinishedOrders) * 100) : 100;
  const isVerified = successRate >= 90 && completedOrders >= 1;
  const { rating: sellerRating, count: ratingCount } = getSellerRating(user.id);

  if (!user || userRole !== 'seller') return null;

  return (
    <div className="min-h-screen pt-24 pb-12 bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-black text-slate-800 tracking-tight flex items-center gap-2">
              <LayoutDashboard className="text-indigo-600" size={32} />
              <span>Seller Dashboard</span>
              {user.user_metadata?.blue_tick && (
                <span className="inline-flex items-center justify-center bg-blue-500 text-white rounded-full p-0.5 w-4 h-4 ml-1.5 flex-shrink-0" title="Verified Creator">
                  <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
              )}
            </h1>
            {isVerified && (
              <span className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 bg-green-50 text-green-700 border border-green-200 rounded-full">
                <ShieldCheck size={12} />
                Verified Seller
              </span>
            )}
          </div>
          
          <button 
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 py-3 px-6 bg-gradient-to-tr from-indigo-600 to-purple-600 hover:shadow-lg hover:shadow-indigo-600/25 active:scale-95 text-white text-sm font-extrabold rounded-2xl transition-all"
          >
            <Plus size={16} />
            <span>Add New Product</span>
          </button>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400 bg-white rounded-3xl border border-slate-100 shadow-sm">
            <Loader2 className="animate-spin text-indigo-600 mb-4" size={32} />
            <p className="text-sm font-semibold">Loading dashboard statistics...</p>
          </div>
        ) : (
          <>
            {/* Promo Blue Tick Banner */}
            {!user.user_metadata?.blue_tick && (
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-3xl p-6 mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="space-y-1">
                  <h4 className="font-extrabold text-blue-800 text-sm flex items-center gap-1.5">
                    <span>🔵</span>
                    <span>Boost Your Creator Profile Trust!</span>
                  </h4>
                  <p className="text-xs text-slate-500 font-medium">
                    Get a premium blue verification tick next to your creator name. Verified creators build 85% higher conversion trust among buyers. Unlocks for just ₹499.00 (One-time payment).
                  </p>
                </div>
                <button 
                  onClick={() => navigate('/profile')}
                  className="text-xs font-black py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-md transition-all whitespace-nowrap"
                >
                  Get Blue Tick Badge
                </button>
              </div>
            )}

            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
              <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
                  <TrendingUp size={24} />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Total Earnings</p>
                  <h3 className="text-2xl font-black text-slate-850 mt-0.5">₹{earnings.toFixed(2)}</h3>
                </div>
              </div>

              <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
                  <Package size={24} />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Products Listed</p>
                  <h3 className="text-2xl font-black text-slate-850 mt-0.5">{products.length} Items</h3>
                </div>
              </div>

              <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-650 flex items-center justify-center flex-shrink-0">
                  <TrendingUp size={24} className="rotate-90" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Sales Count</p>
                  <h3 className="text-2xl font-black text-slate-850 mt-0.5">{salesCount} Sales</h3>
                </div>
              </div>

              <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-650 flex items-center justify-center flex-shrink-0">
                  <ShieldCheck size={24} />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Trust & Success Rate</p>
                  <h3 className="text-2xl font-black text-slate-850 mt-0.5">{successRate}% Success</h3>
                  <div className="text-[11px] text-yellow-500 font-bold mt-1 flex items-center gap-1">
                    <span>★ {sellerRating}</span>
                    <span className="text-slate-400 font-semibold">({ratingCount} Reviews)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Escrow Deliveries Section */}
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden p-8 mb-8">
              <h2 className="text-lg font-black text-slate-800 mb-6 flex items-center gap-2">
                <Clock className="text-indigo-600" size={20} />
                <span>Escrow Deliveries & Transfers</span>
              </h2>

              {escrowOrders.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-xs font-extrabold text-slate-400 uppercase tracking-wider">
                        <th className="py-4">Escrow ID</th>
                        <th className="py-4">Project</th>
                        <th className="py-4">Buyer</th>
                        <th className="py-4">Amount</th>
                        <th className="py-4">Status</th>
                        <th className="py-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 text-xs font-semibold text-slate-600">
                      {escrowOrders.map((order) => {
                        const title = order.title || order.transaction?.description || 'Digital Project';
                        return (
                          <tr key={order.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="py-4 font-mono text-indigo-600">#{order.id.slice(0, 8)}</td>
                            <td className="py-4">
                              <p className="font-extrabold text-slate-800 text-sm">{title}</p>
                              <p className="text-[10px] text-slate-400 mt-0.5">{order.category || 'Software Code'}</p>
                            </td>
                            <td className="py-4">
                              <p className="font-extrabold text-slate-800">{order.buyer?.full_name || 'Buyer'}</p>
                              <p className="text-[10px] text-slate-400 mt-0.5">{order.buyer?.email || 'buyer@example.com'}</p>
                            </td>
                            <td className="py-4 text-slate-800 font-extrabold">₹{order.amount}</td>
                            <td className="py-4">
                              <span className={`px-2 py-1 rounded-full text-[10px] font-extrabold ${
                                order.status === 'In Escrow' ? 'bg-amber-50 text-amber-700' :
                                order.status === 'Proof Submitted' ? 'bg-indigo-50 text-indigo-700' :
                                order.status === 'Disputed' ? 'bg-rose-50 text-rose-700' :
                                'bg-emerald-50 text-emerald-700'
                              }`}>
                                {order.status}
                              </span>
                            </td>
                            <td className="py-4 text-right">
                              {order.status === 'In Escrow' && (
                                <button
                                  onClick={() => {
                                    setSelectedEscrowOrder(order);
                                    setShowProofModal(true);
                                  }}
                                  className="py-2 px-4 bg-indigo-600 hover:bg-indigo-750 text-white font-extrabold rounded-xl transition-all shadow-sm flex items-center gap-1.5 ml-auto text-[11px]"
                                >
                                  <Send size={12} />
                                  <span>Submit Delivery Proof</span>
                                </button>
                              )}

                              {order.status === 'Proof Submitted' && (
                                <span className="text-[10px] text-slate-400 italic">Proof Uploaded (Awaiting Release)</span>
                              )}

                              {order.status === 'Disputed' && (
                                <span className="text-[10px] text-rose-500 font-bold flex items-center gap-1 justify-end">
                                  <AlertTriangle size={12} /> Under Dispute Review
                                </span>
                              )}

                              {order.status === 'Completed' && (
                                <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1 justify-end">
                                  <CheckCircle2 size={12} /> Funds Released
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-12 text-slate-400">
                  <Bookmark size={36} className="mx-auto text-slate-300 mb-3" />
                  <p className="font-bold text-slate-500 text-sm">No escrow deliveries active.</p>
                  <p className="text-xs text-slate-450 mt-0.5">Purchases of your listed digital licenses will appear here in held escrow security.</p>
                </div>
              )}
            </div>

            {/* Listed Products section */}
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden p-8">
              <h2 className="text-lg font-black text-slate-800 mb-6">Your Listed Products</h2>
              
              {products.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {products.map((product) => (
                    <div key={product.id} className="border border-slate-50 hover:border-slate-100 bg-slate-50/20 hover:bg-white rounded-2xl p-4 flex gap-4 items-center shadow-sm transition-all">
                      <div className="w-16 h-16 bg-white border border-slate-100 rounded-xl overflow-hidden flex-shrink-0 flex items-center justify-center">
                        {product.image ? (
                          <img src={product.image} alt={product.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-tr from-indigo-600 to-purple-650 flex items-center justify-center text-white p-3">
                            <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="currentColor" fillOpacity="0.8"/>
                              <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                              <path d="M2 12L17L22 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.5"/>
                            </svg>
                          </div>
                        )}
                      </div>
                      <div className="flex-grow min-w-0">
                        <h4 className="font-extrabold text-slate-850 text-sm truncate">{product.title}</h4>
                        <p className="text-xs text-slate-450 mt-0.5">{product.category} &bull; Qty: {product.quantity || 1}</p>
                        <p className="text-sm font-black text-indigo-650 mt-1">₹{Number(product.price).toFixed(2)}</p>
                      </div>
                      <button 
                        onClick={() => handleDeleteProduct(product.id)}
                        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors flex-shrink-0"
                        title="Delete Product"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-400">
                  <Package size={36} className="mx-auto text-slate-300 mb-3" />
                  <p className="font-bold text-slate-500 text-sm">No products listed by you yet.</p>
                  <p className="text-xs text-slate-450 mt-0.5">Click "Add New Product" to publish your first digital item to the marketplace.</p>
                </div>
              )}
            </div>
          </>
        )}

      </div>

      {/* Add Product Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl py-6 px-7 max-w-lg w-full max-h-[90vh] shadow-[0_20px_50px_rgba(0,0,0,0.1)] transform scale-100 text-left relative overflow-hidden flex flex-col">
            <button 
              onClick={() => setShowAddModal(false)}
              className="absolute top-5 right-5 p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <X size={18} />
            </button>

            <h3 className="text-2xl font-black text-slate-850 mb-1 flex items-center gap-2">
              <PlusCircle className="text-indigo-600" size={24} />
              <span>List New Product</span>
            </h3>
            <p className="text-xs text-slate-450 mb-6">List a digital product or application license for users to purchase.</p>

            {errorMsg && (
              <div className="p-3 bg-rose-50 text-rose-600 border border-rose-100 rounded-xl text-xs font-semibold mb-4">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleAddProduct} className="flex flex-col flex-grow overflow-hidden">
              <div className="flex-grow overflow-y-auto pr-1.5 space-y-4 max-h-[45vh] scrollbar-thin">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Product Title</label>
                  <input 
                    type="text"
                    required
                    placeholder="e.g. Apple iPad Pro"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-sm focus:outline-none transition-all placeholder-slate-400 text-slate-800 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Product Description</label>
                  <textarea 
                    placeholder="Describe your digital product, features, setup instructions, etc."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows="3"
                    required
                    className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-sm focus:outline-none transition-all placeholder-slate-400 text-slate-800 font-semibold resize-none"
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Price (₹ INR)</label>
                    <input 
                      type="number"
                      required
                      step="0.01"
                      placeholder="e.g. 499.00"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-sm focus:outline-none transition-all placeholder-slate-400 text-slate-800 font-semibold"
                    />
                    {price && Number(price) > 0 && (
                      <div className="mt-1.5 text-[10px] text-slate-500 font-bold bg-slate-50 border border-slate-100 p-2 rounded-lg space-y-0.5">
                        <div className="flex justify-between">
                          <span>Fee (0.5%):</span>
                          <span>₹{(Number(price) * 0.005).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>CGST (9%):</span>
                          <span>₹{(Number(price) * 0.09).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>SGST (9%):</span>
                          <span>₹{(Number(price) * 0.09).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between border-t border-slate-200 pt-0.5 font-extrabold text-indigo-600">
                          <span>Buyer Pays:</span>
                          <span>₹{(Number(price) * 1.185).toFixed(2)}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Category</label>
                    <select 
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-sm focus:outline-none transition-all text-slate-800 font-semibold"
                    >
                      <option value="Websites">Websites</option>
                      <option value="Play Console">Play Console</option>
                      <option value="App Source Code">App Source Code</option>
                      <option value="SaaS Products">SaaS Products</option>
                      <option value="Scripts">Scripts</option>
                      <option value="Templates">Templates</option>
                      <option value="APIs">APIs</option>
                      <option value="Telegram">Telegram</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Quantity</label>
                    <input 
                      type="number"
                      required
                      min="1"
                      placeholder="e.g. 5"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-sm focus:outline-none transition-all placeholder-slate-400 text-slate-800 font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Product Image URL</label>
                  <input 
                    type="url"
                    placeholder="https://example.com/image.jpg"
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                    required
                    className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-sm focus:outline-none transition-all placeholder-slate-400 text-slate-800 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Product Delivery File (ZIP, PDF, Code)</label>
                  <div className="relative border-2 border-dashed border-slate-200 hover:border-indigo-500 rounded-xl p-4 flex flex-col items-center justify-center bg-slate-50/50 hover:bg-white transition-all duration-200">
                    <input 
                      type="file"
                      required
                      onChange={(e) => setProductFile(e.target.files[0])}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    <Plus className="text-slate-400 mb-1" size={20} />
                    {productFile ? (
                      <span className="text-xs font-bold text-indigo-600">{productFile.name} ({(productFile.size / (1024 * 1024)).toFixed(2)} MB)</span>
                    ) : (
                      <span className="text-xs text-slate-450 font-bold">Select file or drag here to upload</span>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Product Screenshots/Photos (Multiple Photos)</label>
                  <div className="relative border-2 border-dashed border-slate-200 hover:border-indigo-500 rounded-xl p-4 flex flex-col items-center justify-center bg-slate-50/50 hover:bg-white transition-all duration-200">
                    <input 
                      type="file"
                      multiple
                      required
                      accept="image/*"
                      onChange={(e) => setScreenshots(Array.from(e.target.files))}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    <Plus className="text-slate-400 mb-1" size={20} />
                    {screenshots.length > 0 ? (
                      <span className="text-xs font-bold text-indigo-600">{screenshots.length} file(s) selected</span>
                    ) : (
                      <span className="text-xs text-slate-450 font-bold">Select screenshots or drag here to upload</span>
                    )}
                  </div>
                  {screenshots.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {screenshots.map((file, idx) => (
                        <span key={idx} className="inline-block text-[10px] bg-slate-100 border border-slate-205 px-2.5 py-1 rounded-lg truncate max-w-[150px]">{file.name}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-4 justify-end pt-5 border-t border-slate-100 mt-6 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-3 px-5 bg-slate-50 hover:bg-slate-100 border border-slate-205 text-slate-700 font-extrabold rounded-2xl transition-colors text-sm text-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 flex items-center justify-center gap-2 py-3 px-6 bg-indigo-600 hover:bg-indigo-750 active:scale-[0.98] text-white font-extrabold rounded-2xl transition-all text-sm disabled:opacity-50 shadow-sm"
                >
                  {submitting ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Check size={16} />
                  )}
                  <span>Publish Product</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Submit Delivery Proof Modal */}
      {showProofModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-[0_20px_50px_rgba(0,0,0,0.1)] text-left relative overflow-hidden">
            <button 
              onClick={() => setShowProofModal(false)}
              className="absolute top-5 right-5 p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <X size={18} />
            </button>

            <h3 className="text-2xl font-black text-slate-850 mb-1 flex items-center gap-2">
              <Send className="text-indigo-600" size={24} />
              <span>Submit Delivery Proof</span>
            </h3>
            <p className="text-xs text-slate-450 mb-6">Upload credentials, domain codes, or files. Once submitted, the buyer has 5 days to confirm or open a dispute before automatic release.</p>

            {proofError && (
              <div className="p-3 bg-rose-50 text-rose-600 border border-rose-100 rounded-xl text-xs font-semibold mb-4">
                {proofError}
              </div>
            )}

            <form onSubmit={handlePublishProof} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Proof Type</label>
                <select 
                  value={proofType}
                  onChange={(e) => setProofType(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-650 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-sm focus:outline-none transition-all text-slate-800 font-semibold"
                >
                  <option value="Domain Transfer">Domain Transfer Confirmation</option>
                  <option value="Access Credentials">Website Access Credentials</option>
                  <option value="Hosting Transfer">Hosting Transfer Proof</option>
                  <option value="Source Code">Source Code Delivery Link</option>
                  <option value="App Transfer">App Store Transfer Confirmation</option>
                  <option value="Other">Screenshots / Other Documents</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Proof Details / URLs / Credentials</label>
                <textarea 
                  required
                  rows={5}
                  placeholder="Paste access links, domain codes, or credentials. Provide detailed logs of your delivery here."
                  value={proofDetails}
                  onChange={(e) => setProofDetails(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-650 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-sm focus:outline-none transition-all placeholder-slate-400 text-slate-800 font-semibold font-mono resize-none"
                />
              </div>

              <div className="flex gap-4 justify-end pt-5 border-t border-slate-100 mt-6">
                <button
                  type="button"
                  onClick={() => setShowProofModal(false)}
                  className="flex-1 py-3 px-5 bg-slate-50 hover:bg-slate-100 border border-slate-205 text-slate-700 font-extrabold rounded-2xl transition-colors text-sm text-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingProof}
                  className="flex-1 flex items-center justify-center gap-2 py-3 px-6 bg-gradient-to-tr from-indigo-600 to-purple-600 hover:opacity-95 hover:shadow-lg hover:shadow-indigo-600/20 active:scale-[0.98] text-white font-extrabold rounded-2xl transition-all text-sm disabled:opacity-50"
                >
                  {submittingProof ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Check size={16} />
                  )}
                  <span>Submit Proof</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
