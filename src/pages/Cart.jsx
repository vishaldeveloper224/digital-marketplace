import { useState, useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag, ShieldCheck, Loader2, CreditCard, QrCode, Landmark, CheckCircle2, Wallet } from 'lucide-react';

export default function Cart() {
  const { cartItems, removeFromCart, updateQuantity, clearCart, cartTotal } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Payment states
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [paymentStep, setPaymentStep] = useState('form');
  const [cardNo, setCardNo] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardName, setCardName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [txnId, setTxnId] = useState('');
  const [walletBalance, setWalletBalance] = useState(0);

  const isPlaceholder = false;

  useEffect(() => {
    if (!user) return;
    async function fetchWalletBalance() {
      try {
        if (isPlaceholder) {
          const mockLedger = JSON.parse(localStorage.getItem('digimarket_mock_ledger') || '[]');
          const customWithdrawals = mockLedger.filter(l => l.type === 'withdrawal');
          const withdrawnSum = customWithdrawals.reduce((acc, curr) => acc + curr.amount, 0);

          const mockPurchases = JSON.parse(localStorage.getItem('digimarket_mock_purchases') || '[]');
          const buyerPurchases = mockPurchases.filter(p => p.buyer_id === user.id);
          const refunds = buyerPurchases.filter(p => p.status === 'Refunded');
          const totalRefunds = refunds.reduce((acc, curr) => acc + curr.price, 0);
          
          const walletSpends = buyerPurchases.filter(p => p.payment_method === 'wallet');
          const totalSpends = walletSpends.reduce((acc, curr) => acc + curr.price, 0);

          setWalletBalance(Math.max(0, totalRefunds - totalSpends - withdrawnSum));
        } else {
          const { data: dbTx } = await supabase
            .from('transactions')
            .select('*')
            .eq('buyer_id', user.id);

          const refunds = (dbTx || []).filter(tx => tx.status === 'Refunded');
          const totalRefunds = refunds.reduce((acc, curr) => acc + Number(curr.amount), 0);

          const walletSpends = (dbTx || []).filter(tx => tx.type === 'wallet_spend');
          const totalSpends = walletSpends.reduce((acc, curr) => acc + Number(curr.amount), 0);

          const withdrawals = (dbTx || []).filter(tx => tx.type === 'withdrawal');
          const totalWithdrawals = withdrawals.reduce((acc, curr) => acc + Number(curr.amount), 0);

          setWalletBalance(Math.max(0, totalRefunds - totalSpends - totalWithdrawals));
        }
      } catch (err) {
        console.error('Error fetching wallet balance:', err.message);
      }
    }
    fetchWalletBalance();
  }, [user]);

  // Promo code states
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [promoError, setPromoError] = useState('');
  const [promoSuccess, setPromoSuccess] = useState('');
  const [showPromoInput, setShowPromoInput] = useState(false);

  const handleApplyPromo = (e) => {
    e.preventDefault();
    setPromoError('');
    setPromoSuccess('');
    const code = promoCodeInput.trim().toUpperCase();
    if (!code) return;

    if (code === 'WELCOME10') {
      setDiscountPercent(10);
      setAppliedPromo(code);
      setPromoSuccess('Promo WELCOME10 applied! 10% Discount added.');
    } else if (code === 'SAVE20') {
      setDiscountPercent(20);
      setAppliedPromo(code);
      setPromoSuccess('Promo SAVE20 applied! 20% Discount added.');
    } else if (code === 'FESTIVE30') {
      setDiscountPercent(30);
      setAppliedPromo(code);
      setPromoSuccess('Promo FESTIVE30 applied! 30% Discount added.');
    } else {
      setPromoError('Invalid promo code');
    }
  };

  const handleRemovePromo = () => {
    setPromoCodeInput('');
    setAppliedPromo('');
    setDiscountPercent(0);
    setPromoError('');
    setPromoSuccess('');
  };

  const discountAmount = cartTotal * (discountPercent / 100);
  const discountedSubtotal = Math.max(0, cartTotal - discountAmount);
  const platformFee = discountedSubtotal * 0.005;
  const cgst = discountedSubtotal * 0.09;
  const sgst = discountedSubtotal * 0.09;
  const finalTotal = discountedSubtotal + platformFee + cgst + sgst;

  const sendTransactionNotification = async (userId, title, message) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .insert([
          {
            user_id: userId,
            title: title,
            message: message,
            is_read: false
          }
        ]);
      if (error) throw error;
    } catch (e) {
      console.error('Failed to send database notification:', e.message);
    }
  };

  const executeOrder = async () => {
    setSubmitting(true);
    setErrorMsg('');

    try {
      if (isPlaceholder) {
        // Save to mock purchases
        const mockPurchases = JSON.parse(localStorage.getItem('digimarket_mock_purchases') || '[]');
        const mockEscrow = JSON.parse(localStorage.getItem('digimarket_mock_escrow') || '[]');
        
        cartItems.forEach(item => {
          const purchaseId = 'purchase-' + Math.random().toString(36).substr(2, 9);
          const itemBasePrice = item.price * item.quantity;
          const itemDiscountedPrice = itemBasePrice * (1 - discountPercent / 100);
          mockPurchases.push({
            id: purchaseId,
            title: item.title,
            price: itemDiscountedPrice,
            quantity: item.quantity,
            date: new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }),
            seller: item.seller || 'Seller',
            seller_id: item.seller_id || 'mock-seller-id',
            buyer_id: user.id,
            status: 'In Escrow',
            image: item.image,
            file_name: item.file_name || null,
            file_size: item.file_size || null,
            payment_method: paymentMethod
          });

          mockEscrow.push({
            id: 'escrow-' + Math.random().toString(36).substr(2, 9),
            transaction_id: purchaseId,
            buyer_id: user.id,
            seller_id: item.seller_id || 'mock-seller-id',
            seller_name: item.seller || 'Seller',
            amount: itemDiscountedPrice,
            status: 'In Escrow',
            buyer_ip: '127.0.0.1',
            buyer_browser: window.navigator.userAgent,
            activity_logs: [{ action: 'Purchase Initiated', timestamp: new Date().toISOString(), user: 'Buyer' }]
          });

          if (paymentMethod === 'wallet') {
            const mockLedger = JSON.parse(localStorage.getItem('digimarket_mock_ledger') || '[]');
            mockLedger.push({
              id: 'tx-mock-wallet-spend-' + Math.random().toString(36).substr(2, 9),
              type: 'wallet_spend',
              amount: itemDiscountedPrice,
              description: `Purchased ${item.title} via Wallet Balance`,
              created_at: new Date().toISOString(),
              status: 'Completed'
            });
            localStorage.setItem('digimarket_mock_ledger', JSON.stringify(mockLedger));
          }

          // Trigger notifications
          sendTransactionNotification(user.id, 'Purchase Successful', `You have successfully bought ${item.title} for ₹${itemDiscountedPrice.toFixed(2)}.`);
          sendTransactionNotification(item.seller_id || 'mock-seller-id', 'Product Sold!', `Your product "${item.title}" has been purchased by a buyer for ₹${itemDiscountedPrice.toFixed(2)}.`);
        });
        localStorage.setItem('digimarket_mock_purchases', JSON.stringify(mockPurchases));
        localStorage.setItem('digimarket_mock_escrow', JSON.stringify(mockEscrow));
      } else {
        // Insert transactions into Supabase table
        for (const item of cartItems) {
          let sellerId = item.seller_id;
          if (!sellerId || sellerId === 'mock-seller-id' || sellerId.toString().length < 15) {
            sellerId = user.id;
          }

          const itemBasePrice = item.price * item.quantity;
          const itemDiscountedPrice = itemBasePrice * (1 - discountPercent / 100);

          const isEscrowSecured = item.is_escrow_secured !== false;

          const { data: txData, error: txError } = await supabase
            .from('transactions')
            .insert([
              {
                seller_id: sellerId,
                buyer_id: user.id,
                product_id: item.id && item.id.toString().length > 15 ? item.id : null,
                amount: itemDiscountedPrice,
                type: 'sale',
                description: `Sold ${item.title} (x${item.quantity})`,
                status: isEscrowSecured ? 'In Escrow' : 'Completed'
              }
            ])
            .select();

          if (txError) throw txError;

          if (paymentMethod === 'wallet') {
            const { error: walletSpendError } = await supabase
              .from('transactions')
              .insert([
                {
                  buyer_id: user.id,
                  amount: itemDiscountedPrice,
                  type: 'wallet_spend',
                  description: `Purchased ${item.title} via Wallet Balance`,
                  status: 'Completed'
                }
              ]);
            if (walletSpendError) throw walletSpendError;
          }

          if (isEscrowSecured && txData && txData[0]) {
            const { error: escrowError } = await supabase
              .from('escrow_orders')
              .insert([
                {
                  transaction_id: txData[0].id,
                  buyer_id: user.id,
                  seller_id: sellerId,
                  amount: itemDiscountedPrice,
                  status: 'In Escrow',
                  buyer_ip: '127.0.0.1',
                  buyer_browser: window.navigator.userAgent,
                  activity_logs: [{ action: 'Purchase Initiated', timestamp: new Date().toISOString(), user: 'Buyer' }]
                }
              ]);
            if (escrowError) throw escrowError;
          }

          // Trigger notifications
          sendTransactionNotification(user.id, 'Purchase Successful', `You have successfully bought ${item.title} for ₹${itemDiscountedPrice.toFixed(2)}.`);
          sendTransactionNotification(sellerId, 'Product Sold!', `Your product "${item.title}" has been purchased by a buyer for ₹${itemDiscountedPrice.toFixed(2)}.`);
        }
      }

      clearCart();
      setTimeout(() => {
        setShowPaymentModal(false);
        navigate('/orders');
      }, 1500);
    } catch (err) {
      setErrorMsg(err.message || 'Checkout failed. Please try again.');
      setPaymentStep('form');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckout = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setPaymentStep('form');
    setShowPaymentModal(true);
  };

  const processPaymentSubmit = (e) => {
    e.preventDefault();
    if (paymentMethod === 'wallet' && walletBalance < finalTotal) {
      setErrorMsg('Insufficient wallet balance to complete this purchase.');
      return;
    }
    setPaymentStep('processing');
    
    setTimeout(() => {
      const randomTx = 'TXN_' + Math.floor(10000000 + Math.random() * 90000000);
      setTxnId(randomTx);
      setPaymentStep('success');
      
      executeOrder();
    }, 2000);
  };

  return (
    <div className="min-h-screen pt-24 pb-12 bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold tracking-tight mb-8">Shopping Cart</h1>

        {cartItems.length === 0 ? (
          <div className="glass-panel p-16 text-center bg-white/70 max-w-lg mx-auto mt-12">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
              <ShoppingBag size={28} className="text-primary" />
            </div>
            <h2 className="text-xl font-bold mb-2">Your cart is empty</h2>
            <p className="text-foreground/60 mb-8">Looks like you haven't added any digital assets to your cart yet.</p>
            <Link to="/products" className="inline-flex items-center justify-center bg-primary hover:bg-primary-hover text-white px-6 py-3 rounded-xl font-semibold transition-colors shadow-lg shadow-primary/20">
              Continue Shopping <ArrowRight size={16} className="ml-2" />
            </Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-8 items-start">
            
            {/* Cart Items List */}
            <div className="lg:col-span-2 space-y-4">
              {cartItems.map((item) => (
                <div key={item.id} className="glass-panel bg-white/80 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-slate-200/80">
                  <div className="flex items-center space-x-4 flex-grow">
                    <div className="w-20 h-20 bg-slate-50 border border-slate-100 rounded-xl overflow-hidden flex items-center justify-center flex-shrink-0">
                      <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-primary uppercase tracking-wider">{item.category}</span>
                      <h3 className="font-bold text-gray-900 line-clamp-1">{item.title}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">by {item.seller}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto">
                    {/* Quantity controls */}
                    <div className="flex items-center border border-slate-200 rounded-lg p-1 bg-slate-50">
                      <button 
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="p-1 hover:bg-white rounded text-slate-500 hover:text-slate-700 transition-colors"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="px-3 text-sm font-semibold w-8 text-center">{item.quantity}</span>
                      <button 
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="p-1 hover:bg-white rounded text-slate-500 hover:text-slate-700 transition-colors"
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <div className="text-right">
                      <p className="font-extrabold text-gray-900">₹{(item.price * item.quantity).toFixed(2)}</p>
                      {item.quantity > 1 && (
                        <p className="text-[10px] text-slate-400 mt-0.5">₹{item.price.toFixed(2)} each</p>
                      )}
                    </div>

                    <button 
                      onClick={() => removeFromCart(item.id)}
                      className="p-2 border border-slate-100 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="glass-panel bg-white/80 p-6 border border-slate-200/80">
                <h3 className="font-bold text-lg text-gray-900 mb-6">Order Summary</h3>
                
                <div className="space-y-4 mb-6">
                  <div className="flex justify-between text-sm text-slate-600">
                    <span>Subtotal</span>
                    <span className="font-semibold text-gray-900">₹{cartTotal.toFixed(2)}</span>
                  </div>
                  {discountPercent > 0 && (
                    <div className="flex justify-between text-sm text-emerald-600 font-semibold">
                      <span>Discount ({discountPercent}%)</span>
                      <span>-₹{discountAmount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm text-slate-600">
                    <span>Platform Fee (0.5%)</span>
                    <span className="font-semibold text-gray-900">₹{platformFee.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm text-slate-600">
                    <span>CGST (9%)</span>
                    <span className="font-semibold text-gray-900">₹{cgst.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm text-slate-600">
                    <span>SGST (9%)</span>
                    <span className="font-semibold text-gray-900">₹{sgst.toFixed(2)}</span>
                  </div>
                  <div className="border-t border-slate-200 pt-4 flex justify-between">
                    <span className="font-bold text-gray-900">Total</span>
                    <span className="font-extrabold text-lg text-gray-900">₹{finalTotal.toFixed(2)}</span>
                  </div>
                </div>

                {/* Promo Code Input Block */}
                <div className="border-t border-slate-100 pt-4 mb-6">
                  <label className="flex items-center gap-2.5 cursor-pointer text-xs font-black text-slate-500 hover:text-slate-700 transition-colors mb-3">
                    <input 
                      type="checkbox"
                      checked={showPromoInput}
                      onChange={(e) => {
                        setShowPromoInput(e.target.checked);
                        if (!e.target.checked) {
                          handleRemovePromo();
                        }
                      }}
                      className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600/10 focus:ring-2 cursor-pointer"
                    />
                    <span>I have a Promo Code / Coupon</span>
                  </label>

                  {showPromoInput && (
                    <div className="space-y-2.5 animate-fadeIn">
                      {!appliedPromo ? (
                        <form onSubmit={handleApplyPromo} className="flex gap-2">
                          <input 
                            type="text"
                            placeholder="e.g. WELCOME10"
                            value={promoCodeInput}
                            onChange={(e) => setPromoCodeInput(e.target.value)}
                            className="flex-grow px-3.5 py-2 border border-slate-200 focus:border-indigo-650 focus:outline-none rounded-xl text-xs uppercase font-bold text-slate-800"
                          />
                          <button 
                            type="submit" 
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-extrabold rounded-xl text-xs transition-all"
                          >
                            Apply
                          </button>
                        </form>
                      ) : (
                        <div className="flex items-center justify-between bg-indigo-50/50 border border-indigo-100 px-3.5 py-2.5 rounded-xl text-xs font-black text-indigo-750">
                          <span>Applied: {appliedPromo} ({discountPercent}% Off)</span>
                          <button 
                            onClick={handleRemovePromo}
                            className="text-rose-500 hover:text-rose-700 font-black uppercase text-[10px] tracking-wide"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                      {promoError && <p className="text-[10px] text-rose-550 font-bold mt-1">{promoError}</p>}
                      {promoSuccess && <p className="text-[10px] text-emerald-600 font-bold mt-1">{promoSuccess}</p>}
                    </div>
                  )}
                </div>

                {errorMsg && (
                  <div className="p-3 bg-rose-50 text-rose-650 border border-rose-100 rounded-xl text-xs font-semibold mb-4 text-center">
                    {errorMsg}
                  </div>
                )}

                <button 
                  onClick={handleCheckout}
                  disabled={submitting}
                  className="w-full bg-indigo-600 hover:bg-indigo-750 hover:shadow-indigo-650/20 text-white font-bold py-3.5 px-4 rounded-xl transition-all active:scale-[0.98] mb-4 flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <>
                      <span>Proceed to Checkout</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>

                <div className="flex items-center justify-center space-x-2 text-xs text-green-600 bg-green-50/50 border border-green-100 rounded-xl py-3 px-2">
                  <ShieldCheck size={16} />
                  <span className="font-medium">100% Secured Escrow Guarantee</span>
                </div>
              </div>
            </div>

          </div>
        )}
      </div>

      {/* Payment Gateway Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-[0_20px_50px_rgba(0,0,0,0.15)] text-left relative overflow-hidden font-sans border border-slate-100">
            
            {/* Modal Header */}
            <div className="bg-slate-50 border-b border-slate-100 p-6 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-black text-slate-850">Secured Payment Gateway</h3>
                <p className="text-[10px] text-slate-450 uppercase tracking-wider font-extrabold mt-0.5">Escrow Transaction Guarantee</p>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-400 block font-semibold">Total Amount</span>
                <span className="text-lg font-black text-indigo-650">₹{finalTotal.toFixed(2)}</span>
              </div>
            </div>

            {paymentStep === 'form' && (
              <div className="p-6">
                {/* Method Selector Tabs */}
                <div className={`grid ${walletBalance > 0 ? 'grid-cols-4' : 'grid-cols-3'} gap-2 mb-6 bg-slate-50 p-1 rounded-2xl border border-slate-100`}>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('upi')}
                    className={`py-2.5 rounded-xl text-xs font-bold transition-all flex flex-col items-center gap-1 ${
                      paymentMethod === 'upi' ? 'bg-white shadow-sm text-indigo-650' : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    <QrCode size={16} />
                    <span>UPI / QR</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`py-2.5 rounded-xl text-xs font-bold transition-all flex flex-col items-center gap-1 ${
                      paymentMethod === 'card' ? 'bg-white shadow-sm text-indigo-650' : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    <CreditCard size={16} />
                    <span>Card</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('netbanking')}
                    className={`py-2.5 rounded-xl text-xs font-bold transition-all flex flex-col items-center gap-1 ${
                      paymentMethod === 'netbanking' ? 'bg-white shadow-sm text-indigo-650' : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    <Landmark size={16} />
                    <span>Banking</span>
                  </button>
                  {walletBalance > 0 && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('wallet')}
                      className={`py-2.5 rounded-xl text-xs font-bold transition-all flex flex-col items-center gap-1 ${
                        paymentMethod === 'wallet' ? 'bg-white shadow-sm text-indigo-650' : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      <Wallet size={16} />
                      <span>Wallet</span>
                    </button>
                  )}
                </div>

                <form onSubmit={processPaymentSubmit} className="space-y-4">
                  {paymentMethod === 'upi' && (
                    <div className="space-y-4">
                      <div className="flex flex-col items-center justify-center p-4 bg-slate-50 rounded-2xl border border-slate-100">
                        {/* Mock QR Code */}
                        <div className="w-32 h-32 bg-white p-2 rounded-xl shadow-sm border border-slate-200 flex flex-col items-center justify-center relative overflow-hidden mb-2">
                          <QrCode size={96} className="text-slate-800" />
                          <div className="absolute inset-0 bg-slate-900/5 hover:bg-transparent transition-colors"></div>
                        </div>
                        <p className="text-[10px] text-slate-400 font-semibold text-center leading-relaxed">
                          Scan the QR Code using any UPI App (BHIM, PhonePe, GPay, Paytm)
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-450 uppercase tracking-wider mb-2">Or enter your UPI ID</label>
                        <input
                          type="text"
                          required
                          placeholder="username@okaxis"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-xs focus:outline-none transition-all placeholder-slate-400 text-slate-800 font-semibold"
                        />
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'card' && (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-455 uppercase tracking-wider mb-2">Card Holder Name</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Rahul Sharma"
                          value={cardName}
                          onChange={(e) => setCardName(e.target.value)}
                          className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-xs focus:outline-none transition-all placeholder-slate-400 text-slate-800 font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-455 uppercase tracking-wider mb-2">Card Number</label>
                        <input
                          type="text"
                          required
                          maxLength="19"
                          placeholder="xxxx xxxx xxxx xxxx"
                          value={cardNo}
                          onChange={(e) => setCardNo(e.target.value)}
                          className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-xs focus:outline-none transition-all placeholder-slate-400 text-slate-800 font-semibold"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-455 uppercase tracking-wider mb-2">Expiry Date</label>
                          <input
                            type="text"
                            required
                            placeholder="MM/YY"
                            maxLength="5"
                            value={cardExpiry}
                            onChange={(e) => setCardExpiry(e.target.value)}
                            className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-xs focus:outline-none transition-all placeholder-slate-400 text-slate-800 font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-455 uppercase tracking-wider mb-2">CVV</label>
                          <input
                            type="password"
                            required
                            placeholder="***"
                            maxLength="3"
                            value={cardCvv}
                            onChange={(e) => setCardCvv(e.target.value)}
                            className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-xs focus:outline-none transition-all placeholder-slate-400 text-slate-800 font-semibold"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'netbanking' && (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-455 uppercase tracking-wider mb-2">Select Your Bank</label>
                        <select className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-xs focus:outline-none transition-all text-slate-800 font-semibold">
                          <option>State Bank of India</option>
                          <option>HDFC Bank</option>
                          <option>ICICI Bank</option>
                          <option>Axis Bank</option>
                          <option>Punjab National Bank</option>
                        </select>
                      </div>
                      <p className="text-[10px] text-slate-400 font-semibold">You will be redirected to your bank's secure page to complete the verification.</p>
                    </div>
                  )}

                  {paymentMethod === 'wallet' && (
                    <div className="flex flex-col items-center justify-center p-6 bg-slate-50 rounded-2xl border border-slate-150 text-center space-y-2">
                      <Wallet className="text-indigo-600" size={32} />
                      <h4 className="font-extrabold text-slate-800 text-sm">Pay using DigiMarket Wallet</h4>
                      <p className="text-xs text-slate-500 font-semibold">Available Balance: <span className="text-indigo-600 font-bold">₹{walletBalance.toFixed(2)}</span></p>
                      {walletBalance < finalTotal ? (
                        <p className="text-[10px] text-rose-500 font-bold">Insufficient Balance. Please choose another method.</p>
                      ) : (
                        <p className="text-[10px] text-emerald-600 font-bold">Sufficient balance available to process this purchase.</p>
                      )}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-4 pt-4 border-t border-slate-100 mt-6">
                    <button
                      type="button"
                      onClick={() => setShowPaymentModal(false)}
                      className="flex-1 py-3 px-5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-extrabold rounded-2xl transition-colors text-xs text-center"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={paymentMethod === 'wallet' && walletBalance < finalTotal}
                      className="flex-1 py-3 px-6 bg-indigo-650 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-extrabold rounded-2xl transition-all text-xs text-center shadow-lg shadow-indigo-650/20 active:scale-[0.98]"
                    >
                      Pay ₹{finalTotal.toFixed(2)}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {paymentStep === 'processing' && (
              <div className="p-10 flex flex-col items-center justify-center text-center space-y-4">
                <Loader2 className="animate-spin text-indigo-600" size={48} />
                <div>
                  <h4 className="font-extrabold text-slate-800 text-base">Processing Escrow Payment...</h4>
                  <p className="text-xs text-slate-450 mt-1 leading-relaxed">Securing your connection with the payment aggregator. Please do not close or refresh the window.</p>
                </div>
              </div>
            )}

            {paymentStep === 'success' && (
              <div className="p-10 flex flex-col items-center justify-center text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center animate-bounce">
                  <CheckCircle2 size={36} className="fill-emerald-50" />
                </div>
                <div>
                  <h4 className="font-black text-slate-850 text-lg">Payment Successful!</h4>
                  <p className="text-xs text-slate-500 mt-1 font-semibold">Gateway Transaction ID: <span className="font-mono text-indigo-600">{txnId}</span></p>
                  <p className="text-[10px] text-emerald-600 font-extrabold uppercase mt-2">Creating Escrow Secure Order...</p>
                </div>
              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
}
