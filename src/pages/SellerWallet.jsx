import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Wallet, ArrowUpRight, ArrowDownLeft, Landmark, ArrowLeft, Loader2, RefreshCw, Check, X } from 'lucide-react';

const isPlaceholder = false;

export default function SellerWallet() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const userRole = profile?.role || user?.user_metadata?.role || 'buyer';

  const [transactions, setTransactions] = useState([]);
  const [availableBalance, setAvailableBalance] = useState(0);
  const [pendingBalance, setPendingBalance] = useState(0);
  const [totalWithdrawn, setTotalWithdrawn] = useState(0);
  const [loading, setLoading] = useState(true);

  // Withdraw states
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [withdrawSubmitting, setWithdrawSubmitting] = useState(false);
  const [withdrawError, setWithdrawError] = useState('');

  const handleWithdrawal = async (e) => {
    e.preventDefault();
    setWithdrawSubmitting(true);
    setWithdrawError('');

    try {
      const amount = parseFloat(withdrawAmount);
      if (isNaN(amount) || amount <= 0) {
        throw new Error('Please enter a valid withdrawal amount');
      }
      if (amount > availableBalance) {
        throw new Error('Withdrawal amount exceeds available balance');
      }

      if (isPlaceholder) {
        // Mock withdrawal logic
        const mockLedger = JSON.parse(localStorage.getItem('digimarket_mock_ledger') || '[]');
        mockLedger.push({
          id: 'tx-mock-withdraw-' + Math.random().toString(36).substr(2, 9),
          type: 'withdrawal',
          amount: amount,
          description: `Transferred to ${bankName} Bank (A/c ****${bankAccount.slice(-4)})`,
          created_at: new Date().toISOString(),
          status: 'Pending'
        });
        localStorage.setItem('digimarket_mock_ledger', JSON.stringify(mockLedger));
      } else {
        // Real Supabase withdrawal insert
        const insertPayload = {
          amount: amount,
          type: 'withdrawal',
          description: `Transferred to ${bankName} Bank (A/c ****${bankAccount.slice(-4)})`,
          status: 'Pending'
        };
        if (userRole === 'seller') {
          insertPayload.seller_id = user.id;
        } else {
          insertPayload.buyer_id = user.id;
        }

        const { error } = await supabase
          .from('transactions')
          .insert([insertPayload]);
        
        if (error) throw error;
      }

      // Reset states
      setWithdrawAmount('');
      setBankName('');
      setBankAccount('');
      setIfsc('');
      setShowWithdrawModal(false);
      await fetchWalletData();
    } catch (err) {
      setWithdrawError(err.message || 'Failed to request withdrawal');
    } finally {
      setWithdrawSubmitting(false);
    }
  };

  const fetchWalletData = async () => {
    try {
      setLoading(true);
      if (userRole === 'seller') {
        if (isPlaceholder) {
          const mockPurchases = JSON.parse(localStorage.getItem('digimarket_mock_purchases') || '[]');
          const sellerSales = mockPurchases.filter(p => p.seller_id === user.id);
          
          const mappedSales = sellerSales.map((p, idx) => ({
            id: p.id || `tx-mock-${idx}`,
            type: 'sale',
            amount: p.price,
            description: `Sold ${p.title}`,
            created_at: p.date || new Date().toISOString(),
            status: p.status || 'Completed'
          }));

          const mockLedger = JSON.parse(localStorage.getItem('digimarket_mock_ledger') || '[]');
          const customWithdrawals = mockLedger.filter(l => l.type === 'withdrawal');

          const allTx = [...mappedSales, ...customWithdrawals];
          setTransactions(allTx.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));

          const completedSales = mappedSales.filter(tx => tx.status === 'Completed');
          const totalSales = completedSales.reduce((acc, curr) => acc + curr.amount, 0);
          const withdrawnSum = customWithdrawals.reduce((acc, curr) => acc + curr.amount, 0);

          const mockEscrow = JSON.parse(localStorage.getItem('digimarket_mock_escrow') || '[]');
          const sellerEscrow = mockEscrow.filter(e => e.seller_id === user.id);
          const heldEscrow = sellerEscrow.filter(e => ['In Escrow', 'Proof Submitted', 'Disputed'].includes(e.status));
          const escrowSum = heldEscrow.reduce((acc, curr) => acc + curr.amount, 0);

          setAvailableBalance(totalSales - withdrawnSum);
          setPendingBalance(escrowSum);
          setTotalWithdrawn(withdrawnSum);
        } else {
          // Real Supabase data
          const { data: dbTx, error } = await supabase
            .from('transactions')
            .select('*')
            .eq('seller_id', user.id)
            .order('created_at', { ascending: false });
          
          if (error) throw error;

          const { data: dbEscrow, error: escrowError } = await supabase
            .from('escrow_orders')
            .select('*')
            .eq('seller_id', user.id);

          if (escrowError) throw escrowError;

          setTransactions(dbTx || []);

          const completedEscrows = (dbEscrow || []).filter(e => e.status === 'Completed');
          const totalSales = completedEscrows.reduce((acc, curr) => acc + Number(curr.amount), 0);

          const withdrawals = (dbTx || []).filter(tx => tx.type === 'withdrawal');
          const totalWithdrawals = withdrawals.reduce((acc, curr) => acc + Number(curr.amount), 0);

          const heldEscrow = (dbEscrow || []).filter(e => ['In Escrow', 'Proof Submitted', 'Disputed'].includes(e.status));
          const escrowSum = heldEscrow.reduce((acc, curr) => acc + Number(curr.amount), 0);

          setAvailableBalance(totalSales - totalWithdrawals);
          setTotalWithdrawn(totalWithdrawals);
          setPendingBalance(escrowSum);
        }
      } else {
        // Buyer wallet data calculation
        if (isPlaceholder) {
          const mockPurchases = JSON.parse(localStorage.getItem('digimarket_mock_purchases') || '[]');
          const buyerPurchases = mockPurchases.filter(p => p.buyer_id === user.id);
          
          const mappedRefunds = buyerPurchases.filter(p => p.status === 'Refunded').map((p, idx) => ({
            id: `refund-${idx}-${p.id}`,
            type: 'refund',
            amount: p.price,
            description: `Refunded: ${p.title}`,
            created_at: new Date().toISOString(),
            status: 'Completed'
          }));

          const walletSpends = buyerPurchases.filter(p => p.payment_method === 'wallet').map((p, idx) => ({
            id: `spend-${idx}-${p.id}`,
            type: 'wallet_spend',
            amount: p.price,
            description: `Paid via Wallet: ${p.title}`,
            created_at: new Date().toISOString(),
            status: 'Completed'
          }));

          const mockLedger = JSON.parse(localStorage.getItem('digimarket_mock_ledger') || '[]');
          const customWithdrawals = mockLedger.filter(l => l.type === 'withdrawal');

          const allTx = [...mappedRefunds, ...walletSpends, ...customWithdrawals];
          setTransactions(allTx.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));

          const totalRefunds = mappedRefunds.reduce((acc, curr) => acc + curr.amount, 0);
          const totalSpends = walletSpends.reduce((acc, curr) => acc + curr.amount, 0);
          const withdrawnSum = customWithdrawals.reduce((acc, curr) => acc + curr.amount, 0);

          setAvailableBalance(Math.max(0, totalRefunds - totalSpends - withdrawnSum));
          setPendingBalance(0);
          setTotalWithdrawn(withdrawnSum);
        } else {
          // Real Supabase Buyer Wallet
          const { data: dbTx, error } = await supabase
            .from('transactions')
            .select('*')
            .eq('buyer_id', user.id)
            .order('created_at', { ascending: false });

          if (error) throw error;

          setTransactions(dbTx || []);

          const refunds = (dbTx || []).filter(tx => tx.status === 'Refunded');
          const totalRefunds = refunds.reduce((acc, curr) => acc + Number(curr.amount), 0);

          const walletSpends = (dbTx || []).filter(tx => tx.type === 'wallet_spend');
          const totalSpends = walletSpends.reduce((acc, curr) => acc + Number(curr.amount), 0);

          const withdrawals = (dbTx || []).filter(tx => tx.type === 'withdrawal');
          const totalWithdrawals = withdrawals.reduce((acc, curr) => acc + Number(curr.amount), 0);

          setAvailableBalance(Math.max(0, totalRefunds - totalSpends - totalWithdrawals));
          setTotalWithdrawn(totalWithdrawals);
          setPendingBalance(0);
        }
      }
    } catch (err) {
      console.error('Error fetching wallet transactions:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchWalletData();
  }, [user, userRole, navigate]);

  if (!user) return null;

  return (
    <div className="min-h-screen pt-24 pb-12 bg-slate-50 relative overflow-hidden z-10">
      {/* Background glowing shapes */}
      <div className="absolute top-20 left-1/4 w-[500px] h-[500px] bg-indigo-200/20 rounded-full blur-3xl -z-10 pointer-events-none animate-pulse duration-[8000ms]"></div>
      <div className="absolute top-40 right-1/4 w-[600px] h-[600px] bg-purple-200/15 rounded-full blur-3xl -z-10 pointer-events-none animate-pulse duration-[10000ms]"></div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Back Button */}
        <button 
          onClick={() => navigate(-1)}
          className="flex items-center space-x-2 text-slate-500 hover:text-indigo-650 mb-6 font-bold transition-colors focus:outline-none cursor-pointer"
        >
          <ArrowLeft size={16} />
          <span>Back</span>
        </button>

        {/* Header */}
        <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-black text-slate-800 tracking-tight flex items-center gap-3">
              <Wallet className="text-indigo-650" size={32} />
              <span>{userRole === 'seller' ? 'Seller Wallet' : 'Buyer Wallet'}</span>
            </h1>
            <p className="text-sm text-slate-500 mt-1 font-medium">
              {userRole === 'seller' 
                ? 'Check your earnings balance, issue payout withdrawals, and inspect your financial ledger logs.'
                : 'Check your refunded wallet balance, request payouts to your bank, and view transaction spends.'
              }
            </p>
          </div>
          <button 
            onClick={fetchWalletData}
            className="p-2.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-50 rounded-xl transition-all border border-slate-200 bg-white shadow-sm flex items-center justify-center cursor-pointer"
          >
            <RefreshCw size={16} />
          </button>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <Loader2 className="animate-spin text-indigo-600 mb-4" size={32} />
            <p className="text-sm font-semibold">Loading ledger transactions...</p>
          </div>
        ) : (
          <>
            {/* Balance Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
              <div className="bg-gradient-to-br from-indigo-600 to-purple-650 text-white rounded-3xl p-6 shadow-lg shadow-indigo-600/20 flex flex-col justify-between">
                <div>
                  <p className="text-[10px] text-white/95 uppercase tracking-wider font-extrabold">Available Balance</p>
                  <h3 className="text-3xl font-black mt-1 text-white">₹{availableBalance.toFixed(2)}</h3>
                </div>
                <button 
                  onClick={() => {
                    if (availableBalance <= 0) {
                      alert("You have ₹0.00 available balance to withdraw.");
                      return;
                    }
                    setShowWithdrawModal(true);
                  }}
                  className="w-full mt-6 py-2.5 px-4 bg-white text-indigo-600 font-black rounded-xl text-xs hover:bg-slate-50 transition-colors shadow-sm active:scale-[0.98] cursor-pointer"
                >
                  Withdraw to Bank
                </button>
              </div>

              {userRole === 'seller' ? (
                <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-md shadow-slate-100/50 flex flex-col justify-between">
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Pending Clearance (In Escrow)</p>
                    <h3 className="text-2xl font-black text-slate-800 mt-1">₹{pendingBalance.toFixed(2)}</h3>
                  </div>
                  <p className="text-[10px] text-slate-450 mt-4 leading-relaxed font-semibold">Funds are held securely in escrow until delivery is verified by the buyer or system.</p>
                </div>
              ) : (
                <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-md shadow-slate-100/50 flex flex-col justify-between">
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Wallet Security</p>
                    <h3 className="text-xl font-black text-slate-800 mt-1">100% Secure</h3>
                  </div>
                  <p className="text-[10px] text-slate-455 mt-4 leading-relaxed font-semibold">Your funds are protected by DigiMarket Escrow services. Withdraw anytime to your bank.</p>
                </div>
              )}

              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-md shadow-slate-100/50 flex flex-col justify-between">
                <div>
                  <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Total Withdrawn</p>
                  <h3 className="text-2xl font-black text-slate-850 mt-1">₹{totalWithdrawn.toFixed(2)}</h3>
                </div>
                {(() => {
                  const lastWithdrawal = transactions.find(tx => tx.type === 'withdrawal');
                  return lastWithdrawal ? (
                    <p className="text-[10px] text-slate-500 mt-4 flex items-center gap-1 font-bold">
                      <Landmark size={12} className="text-indigo-600" /> Connected: {lastWithdrawal.description.replace('Transferred to ', '')}
                    </p>
                  ) : (
                    <p className="text-[10px] text-slate-450 mt-4 leading-relaxed font-semibold">No connected bank history.</p>
                  );
                })()}
              </div>
            </div>

            {/* Transaction History */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-md shadow-slate-100/50 overflow-hidden p-8">
              <h2 className="text-lg font-black text-slate-800 mb-6">Financial Ledger History</h2>
              
              {transactions.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {transactions.map((tx) => {
                    const isCredit = tx.type === 'sale' || tx.type === 'refund' || tx.status === 'Refunded';
                    return (
                      <div key={tx.id} className="py-4 flex justify-between items-center first:pt-0 last:pb-0 gap-4">
                        <div className="flex items-center space-x-3">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                            isCredit ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                          }`}>
                            {isCredit ? <ArrowUpRight size={18} /> : <ArrowDownLeft size={18} />}
                          </div>
                          <div>
                            <p className="font-extrabold text-slate-800 text-sm">{tx.description}</p>
                            <p className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-2">
                              <span>{new Date(tx.created_at).toLocaleString()}</span>
                              <span className={`px-1.5 py-0.5 rounded text-[8px] uppercase font-extrabold ${
                                tx.status === 'In Escrow' ? 'bg-amber-50 text-amber-700' :
                                tx.status === 'Proof Submitted' ? 'bg-indigo-50 text-indigo-700' :
                                tx.status === 'Disputed' ? 'bg-rose-50 text-rose-700' :
                                tx.status === 'Refunded' ? 'bg-indigo-50 text-indigo-750' :
                                'bg-emerald-50 text-emerald-700'
                              }`}>
                                {tx.status}
                              </span>
                            </p>
                          </div>
                        </div>
                        <span className={`font-black text-sm whitespace-nowrap ${isCredit ? 'text-emerald-600' : 'text-slate-800'}`}>
                          {isCredit ? '+' : '-'}₹{Number(tx.amount).toFixed(2)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-400">
                  <RefreshCw size={36} className="mx-auto text-slate-350 mb-3" />
                  <p className="font-bold text-slate-500 text-sm">No transactions yet.</p>
                  <p className="text-xs text-slate-450 mt-0.5">Your financial updates and ledger transactions will appear here.</p>
                </div>
              )}
            </div>
          </>
        )}

      </div>

      {/* Withdraw Modal */}
      {showWithdrawModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-[0_20px_50px_rgba(0,0,0,0.1)] text-left relative overflow-hidden">
            <button 
              onClick={() => setShowWithdrawModal(false)}
              className="absolute top-5 right-5 p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <X size={18} />
            </button>

            <h3 className="text-2xl font-black text-slate-850 mb-1 flex items-center gap-2">
              <Landmark className="text-indigo-600" size={24} />
              <span>Withdraw to Bank</span>
            </h3>
            <p className="text-xs text-slate-450 mb-6">Transfer your available refunded wallet balance to your bank account.</p>

            {withdrawError && (
              <div className="p-3 bg-rose-50 text-rose-600 border border-rose-100 rounded-xl text-xs font-semibold mb-4">
                {withdrawError}
              </div>
            )}

            <form onSubmit={handleWithdrawal} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Available Balance</label>
                <div className="text-2xl font-black text-indigo-650">₹{availableBalance.toFixed(2)}</div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Withdraw Amount (₹ INR)</label>
                <input 
                  type="number"
                  required
                  step="0.01"
                  min="1"
                  placeholder="e.g. 500.00"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-650 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-sm focus:outline-none transition-all placeholder-slate-400 text-slate-800 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Bank Name</label>
                <input 
                  type="text"
                  required
                  placeholder="e.g. HDFC Bank, State Bank of India"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-650 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-sm focus:outline-none transition-all placeholder-slate-400 text-slate-800 font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Bank Account Number</label>
                  <input 
                    type="text"
                    required
                    placeholder="e.g. 10023456789"
                    value={bankAccount}
                    onChange={(e) => setBankAccount(e.target.value)}
                    className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-650 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-sm focus:outline-none transition-all placeholder-slate-400 text-slate-800 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Bank IFSC Code</label>
                  <input 
                    type="text"
                    required
                    placeholder="e.g. HDFC0000245"
                    value={ifsc}
                    onChange={(e) => setIfsc(e.target.value)}
                    className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-650 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-sm focus:outline-none transition-all placeholder-slate-400 text-slate-800 font-semibold"
                  />
                </div>
              </div>

              <div className="flex gap-4 justify-end pt-5 border-t border-slate-100 mt-6">
                <button
                  type="button"
                  onClick={() => setShowWithdrawModal(false)}
                  className="flex-1 py-3 px-5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-extrabold rounded-2xl transition-colors text-sm text-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={withdrawSubmitting}
                  className="flex-1 flex items-center justify-center gap-2 py-3 px-6 bg-gradient-to-tr from-indigo-600 to-purple-650 hover:opacity-95 hover:shadow-lg hover:shadow-indigo-600/20 active:scale-[0.98] text-white font-extrabold rounded-2xl transition-all text-sm disabled:opacity-50"
                >
                  {withdrawSubmitting ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Check size={16} />
                  )}
                  <span>Withdraw Funds</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
