import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { 
  ShoppingBag, Calendar, DollarSign, ChevronRight, Package, ArrowLeft, 
  ShieldCheck, AlertTriangle, CheckCircle2, MessageSquare, Clock, X, Info, Landmark, Loader2, Star
} from 'lucide-react';
import { submitSellerRating, parseFullName, renderBlueTick } from '../lib/utils';

const isPlaceholder = false;

export default function Orders() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const getProductFileDetails = (order) => {
    if (order.file_name) {
      return {
        name: order.file_name,
        size: order.file_size || '1.2 MB',
        url: '#'
      };
    }
    const files = order.transaction?.product?.product_files;
    if (files && files.length > 0) {
      return {
        name: files[0].file_url.split('/').pop() || 'downloaded_assets.zip',
        size: 'Instant Delivery',
        url: files[0].file_url
      };
    }
    return {
      name: 'premium_digital_license_assets.zip',
      size: '14.8 MB',
      url: '#'
    };
  };

  const [escrowOrders, setEscrowOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [disputingOrder, setDisputingOrder] = useState(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [reqInfoOrder, setReqInfoOrder] = useState(null);
  const [infoRequestText, setInfoRequestText] = useState('');
  
  // Rating states
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedRatingOrder, setSelectedRatingOrder] = useState(null);
  const [ratingValue, setRatingValue] = useState(5);
  const [ratingComment, setRatingComment] = useState('');

  const fetchOrders = async () => {
    try {
      setLoading(true);
      if (isPlaceholder) {
        const mockEscrow = JSON.parse(localStorage.getItem('digimarket_mock_escrow') || '[]');
        const buyerEscrow = mockEscrow.filter(e => e.buyer_id === user.id);
        
        // Auto-release check for mock mode
        const updatedEscrow = await Promise.all(buyerEscrow.map(async (order) => {
          if (order.status === 'Proof Submitted' && order.proof_submitted_at) {
            const timePassed = Date.now() - new Date(order.proof_submitted_at).getTime();
            const fiveDays = 5 * 24 * 60 * 60 * 1000;
            if (timePassed >= fiveDays) {
              order.status = 'Completed';
              order.activity_logs.push({ action: 'Auto-Released (5 days countdown expired)', timestamp: new Date().toISOString(), user: 'System' });
              
              // Update mock purchases too
              const mockPurchases = JSON.parse(localStorage.getItem('digimarket_mock_purchases') || '[]');
              const pIdx = mockPurchases.findIndex(p => p.id === order.transaction_id);
              if (pIdx !== -1) {
                mockPurchases[pIdx].status = 'Completed';
                localStorage.setItem('digimarket_mock_purchases', JSON.stringify(mockPurchases));
              }
            }
          }
          return order;
        }));

        if (JSON.stringify(buyerEscrow) !== JSON.stringify(updatedEscrow)) {
          // Save updated back
          const allMockEscrow = JSON.parse(localStorage.getItem('digimarket_mock_escrow') || '[]');
          const merged = allMockEscrow.map(e => {
            const up = updatedEscrow.find(u => u.id === e.id);
            return up || e;
          });
          localStorage.setItem('digimarket_mock_escrow', JSON.stringify(merged));
        }

        setEscrowOrders(updatedEscrow.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
      } else {
        // Real Supabase query
        const { data, error } = await supabase
          .from('escrow_orders')
          .select('*, seller:seller_id(full_name), transaction:transaction_id(*, product:product_id(*))')
          .eq('buyer_id', user.id)
          .order('created_at', { ascending: false });

        if (error) throw error;

        // Auto-release check for live database
        const checkedData = [];
        for (const order of (data || [])) {
          if (order.status === 'Proof Submitted' && order.proof_submitted_at) {
            const timePassed = Date.now() - new Date(order.proof_submitted_at).getTime();
            const fiveDays = 5 * 24 * 60 * 60 * 1000;
            if (timePassed >= fiveDays) {
              // Trigger Auto Release
              order.status = 'Completed';
              const updatedLogs = [...(order.activity_logs || []), { action: 'Auto-Released (5 days countdown expired)', timestamp: new Date().toISOString(), user: 'System' }];
              
              // 1. Update escrow_orders status
              await supabase
                .from('escrow_orders')
                .update({ status: 'Completed', activity_logs: updatedLogs })
                .eq('id', order.id);

              // 2. Update transactions status
              await supabase
                .from('transactions')
                .update({ status: 'Completed' })
                .eq('id', order.transaction_id);
            }
          }
          checkedData.push(order);
        }

        setEscrowOrders(checkedData);
      }
    } catch (err) {
      console.error('Error fetching orders:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchOrders();
  }, [user, navigate]);

  const handleConfirmDelivery = async (orderId) => {
    if (!window.confirm('Are you sure the delivery is complete? This will release the payment to the seller instantly.')) return;
    
    try {
      if (isPlaceholder) {
        const allEscrow = JSON.parse(localStorage.getItem('digimarket_mock_escrow') || '[]');
        const updated = allEscrow.map(e => {
          if (e.id === orderId) {
            e.status = 'Completed';
            e.activity_logs.push({ action: 'Delivery Confirmed (Payment Released)', timestamp: new Date().toISOString(), user: 'Buyer' });
            
            // Update purchase transaction status
            const mockPurchases = JSON.parse(localStorage.getItem('digimarket_mock_purchases') || '[]');
            const pIdx = mockPurchases.findIndex(p => p.id === e.transaction_id);
            if (pIdx !== -1) {
              mockPurchases[pIdx].status = 'Completed';
              localStorage.setItem('digimarket_mock_purchases', JSON.stringify(mockPurchases));
            }
          }
          return e;
        });
        localStorage.setItem('digimarket_mock_escrow', JSON.stringify(updated));
      } else {
        const order = escrowOrders.find(o => o.id === orderId);
        const updatedLogs = [...(order.activity_logs || []), { action: 'Delivery Confirmed (Payment Released)', timestamp: new Date().toISOString(), user: 'Buyer' }];

        // 1. Update escrow status
        const { error: escError } = await supabase
          .from('escrow_orders')
          .update({ status: 'Completed', activity_logs: updatedLogs })
          .eq('id', orderId);
        if (escError) throw escError;

        // 2. Update transaction status
        const { error: txError } = await supabase
          .from('transactions')
          .update({ status: 'Completed' })
          .eq('id', order.transaction_id);
        if (txError) throw txError;
      }
      alert('Payment successfully released to the seller!');
      await fetchOrders();
    } catch (err) {
      alert(err.message || 'Action failed.');
    }
  };

  const handleRatingSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRatingOrder) return;
    try {
      const ratingData = {
        order_id: selectedRatingOrder.id,
        seller_id: selectedRatingOrder.seller_id,
        seller_name: selectedRatingOrder.seller?.full_name || selectedRatingOrder.seller_name || 'Seller',
        buyer_id: user.id,
        rating: ratingValue,
        comment: ratingComment,
        created_at: new Date().toISOString()
      };
      
      // Save locally
      submitSellerRating(ratingData);
      
      // Save inside supabase order log to persist
      if (!isPlaceholder) {
        const updatedLogs = [
          ...(selectedRatingOrder.activity_logs || []), 
          { action: `Buyer rated seller ${ratingValue} Stars: "${ratingComment}"`, timestamp: new Date().toISOString(), user: 'Buyer' }
        ];
        await supabase
          .from('escrow_orders')
          .update({ activity_logs: updatedLogs })
          .eq('id', selectedRatingOrder.id);
      }
      
      alert('Thank you for rating the seller!');
      setShowRatingModal(false);
      fetchOrders();
    } catch (err) {
      alert('Failed to submit rating: ' + err.message);
    }
  };

  const handleOpenDispute = async (e) => {
    e.preventDefault();
    if (!disputeReason.trim()) return;

    try {
      if (isPlaceholder) {
        const allEscrow = JSON.parse(localStorage.getItem('digimarket_mock_escrow') || '[]');
        const updated = allEscrow.map(o => {
          if (o.id === disputingOrder.id) {
            if (o.status === 'Disputed') {
              throw new Error('You cannot open multiple disputes for the same order.');
            }
            o.status = 'Disputed';
            o.dispute_reason = disputeReason;
            o.dispute_opened_at = new Date().toISOString();
            o.activity_logs.push({ action: `Dispute Opened: ${disputeReason}`, timestamp: new Date().toISOString(), user: 'Buyer' });
          }
          return o;
        });
        localStorage.setItem('digimarket_mock_escrow', JSON.stringify(updated));
      } else {
        if (disputingOrder.status === 'Disputed') {
          throw new Error('You cannot open multiple disputes for the same order.');
        }

        const updatedLogs = [...(disputingOrder.activity_logs || []), { action: `Dispute Opened: ${disputeReason}`, timestamp: new Date().toISOString(), user: 'Buyer' }];

        const { error } = await supabase
          .from('escrow_orders')
          .update({
            status: 'Disputed',
            dispute_reason: disputeReason,
            dispute_opened_at: new Date().toISOString(),
            dispute_complainant: user.id,
            activity_logs: updatedLogs
          })
          .eq('id', disputingOrder.id);
        
        if (error) throw error;
      }
      alert('Dispute submitted successfully. An administrator will review your dispute soon.');
      setDisputingOrder(null);
      setDisputeReason('');
      await fetchOrders();
    } catch (err) {
      alert(err.message || 'Action failed.');
    }
  };

  const handleRequestInfo = async (e) => {
    e.preventDefault();
    if (!infoRequestText.trim()) return;

    try {
      if (isPlaceholder) {
        const allEscrow = JSON.parse(localStorage.getItem('digimarket_mock_escrow') || '[]');
        const updated = allEscrow.map(o => {
          if (o.id === reqInfoOrder.id) {
            o.activity_logs.push({ action: `Information Requested: "${infoRequestText}"`, timestamp: new Date().toISOString(), user: 'Buyer' });
          }
          return o;
        });
        localStorage.setItem('digimarket_mock_escrow', JSON.stringify(updated));
      } else {
        const updatedLogs = [...(reqInfoOrder.activity_logs || []), { action: `Information Requested: "${infoRequestText}"`, timestamp: new Date().toISOString(), user: 'Buyer' }];
        const { error } = await supabase
          .from('escrow_orders')
          .update({ activity_logs: updatedLogs })
          .eq('id', reqInfoOrder.id);
        
        if (error) throw error;
      }
      alert('Request sent to the seller!');
      setReqInfoOrder(null);
      setInfoRequestText('');
      await fetchOrders();
    } catch (err) {
      alert(err.message || 'Request failed.');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'In Escrow':
        return 'text-amber-700 bg-amber-50 border-amber-200';
      case 'Proof Submitted':
        return 'text-indigo-700 bg-indigo-50 border-indigo-200';
      case 'Disputed':
        return 'text-rose-700 bg-rose-50 border-rose-200';
      case 'Completed':
        return 'text-emerald-700 bg-emerald-50 border-emerald-200';
      case 'Refunded':
        return 'text-slate-700 bg-slate-50 border-slate-200';
      default:
        return 'text-slate-700 bg-slate-50 border-slate-200';
    }
  };

  const getCountdownText = (proofSubmittedAt) => {
    if (!proofSubmittedAt) return 'Calculating...';
    const limit = new Date(proofSubmittedAt).getTime() + 5 * 24 * 60 * 60 * 1000;
    const diff = limit - Date.now();
    
    if (diff <= 0) return 'Auto-releasing...';
    
    const days = Math.floor(diff / (24 * 60 * 60 * 1000));
    const hours = Math.floor((diff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
    const minutes = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000));
    
    return `${days}d ${hours}h ${minutes}m left for auto-release`;
  };

  if (!user) return null;

  return (
    <div className="min-h-screen pt-24 pb-12 bg-[#F8FAFC]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Back Button */}
        <button 
          onClick={() => navigate(-1)}
          className="flex items-center space-x-2 text-slate-500 hover:text-indigo-600 mb-6 font-semibold transition-colors focus:outline-none"
        >
          <ArrowLeft size={16} />
          <span>Back</span>
        </button>

        {/* Header */}
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-black text-slate-800 tracking-tight flex items-center gap-3">
              <ShoppingBag className="text-indigo-600" size={32} />
              <span>My Secure Escrow Purchases</span>
            </h1>
            <p className="text-sm text-slate-400 mt-1">Review escrow details, verify delivery files, and confirm transaction release logs.</p>
          </div>
          <div className="flex items-center gap-1 text-xs text-indigo-600 bg-indigo-50 border border-indigo-100 rounded-full px-3 py-1 font-bold">
            <ShieldCheck size={14} />
            <span>Escrow Protection Active</span>
          </div>
        </div>

        {/* Orders List */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400 bg-white rounded-3xl border border-slate-100 shadow-sm">
            <Loader2 className="animate-spin text-indigo-600 mb-4" size={32} />
            <p className="text-sm font-semibold">Loading secure purchases...</p>
          </div>
        ) : escrowOrders.length > 0 ? (
          <div className="space-y-6">
            {escrowOrders.map((order) => {
              const isSale = order.status === 'Completed';
              const title = order.title || order.transaction?.description || 'Digital Project License';
              const image = order.image || order.transaction?.product?.image;
              const sellerProfile = parseFullName(order.seller_name || order.seller?.full_name);

              return (
                <div 
                  key={order.id} 
                  className="bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow duration-300 overflow-hidden"
                >
                  {/* Order Top Summary */}
                  <div className="bg-slate-50/70 px-6 py-4 border-b border-slate-100 flex flex-wrap justify-between items-center gap-4 text-xs font-bold text-slate-500">
                    <div className="flex items-center gap-6 flex-wrap">
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-0.5">Escrow ID</p>
                        <p className="text-slate-850 font-extrabold text-sm text-indigo-600">#{order.id.slice(0, 8)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-0.5">Date Placed</p>
                        <p className="text-slate-770 flex items-center gap-1.5"><Calendar size={13} /> {new Date(order.created_at).toLocaleDateString()}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-0.5">Held Amount</p>
                        <p className="text-slate-800 font-extrabold text-sm">₹{order.amount}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-0.5">Seller</p>
                        <p className="text-slate-700 font-bold flex items-center gap-0.5">
                          {sellerProfile.name}
                          {renderBlueTick(sellerProfile.visibleBadges)}
                        </p>
                      </div>
                    </div>
                    
                    {/* Status Badge */}
                    <span className={`flex items-center gap-1.5 px-3 py-1.5 border rounded-full text-xs font-extrabold ${getStatusBadge(order.status)}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${isSale ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                      {order.status}
                    </span>
                  </div>

                  {/* Items list */}
                  <div className="p-6 flex items-center gap-6 border-b border-slate-50">
                    <div className="w-16 h-16 bg-slate-50 rounded-xl flex-shrink-0 flex items-center justify-center p-2 border border-slate-100 overflow-hidden">
                      {image ? (
                        <img 
                          src={image} 
                          alt={title} 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white">
                          <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="currentColor" fillOpacity="0.8"/>
                            <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </div>
                      )}
                    </div>
                    <div className="flex-grow">
                      <h4 className="font-extrabold text-slate-800 text-sm">{title}</h4>
                      <p className="text-xs text-slate-450 mt-0.5">Secure Transfer Category: {order.category || 'Digital Licensing'}</p>
                    </div>
                  </div>

                  {/* Escrow Details & Status Flow */}
                  <div className="px-6 py-5 bg-slate-50/30 border-b border-slate-50">
                    <h5 className="text-[10px] text-slate-400 uppercase tracking-wider font-extrabold mb-3">Escrow Status Details</h5>
                    
                    {order.status === 'In Escrow' && (
                      <div className="flex items-start gap-3 p-3 bg-amber-50/50 border border-amber-100 rounded-xl text-xs">
                        <Clock size={16} className="text-amber-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="font-bold text-amber-900">Held in Escrow Protection</p>
                          <p className="text-amber-700 mt-0.5">Your payment is secured by our system. Seller is preparing credentials/files for transfer.</p>
                        </div>
                      </div>
                    )}

                    {order.status === 'Proof Submitted' && (
                      <div className="space-y-4">
                        <div className="flex items-start gap-3 p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl text-xs">
                          <Clock size={16} className="text-indigo-600 mt-0.5 flex-shrink-0" />
                          <div className="flex-grow">
                            <p className="font-bold text-indigo-900">Delivery Proof Submitted</p>
                            <p className="text-indigo-700 mt-0.5">The seller has submitted details for release. Please review the credentials below.</p>
                            <p className="text-[11px] text-indigo-600 font-extrabold mt-2 bg-white inline-block px-2.5 py-1 rounded-lg border border-indigo-100">
                              {getCountdownText(order.proof_submitted_at)}
                            </p>
                          </div>
                        </div>

                        {/* Proof Content Card */}
                        <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-xs font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded">
                              {order.proof_type}
                            </span>
                            <span className="text-[10px] text-slate-400">Submitted at {new Date(order.proof_submitted_at).toLocaleString()}</span>
                          </div>
                          <p className="text-xs font-semibold text-slate-700 whitespace-pre-line bg-slate-50 p-3 rounded-xl border border-slate-100 font-mono">
                            {order.proof_details}
                          </p>
                        </div>
                      </div>
                    )}

                    {order.status === 'Disputed' && (
                      <div className="flex items-start gap-3 p-3 bg-rose-50/50 border border-rose-100 rounded-xl text-xs">
                        <AlertTriangle size={16} className="text-rose-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="font-bold text-rose-900">Active Dispute Resolution</p>
                          <p className="text-rose-700 mt-0.5">You have opened a dispute. Reason: "{order.dispute_reason}". Our support team is auditing the logs and will contact both parties.</p>
                        </div>
                      </div>
                    )}

                    {order.status === 'Completed' && (
                      <div className="flex items-start justify-between gap-3 p-3 bg-emerald-50/50 border border-emerald-100 rounded-xl text-xs flex-wrap">
                        <div className="flex items-start gap-3">
                          <CheckCircle2 size={16} className="text-emerald-600 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="font-bold text-emerald-900">Funds Released successfully</p>
                            <p className="text-emerald-700 mt-0.5">The escrow has resolved. Payment released to the seller.</p>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            setSelectedRatingOrder(order);
                            setRatingValue(5);
                            setRatingComment('');
                            setShowRatingModal(true);
                          }}
                          className="text-[11px] font-black py-1.5 px-3 bg-white hover:bg-slate-50 border border-slate-200 text-indigo-650 rounded-lg shadow-sm transition-all"
                        >
                          ⭐ Rate Seller
                        </button>
                      </div>
                    )}

                    {order.status === 'Refunded' && (
                      <div className="flex items-start gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
                        <Info size={16} className="text-slate-500 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="font-bold text-slate-800">Order Refunded</p>
                          <p className="text-slate-600 mt-0.5">This transaction has been refunded back to your account by an administrator.</p>
                        </div>
                      </div>
                    )}

                    {/* Paid Digital File Access Box */}
                    {order.status !== 'Refunded' && (
                      <div className="mt-4 bg-indigo-50/20 border border-indigo-100 rounded-2xl p-4 flex items-center justify-between gap-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                            <ShoppingBag size={20} />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-800">Purchased Digital File</p>
                            <p className="text-[10px] text-slate-500 font-semibold mt-0.5">
                              {getProductFileDetails(order).name} ({getProductFileDetails(order).size})
                            </p>
                          </div>
                        </div>
                        <a
                          href={getProductFileDetails(order).url}
                          download={getProductFileDetails(order).name}
                          onClick={(e) => {
                            if (getProductFileDetails(order).url === '#') {
                              e.preventDefault();
                              alert(`Downloading file: ${getProductFileDetails(order).name} (Simulated Download)`);
                            }
                          }}
                          className="py-2 px-4 bg-indigo-600 hover:bg-indigo-750 text-white font-extrabold rounded-xl transition-all shadow-sm text-xs cursor-pointer"
                        >
                          Download Asset
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Actions Section */}
                  {order.status === 'Proof Submitted' && (
                    <div className="px-6 py-4 bg-slate-50/20 border-t border-slate-100 flex flex-wrap justify-between items-center gap-3">
                      <div className="flex gap-2">
                        <button 
                          onClick={() => setDisputingOrder(order)}
                          className="px-4 py-2 border border-rose-200 text-rose-650 hover:bg-rose-50 rounded-xl text-xs font-bold transition-all"
                        >
                          Open Dispute
                        </button>
                        <button 
                          onClick={() => setReqInfoOrder(order)}
                          className="px-4 py-2 border border-slate-200 text-slate-650 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all"
                        >
                          Request More Info
                        </button>
                      </div>

                      <button 
                        onClick={() => handleConfirmDelivery(order.id)}
                        className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 hover:shadow-md text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                      >
                        <CheckCircle2 size={14} />
                        <span>Confirm & Release Payment</span>
                      </button>
                    </div>
                  )}

                  {order.status === 'In Escrow' && (
                    <div className="px-6 py-4 bg-slate-50/20 border-t border-slate-100 flex justify-end gap-2">
                      <button 
                        onClick={() => setDisputingOrder(order)}
                        className="px-4 py-2 border border-rose-200 text-rose-650 hover:bg-rose-50 rounded-xl text-xs font-bold transition-all"
                      >
                        Open Dispute
                      </button>
                      <button 
                        onClick={() => setReqInfoOrder(order)}
                        className="px-4 py-2 border border-slate-200 text-slate-650 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all"
                      >
                        Ask Question / Request Details
                      </button>
                    </div>
                  )}

                  {/* Activity Logs Timeline Toggle */}
                  <div className="bg-slate-50/10 px-6 py-3 border-t border-slate-100/50 flex flex-col gap-1 text-[11px] text-slate-400">
                    <p className="font-extrabold uppercase text-[9px] tracking-wider text-slate-400">Audit Logs Timeline</p>
                    <div className="mt-1 space-y-1.5">
                      {(order.activity_logs || []).map((log, idx) => (
                        <div key={idx} className="flex justify-between font-mono">
                          <span>&bull; {log.action} ({log.user})</span>
                          <span>{new Date(log.timestamp).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-sm">
            <div className="w-16 h-16 bg-slate-50 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-4">
              <Package size={24} />
            </div>
            <h3 className="font-bold text-slate-800 mb-1">No Orders Found</h3>
            <p className="text-xs text-slate-400 max-w-xs mx-auto mb-6">You haven't made any purchases yet. Head back to the products catalog to start shopping!</p>
            <Link 
              to="/products"
              className="inline-block py-2.5 px-6 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-indigo-600/10"
            >
              Browse Catalog
            </Link>
          </div>
        )}

      </div>

      {/* Dispute Modal Overlay */}
      {disputingOrder && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-[0_20px_50px_rgba(0,0,0,0.1)] text-left relative overflow-hidden">
            <button 
              onClick={() => setDisputingOrder(null)}
              className="absolute top-5 right-5 p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <X size={18} />
            </button>

            <h3 className="text-2xl font-black text-rose-800 mb-1 flex items-center gap-2">
              <AlertTriangle className="text-rose-600" size={24} />
              <span>Open Dispute / Report Issue</span>
            </h3>
            <p className="text-xs text-slate-450 mb-6">Report any issues with the delivered assets. Support will lock this order until a refund/release resolution is decided.</p>

            <form onSubmit={handleOpenDispute} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Complaint / Dispute Reason</label>
                <textarea 
                  required
                  rows={4}
                  placeholder="Explain what was wrong (e.g. invalid credentials, domain not transfered, source code files incomplete...)"
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-sm focus:outline-none transition-all placeholder-slate-400 text-slate-800 font-semibold resize-none"
                />
              </div>

              <div className="flex gap-4 justify-end pt-5 border-t border-slate-100 mt-6">
                <button
                  type="button"
                  onClick={() => setDisputingOrder(null)}
                  className="flex-1 py-3 px-5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-extrabold rounded-2xl transition-colors text-sm text-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 flex items-center justify-center gap-2 py-3 px-6 bg-gradient-to-tr from-rose-600 to-red-600 hover:opacity-95 hover:shadow-lg hover:shadow-rose-600/20 active:scale-[0.98] text-white font-extrabold rounded-2xl transition-all text-sm"
                >
                  Submit Dispute
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Request Info Modal Overlay */}
      {reqInfoOrder && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-[0_20px_50px_rgba(0,0,0,0.1)] text-left relative overflow-hidden">
            <button 
              onClick={() => setReqInfoOrder(null)}
              className="absolute top-5 right-5 p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <X size={18} />
            </button>

            <h3 className="text-2xl font-black text-indigo-900 mb-1 flex items-center gap-2">
              <MessageSquare className="text-indigo-600" size={24} />
              <span>Request Info from Seller</span>
            </h3>
            <p className="text-xs text-slate-450 mb-6">Ask the seller for clarification, access instructions, or details regarding the project delivery.</p>

            <form onSubmit={handleRequestInfo} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Message to Seller</label>
                <textarea 
                  required
                  rows={4}
                  placeholder="Write your request (e.g. Please provide hosting panel logins, or the source file download url...)"
                  value={infoRequestText}
                  onChange={(e) => setInfoRequestText(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-sm focus:outline-none transition-all placeholder-slate-400 text-slate-800 font-semibold resize-none"
                />
              </div>

              <div className="flex gap-4 justify-end pt-5 border-t border-slate-100 mt-6">
                <button
                  type="button"
                  onClick={() => setReqInfoOrder(null)}
                  className="flex-1 py-3 px-5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-extrabold rounded-2xl transition-colors text-sm text-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 flex items-center justify-center gap-2 py-3 px-6 bg-gradient-to-tr from-indigo-600 to-purple-600 hover:opacity-95 hover:shadow-lg hover:shadow-indigo-600/20 active:scale-[0.98] text-white font-extrabold rounded-2xl transition-all text-sm"
                >
                  Send Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rating Seller Modal Overlay */}
      {showRatingModal && selectedRatingOrder && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-[0_20px_50px_rgba(0,0,0,0.1)] text-left relative overflow-hidden">
            <button 
              onClick={() => setShowRatingModal(false)}
              className="absolute top-5 right-5 p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <X size={18} />
            </button>

            <h3 className="text-2xl font-black text-indigo-900 mb-1 flex items-center gap-2">
              <Star className="text-yellow-500 fill-current" size={24} />
              <span>Rate Seller</span>
            </h3>
            <p className="text-xs text-slate-450 mb-6">Leave feedback about your trading experience with {selectedRatingOrder.seller?.full_name?.split('|')[0] || selectedRatingOrder.seller_name || 'the seller'}.</p>

            <form onSubmit={handleRatingSubmit} className="space-y-5">
              <div className="flex flex-col items-center justify-center py-4 bg-slate-50 rounded-2xl border border-slate-100">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Select Stars</p>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRatingValue(star)}
                      className="p-1 hover:scale-110 transition-transform focus:outline-none"
                    >
                      <Star
                        size={32}
                        className={`${star <= ratingValue ? 'text-yellow-400 fill-current' : 'text-slate-200'}`}
                      />
                    </button>
                  ))}
                </div>
                <p className="text-xs font-black text-indigo-650 mt-3">{ratingValue === 5 ? 'Excellent ⭐⭐⭐⭐⭐' : ratingValue === 4 ? 'Good ⭐⭐⭐⭐' : ratingValue === 3 ? 'Average ⭐⭐⭐' : ratingValue === 2 ? 'Poor ⭐⭐' : 'Very Bad ⭐'}</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Write Review (Optional)</label>
                <textarea 
                  rows={3}
                  placeholder="Share details of your experience (e.g. fast communication, instant credentials delivery...)"
                  value={ratingComment}
                  onChange={(e) => setRatingComment(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-sm focus:outline-none transition-all placeholder-slate-400 text-slate-800 font-semibold resize-none"
                />
              </div>

              <div className="flex gap-4 justify-end pt-5 border-t border-slate-100 mt-6">
                <button
                  type="button"
                  onClick={() => setShowRatingModal(false)}
                  className="flex-1 py-3 px-5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-extrabold rounded-2xl transition-colors text-sm text-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 flex items-center justify-center gap-2 py-3 px-6 bg-gradient-to-tr from-indigo-600 to-purple-600 hover:opacity-95 hover:shadow-lg hover:shadow-indigo-600/20 active:scale-[0.98] text-white font-extrabold rounded-2xl transition-all text-sm"
                >
                  Submit Rating
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
