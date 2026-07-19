import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { 
  ShieldAlert, Landmark, ArrowLeft, Loader2, RefreshCw, 
  AlertTriangle, CheckCircle2, ShieldOff, Terminal, Info, Users, Clock, HelpCircle
} from 'lucide-react';

const isPlaceholder = false;

export default function AdminDisputes() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const userRole = profile?.role || user?.user_metadata?.role || 'buyer';

  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalEscrow: 0,
    activeDisputes: 0,
    completedTx: 0,
    escrowAmount: 0
  });

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      if (isPlaceholder) {
        // Mock data fetch
        const mockEscrow = JSON.parse(localStorage.getItem('digimarket_mock_escrow') || '[]');
        
        // Filter disputed items
        const disputedList = mockEscrow.filter(e => e.status === 'Disputed');
        setDisputes(disputedList);

        // Stats calculation
        const escrowSum = mockEscrow
          .filter(e => ['In Escrow', 'Proof Submitted', 'Disputed'].includes(e.status))
          .reduce((acc, curr) => acc + curr.amount, 0);
        
        setStats({
          totalEscrow: mockEscrow.length,
          activeDisputes: disputedList.length,
          completedTx: mockEscrow.filter(e => e.status === 'Completed').length,
          escrowAmount: escrowSum
        });
      } else {
        // Live Supabase fetch
        // 1. Fetch all escrow orders
        const { data: allEscrow, error: allErr } = await supabase
          .from('escrow_orders')
          .select('*, seller:seller_id(full_name, email), transaction:transaction_id(*, product:product_id(*))')
          .order('created_at', { ascending: false });

        if (allErr) throw allErr;

        // Filter disputed ones
        const disputedList = (allEscrow || []).filter(e => e.status === 'Disputed');
        setDisputes(disputedList);

        // Calculate stats
        const escrowSum = (allEscrow || [])
          .filter(e => ['In Escrow', 'Proof Submitted', 'Disputed'].includes(e.status))
          .reduce((acc, curr) => acc + Number(curr.amount), 0);

        setStats({
          totalEscrow: allEscrow.length,
          activeDisputes: disputedList.length,
          completedTx: allEscrow.filter(e => e.status === 'Completed').length,
          escrowAmount: escrowSum
        });
      }
    } catch (err) {
      console.error('Error fetching admin disputes data:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user || userRole !== 'admin') {
      navigate('/products');
      return;
    }
    fetchAdminData();
  }, [user, userRole, navigate]);

  const handleAdminAction = async (orderId, actionType, reason = '') => {
    const confirmMsg = actionType === 'release' 
      ? 'Are you sure you want to RELEASE payment to the seller? This resolves the dispute.'
      : actionType === 'refund'
        ? 'Are you sure you want to REFUND the buyer? This resolves the dispute.'
        : 'Request additional evidence from both parties?';

    if (!window.confirm(confirmMsg)) return;

    try {
      const now = new Date().toISOString();
      const actionLabel = actionType === 'release' 
        ? 'Dispute Resolved (Payment Released to Seller by Admin)'
        : actionType === 'refund'
          ? 'Dispute Resolved (Refunded to Buyer by Admin)'
          : `Evidence Requested: "${reason}"`;

      if (isPlaceholder) {
        const allEscrow = JSON.parse(localStorage.getItem('digimarket_mock_escrow') || '[]');
        const updated = allEscrow.map(o => {
          if (o.id === orderId) {
            o.status = actionType === 'release' ? 'Completed' : actionType === 'refund' ? 'Refunded' : 'Disputed';
            o.activity_logs.push({ action: actionLabel, timestamp: now, user: 'Admin' });

            // Update purchase transactions
            if (actionType !== 'evidence') {
              const mockPurchases = JSON.parse(localStorage.getItem('digimarket_mock_purchases') || '[]');
              const pIdx = mockPurchases.findIndex(p => p.id === o.transaction_id);
              if (pIdx !== -1) {
                mockPurchases[pIdx].status = actionType === 'release' ? 'Completed' : 'Refunded';
                localStorage.setItem('digimarket_mock_purchases', JSON.stringify(mockPurchases));
              }
            }
          }
          return o;
        });
        localStorage.setItem('digimarket_mock_escrow', JSON.stringify(updated));
      } else {
        const order = disputes.find(d => d.id === orderId);
        const updatedLogs = [...(order.activity_logs || []), { action: actionLabel, timestamp: now, user: 'Admin' }];

        // Update Escrow status
        const { error: escError } = await supabase
          .from('escrow_orders')
          .update({
            status: actionType === 'release' ? 'Completed' : actionType === 'refund' ? 'Refunded' : 'Disputed',
            activity_logs: updatedLogs
          })
          .eq('id', orderId);
        if (escError) throw escError;

        // Update Transaction status
        if (actionType !== 'evidence') {
          const { error: txError } = await supabase
            .from('transactions')
            .update({ status: actionType === 'release' ? 'Completed' : 'Refunded' })
            .eq('id', order.transaction_id);
          if (txError) throw txError;
        }
      }
      alert('Action successfully processed!');
      await fetchAdminData();
    } catch (err) {
      alert(err.message || 'Action failed');
    }
  };

  if (!user || userRole !== 'admin') return null;

  return (
    <div className="min-h-screen pt-24 pb-12 bg-[#F8FAFC]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Back Button */}
        <button 
          onClick={() => navigate(-1)}
          className="flex items-center space-x-2 text-slate-500 hover:text-indigo-600 mb-6 font-semibold transition-colors focus:outline-none"
        >
          <ArrowLeft size={16} />
          <span>Back</span>
        </button>

        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-black text-slate-800 tracking-tight flex items-center gap-3">
              <ShieldAlert className="text-red-600" size={32} />
              <span>Admin Dispute & Trust Operations</span>
            </h1>
            <p className="text-sm text-slate-400 mt-1">Review active transaction disputes, inspect seller proofs, buyer complaints, and verify platform escrow balances.</p>
          </div>
          <button 
            onClick={fetchAdminData}
            className="p-2.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-50 rounded-xl transition-all border border-slate-200 bg-white shadow-sm"
          >
            <RefreshCw size={16} />
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
              <Landmark size={22} />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Escrow held Amount</p>
              <h3 className="text-2xl font-black text-slate-850 mt-0.5">₹{stats.escrowAmount.toFixed(2)}</h3>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
              <Clock size={22} />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Pending Deliveries</p>
              <h3 className="text-2xl font-black text-slate-850 mt-0.5">{stats.totalEscrow - stats.completedTx} Escrows</h3>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center flex-shrink-0">
              <AlertTriangle size={22} />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Active Disputes</p>
              <h3 className="text-2xl font-black text-slate-850 mt-0.5">{stats.activeDisputes} Disputes</h3>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
              <CheckCircle2 size={22} />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Completed Transfers</p>
              <h3 className="text-2xl font-black text-slate-850 mt-0.5">{stats.completedTx} Cleared</h3>
            </div>
          </div>
        </div>

        {/* Dispute Panel list */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400 bg-white rounded-3xl border border-slate-100 shadow-sm">
            <Loader2 className="animate-spin text-indigo-600 mb-4" size={32} />
            <p className="text-sm font-semibold">Loading dispute logs...</p>
          </div>
        ) : disputes.length > 0 ? (
          <div className="space-y-6">
            {disputes.map((dispute) => {
              const title = dispute.title || dispute.transaction?.description || 'Digital Project';
              return (
                <div key={dispute.id} className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden p-6">
                  
                  {/* Summary row */}
                  <div className="flex justify-between items-start flex-wrap gap-4 border-b border-slate-50 pb-4 mb-4">
                    <div>
                      <span className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-100 px-2.5 py-1 rounded-full uppercase">
                        Dispute Active
                      </span>
                      <h4 className="text-lg font-black text-slate-800 mt-2 flex items-center gap-2">
                        <span>{title}</span>
                        <span className="text-slate-400 text-xs font-semibold">(${dispute.amount})</span>
                      </h4>
                      <p className="text-xs text-slate-400 mt-1">Escrow ID: #{dispute.id}</p>
                    </div>

                    <div className="text-right text-xs">
                      <p className="text-slate-400 uppercase tracking-wider text-[10px] font-bold">Disputed Opened</p>
                      <p className="font-extrabold text-slate-700 mt-0.5">
                        {dispute.dispute_opened_at ? new Date(dispute.dispute_opened_at).toLocaleString() : 'Date N/A'}
                      </p>
                    </div>
                  </div>

                  {/* Details column grids */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    {/* Buyer & Seller details */}
                    <div className="space-y-4">
                      <h5 className="text-[10px] text-slate-400 uppercase tracking-wider font-extrabold">Parties Involved</h5>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                          <p className="text-[9px] text-slate-400 uppercase font-bold">Buyer Details</p>
                          <p className="font-extrabold text-slate-800 mt-1 truncate">{dispute.buyer?.full_name || 'Buyer Account'}</p>
                          <p className="text-[10px] text-slate-500 truncate mt-0.5">{dispute.buyer?.email || 'buyer@example.com'}</p>
                          <p className="text-[9px] text-slate-400 mt-2 font-mono">IP: {dispute.buyer_ip || '127.0.0.1'}</p>
                        </div>

                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                          <p className="text-[9px] text-slate-400 uppercase font-bold">Seller Details</p>
                          <p className="font-extrabold text-slate-800 mt-1 truncate">{dispute.seller?.full_name || dispute.seller_name || 'Seller Account'}</p>
                          <p className="text-[10px] text-slate-500 truncate mt-0.5">{dispute.seller?.email || 'seller@example.com'}</p>
                          <p className="text-[9px] text-slate-400 mt-2 font-mono">Success Rate: {stats.completedTx > 0 ? '95%' : '100%'}</p>
                        </div>
                      </div>

                      {/* Dispute Reason */}
                      <div className="bg-rose-50/30 border border-rose-100 rounded-2xl p-4">
                        <h6 className="text-[10px] text-rose-800 uppercase tracking-wider font-extrabold mb-1">Buyer Complaint Reason</h6>
                        <p className="text-xs font-semibold text-rose-700">{dispute.dispute_reason}</p>
                      </div>
                    </div>

                    {/* Proof Details & Logs */}
                    <div className="space-y-4">
                      <h5 className="text-[10px] text-slate-400 uppercase tracking-wider font-extrabold">Delivery Proof Logs</h5>
                      {dispute.proof_submitted_at ? (
                        <div className="bg-indigo-50/20 border border-indigo-100 rounded-2xl p-4 space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] font-bold bg-indigo-50 border border-indigo-100 text-indigo-700 px-2 py-0.5 rounded">
                              {dispute.proof_type}
                            </span>
                            <span className="text-[9px] text-slate-400">Uploaded {new Date(dispute.proof_submitted_at).toLocaleDateString()}</span>
                          </div>
                          <p className="text-xs font-semibold text-indigo-800 font-mono bg-white p-3 rounded-xl border border-indigo-50 overflow-x-auto whitespace-pre-wrap max-h-32">
                            {dispute.proof_details}
                          </p>
                        </div>
                      ) : (
                        <div className="bg-slate-50 border border-slate-100 rounded-2xl p-6 text-center text-xs text-slate-400">
                          No delivery proof submitted by the seller yet.
                        </div>
                      )}

                      {/* Audit Trail */}
                      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                        <h6 className="text-[9px] text-slate-400 uppercase tracking-wider font-extrabold mb-2">Audit Logs Timeline</h6>
                        <div className="space-y-1 max-h-24 overflow-y-auto">
                          {(dispute.activity_logs || []).map((log, idx) => (
                            <div key={idx} className="flex justify-between text-[10px] font-mono text-slate-500">
                              <span>&bull; {log.action}</span>
                              <span className="text-[9px]">{new Date(log.timestamp).toLocaleDateString()}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Admin Resolution Controls */}
                  <div className="flex justify-end gap-3 pt-4 border-t border-slate-50">
                    <button 
                      onClick={() => {
                        const reason = prompt('Enter request message/evidence detail:');
                        if (reason) handleAdminAction(dispute.id, 'evidence', reason);
                      }}
                      className="px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-xs transition-colors flex items-center gap-1"
                    >
                      <HelpCircle size={14} />
                      <span>Request Evidence</span>
                    </button>
                    
                    <button 
                      onClick={() => handleAdminAction(dispute.id, 'refund')}
                      className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition-all shadow-md shadow-rose-600/20 flex items-center gap-1.5"
                    >
                      <ShieldOff size={14} />
                      <span>Refund Buyer</span>
                    </button>

                    <button 
                      onClick={() => handleAdminAction(dispute.id, 'release')}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-all shadow-md shadow-emerald-600/10 flex items-center gap-1.5"
                    >
                      <CheckCircle2 size={14} />
                      <span>Release Funds to Seller</span>
                    </button>
                  </div>

                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-16 text-center border border-slate-100 shadow-sm">
            <div className="w-16 h-16 bg-slate-50 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 size={24} className="text-emerald-500" />
            </div>
            <h3 className="font-bold text-slate-800 mb-1">All Clear!</h3>
            <p className="text-xs text-slate-400 max-w-xs mx-auto">There are no active buyer disputes or pending escrow conflicts to resolve right now.</p>
          </div>
        )}

      </div>
    </div>
  );
}
