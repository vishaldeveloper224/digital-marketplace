import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { 
  ShieldCheck, AlertTriangle, Users, Package, Landmark, 
  Search, Check, X, RefreshCw, Loader2, ArrowUpRight, 
  UserMinus, UserCheck, ShieldAlert, MessageSquare, Clock, CheckCircle2, Award, Send
} from 'lucide-react';
import { parseFullName, renderBlueTick } from '../lib/utils';

export default function AdminDashboard() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const userRole = profile?.role || user?.user_metadata?.role || 'buyer';

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  // Stats State
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
    totalProfit: 0,
    escrowVolume: 0,
    activeDisputes: 0,
    openTickets: 0
  });

  // Data lists
  const [usersList, setUsersList] = useState([]);
  const [productsList, setProductsList] = useState([]);
  const [transactionsList, setTransactionsList] = useState([]);
  const [supportTicketsList, setSupportTicketsList] = useState([]);
  
  // Search & Filter
  const [searchUser, setSearchUser] = useState('');
  const [searchProduct, setSearchProduct] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [productStatusFilter, setProductStatusFilter] = useState('all');

  // Message Modal States
  const [showMsgModal, setShowMsgModal] = useState(false);
  const [selectedUserForMsg, setSelectedUserForMsg] = useState(null);
  const [msgTitle, setMsgTitle] = useState('System Announcement');
  const [msgBody, setMsgBody] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  const fetchAdminStats = async () => {
    try {
      setRefreshing(true);

      // Fetch profiles
      const { data: dbProfiles, error: profErr } = await supabase
        .from('profiles')
        .select('*');
      if (profErr) throw profErr;

      // Fetch products
      const { data: dbProducts, error: prodErr } = await supabase
        .from('products')
        .select('*, seller:seller_id(full_name, email)');
      if (prodErr) throw prodErr;

      // Fetch escrow orders
      const { data: dbEscrow, error: escrowErr } = await supabase
        .from('escrow_orders')
        .select('*');
      if (escrowErr) throw escrowErr;

      // Fetch transactions
      const { data: dbTransactions, error: txErr } = await supabase
        .from('transactions')
        .select('*')
        .order('created_at', { ascending: false });
      if (txErr) throw txErr;

      // Fetch support tickets
      let tickets = [];
      try {
        const { data, error } = await supabase
          .from('support_tickets')
          .select('*, user:user_id(full_name, email)')
          .order('created_at', { ascending: false });
        
        if (!error && data) {
          tickets = data;
        } else if (error) {
          console.error('Support tickets query error:', error.message);
        }
      } catch (e) {
        console.error('Exception during support tickets query:', e);
      }

      // Process Stats
      const totalUsers = dbProfiles.length;
      const totalProducts = dbProducts.length;
      const totalOrders = dbEscrow.length;
      
      const completedSales = dbTransactions.filter(tx => tx.status === 'Completed' || tx.type === 'sale');
      const totalRevenue = completedSales.reduce((acc, curr) => acc + Number(curr.amount), 0);
      const totalProfit = totalRevenue * 0.185;

      const activeEscrows = dbEscrow.filter(e => ['In Escrow', 'Proof Submitted', 'Disputed'].includes(e.status));
      const escrowVolume = activeEscrows.reduce((acc, curr) => acc + Number(curr.amount), 0);
      
      const activeDisputes = dbEscrow.filter(e => e.status === 'Disputed').length;
      const openTickets = tickets.filter(t => t.status === 'open').length;

      setStats({
        totalUsers,
        totalProducts,
        totalOrders,
        totalRevenue,
        totalProfit,
        escrowVolume,
        activeDisputes,
        openTickets
      });

      setUsersList(dbProfiles);
      setProductsList(dbProducts);
      setTransactionsList(dbTransactions);
      setSupportTicketsList(tickets);

    } catch (err) {
      console.error('Error fetching admin dashboard statistics:', err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!user || userRole !== 'admin') {
      navigate('/products');
      return;
    }
    fetchAdminStats();
  }, [user, userRole, navigate]);

  // Actions
  const toggleUserVerification = async (userId, currentStatus) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ is_verified: !currentStatus })
        .eq('id', userId);
      
      if (error) throw error;
      
      setUsersList(prev => prev.map(u => u.id === userId ? { ...u, is_verified: !currentStatus } : u));
    } catch (err) {
      alert(err.message || 'Failed to update user verification');
    }
  };

  const updateUserRole = async (userId, newRole) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', userId);
      
      if (error) throw error;
      
      setUsersList(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
    } catch (err) {
      alert(err.message || 'Failed to update user role');
    }
  };

  const toggleProductApproval = async (productId, currentActive) => {
    let makeEscrowSecured = true;
    
    if (!currentActive) {
      // If we are approving the product, ask if they want escrow protection
      const confirmEscrow = window.confirm(
        "Do you want this product to be Escrow Secured?\n\n" +
        "Click OK for YES (Escrow Protection enabled - recommended for sensitive transfers)\n" +
        "Click Cancel for NO (Direct delivery - recommended for scripts/templates)"
      );
      makeEscrowSecured = confirmEscrow;
    }

    try {
      const { error } = await supabase
        .from('products')
        .update({ 
          is_active: !currentActive,
          is_escrow_secured: !currentActive ? makeEscrowSecured : undefined
        })
        .eq('id', productId);
      
      if (error) throw error;
      
      setProductsList(prev => prev.map(p => p.id === productId ? { 
        ...p, 
        is_active: !currentActive,
        is_escrow_secured: !currentActive ? makeEscrowSecured : p.is_escrow_secured
      } : p));
    } catch (err) {
      alert(err.message || 'Failed to update product status');
    }
  };

  const toggleTicketStatus = async (ticketId, currentStatus) => {
    const newStatus = currentStatus === 'open' ? 'resolved' : 'open';
    try {
      const { error } = await supabase
        .from('support_tickets')
        .update({ status: newStatus })
        .eq('id', ticketId);
      
      if (error) throw error;
      
      setSupportTicketsList(prev => prev.map(t => t.id === ticketId ? { ...t, status: newStatus } : t));
      setStats(prev => ({
        ...prev,
        openTickets: prev.openTickets + (newStatus === 'open' ? 1 : -1)
      }));
    } catch (err) {
      alert(err.message || 'Failed to update support ticket status');
    }
  };

  const completeWithdrawal = async (txId) => {
    try {
      const { error } = await supabase
        .from('transactions')
        .update({ status: 'Completed' })
        .eq('id', txId);
      
      if (error) throw error;
      
      setTransactionsList(prev => prev.map(tx => tx.id === txId ? { ...tx, status: 'Completed' } : tx));
      alert('Withdrawal request successfully approved and processed!');
    } catch (err) {
      alert(err.message || 'Failed to update withdrawal status');
    }
  };

  const openMessageModal = (userProfile) => {
    setSelectedUserForMsg(userProfile);
    setMsgTitle('Account Update');
    setMsgBody('');
    setShowMsgModal(true);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!selectedUserForMsg || !msgTitle.trim() || !msgBody.trim()) return;

    setSendingMsg(true);
    try {
      const { error } = await supabase
        .from('notifications')
        .insert([
          {
            user_id: selectedUserForMsg.id,
            title: msgTitle,
            message: msgBody,
            is_read: false
          }
        ]);

      if (error) throw error;
      
      alert('Message sent successfully!');
      setShowMsgModal(false);
    } catch (err) {
      alert('Error sending message: ' + err.message);
    } finally {
      setSendingMsg(false);
    }
  };

  // Filtered lists
  const filteredUsers = usersList.filter(u => {
    const matchesSearch = (u.full_name || '').toLowerCase().includes(searchUser.toLowerCase()) || 
                          u.email.toLowerCase().includes(searchUser.toLowerCase());
    const matchesRole = userRoleFilter === 'all' || u.role === userRoleFilter;
    return matchesSearch && matchesRole;
  });

  const filteredProducts = productsList.filter(p => {
    const matchesSearch = p.title.toLowerCase().includes(searchProduct.toLowerCase()) ||
                          (p.seller?.full_name || '').toLowerCase().includes(searchProduct.toLowerCase());
    const matchesStatus = productStatusFilter === 'all' || 
                          (productStatusFilter === 'pending' && !p.is_active) ||
                          (productStatusFilter === 'active' && p.is_active);
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="pt-32 flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
        <p className="text-slate-500 font-medium">Loading live Admin Dashboard...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 bg-red-100 text-red-700 text-xs font-black rounded-md uppercase tracking-wider">
              Control Panel
            </span>
            <span className="text-slate-400">|</span>
            <span className="text-sm font-semibold text-slate-500">Live Platform Monitor</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight mt-1 bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
            Admin Management
          </h1>
        </div>
        <button
          onClick={fetchAdminStats}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 text-sm font-bold rounded-xl transition-all"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh Stats
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        <div className="glass-panel p-5 bg-white border border-slate-100 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start mb-3">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
              <Users size={20} />
            </div>
          </div>
          <p className="text-sm font-semibold text-slate-400">Total Users</p>
          <p className="text-2xl font-black text-slate-800 mt-1">{stats.totalUsers}</p>
        </div>

        <div className="glass-panel p-5 bg-white border border-slate-100 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start mb-3">
            <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
              <Package size={20} />
            </div>
          </div>
          <p className="text-sm font-semibold text-slate-400">Total Products</p>
          <p className="text-2xl font-black text-slate-800 mt-1">{stats.totalProducts}</p>
        </div>

        <div className="glass-panel p-5 bg-white border border-slate-100 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start mb-3">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <Landmark size={20} />
            </div>
          </div>
          <p className="text-sm font-semibold text-slate-400">Total Volume</p>
          <p className="text-2xl font-black text-slate-800 mt-1">₹{stats.totalRevenue.toLocaleString()}</p>
        </div>

        <div className="glass-panel p-5 bg-white border border-slate-100 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start mb-3">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <Award size={20} />
            </div>
            <span className="text-[10px] font-bold text-slate-400">18.5% Cut</span>
          </div>
          <p className="text-sm font-semibold text-slate-400">Platform Profit</p>
          <p className="text-2xl font-black text-indigo-600 mt-1">₹{stats.totalProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          <p className="text-[9px] text-slate-400 font-semibold mt-1">
            Fee: ₹{(stats.totalRevenue * 0.005).toFixed(1)} + Tax: ₹{(stats.totalRevenue * 0.18).toFixed(1)}
          </p>
        </div>

        <div className="glass-panel p-5 bg-white border border-slate-100 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start mb-3">
            <div className="p-2 bg-red-50 text-red-600 rounded-lg">
              <ShieldAlert size={20} />
            </div>
            <Link 
              to="/admin/disputes" 
              className="text-xs text-red-600 font-extrabold flex items-center hover:underline"
            >
              Resolve <ArrowUpRight size={14} />
            </Link>
          </div>
          <p className="text-sm font-semibold text-slate-400">Active Disputes</p>
          <p className="text-2xl font-black text-slate-800 mt-1">{stats.activeDisputes}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap border-b border-slate-200 mb-6 gap-2">
        <button
          onClick={() => setActiveTab('overview')}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition-all ${
            activeTab === 'overview' 
              ? 'border-primary text-primary' 
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Overview & Live Logs
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition-all ${
            activeTab === 'users' 
              ? 'border-primary text-primary' 
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Users ({filteredUsers.length})
        </button>
        <button
          onClick={() => setActiveTab('products')}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition-all ${
            activeTab === 'products' 
              ? 'border-primary text-primary' 
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Product Approvals ({filteredProducts.filter(p => !p.is_active).length} Pending)
        </button>
        <button
          onClick={() => setActiveTab('support')}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition-all ${
            activeTab === 'support' 
              ? 'border-primary text-primary' 
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Support Tickets ({stats.openTickets} Open)
        </button>
        <button
          onClick={() => setActiveTab('withdrawals')}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition-all ${
            activeTab === 'withdrawals' 
              ? 'border-primary text-primary' 
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Withdrawals ({transactionsList.filter(tx => tx.type === 'withdrawal').length})
        </button>
      </div>

      {/* Tab Contents */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Live Logs Card */}
            <div className="glass-panel p-6 bg-white border border-slate-100 rounded-2xl shadow-sm">
              <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping"></span>
                Recent Transactions & Events
              </h2>
              
              <div className="space-y-4 max-h-[450px] overflow-y-auto pr-2">
                {transactionsList.length === 0 ? (
                  <p className="text-slate-400 text-sm text-center py-8">No recent transactions recorded.</p>
                ) : (
                  transactionsList.map((tx) => (
                    <div key={tx.id} className="flex justify-between items-center p-3.5 bg-slate-50 rounded-xl hover:bg-slate-100/70 transition-all">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg font-bold text-xs uppercase ${
                          tx.type === 'deposit' ? 'bg-blue-50 text-blue-600' :
                          tx.type === 'withdrawal' ? 'bg-orange-50 text-orange-600' :
                          tx.type === 'sale' ? 'bg-emerald-50 text-emerald-600' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {tx.type}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-700">{tx.description || 'System Transaction'}</p>
                          <p className="text-xs text-slate-400">{new Date(tx.created_at).toLocaleString()}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={`text-sm font-black ${
                          tx.type === 'sale' || tx.type === 'deposit' ? 'text-emerald-600' : 'text-slate-800'
                        }`}>
                          {tx.type === 'sale' || tx.type === 'deposit' ? '+' : '-'}₹{Number(tx.amount).toFixed(2)}
                        </span>
                        <p className={`text-[10px] font-bold uppercase mt-0.5 ${
                          tx.status === 'Completed' ? 'text-emerald-500' :
                          tx.status === 'Refunded' ? 'text-red-500' :
                          'text-amber-500'
                        }`}>{tx.status}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Quick Actions Side Panel */}
          <div className="space-y-6">
            <div className="glass-panel p-6 bg-gradient-to-br from-slate-900 to-slate-800 text-white border-0 rounded-2xl shadow-lg">
              <h3 className="text-base font-extrabold mb-2">Escrow Safety Vault</h3>
              <p className="text-xs text-slate-300 mb-4">Total platform transactions currently protected in escrow secure vaults.</p>
              <div className="bg-white/10 p-4 rounded-xl mb-4">
                <span className="text-xs text-slate-300 font-bold block">Current Escrow Balance</span>
                <span className="text-2xl font-black">₹{stats.escrowVolume.toLocaleString()}</span>
              </div>
              <Link 
                to="/admin/disputes"
                className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 py-3 rounded-xl font-bold text-sm transition-all"
              >
                <ShieldAlert size={16} />
                Manage Active Disputes
              </Link>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="glass-panel bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
          {/* Controls */}
          <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search user by name or email..."
                value={searchUser}
                onChange={(e) => setSearchUser(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-sm font-semibold"
              />
            </div>
            <select
              value={userRoleFilter}
              onChange={(e) => setUserRoleFilter(e.target.value)}
              className="px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-bold focus:outline-none focus:border-primary bg-white text-slate-600"
            >
              <option value="all">All Roles</option>
              <option value="buyer">Buyers Only</option>
              <option value="seller">Sellers Only</option>
              <option value="admin">Admins Only</option>
            </select>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-xs font-bold text-slate-400 uppercase">
                  <th className="py-4 px-6">User Info</th>
                  <th className="py-4 px-6">Current Role</th>
                  <th className="py-4 px-6">Verification</th>
                  <th className="py-4 px-6 text-right">Moderator Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm font-semibold text-slate-600">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="py-8 text-center text-slate-400">No users found matching query.</td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => {
                    const { name: cleanName, visibleBadges } = parseFullName(u.full_name);
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 bg-slate-100 text-slate-700 rounded-xl flex items-center justify-center font-black">
                              {u.full_name?.charAt(0).toUpperCase() || 'U'}
                            </div>
                            <div>
                              <p className="font-extrabold text-slate-800 flex items-center gap-1">
                                {cleanName || 'Unnamed User'}
                                {renderBlueTick(visibleBadges)}
                              </p>
                              <p className="text-xs text-slate-400 font-medium">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <select
                            value={u.role}
                            onChange={(e) => updateUserRole(u.id, e.target.value)}
                            className="bg-white border border-slate-200 px-2.5 py-1 rounded-lg text-xs font-bold focus:outline-none focus:border-primary"
                          >
                            <option value="buyer">buyer</option>
                            <option value="seller">seller</option>
                            <option value="admin">admin</option>
                          </select>
                        </td>
                        <td className="py-4 px-6">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            u.is_verified ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                          }`}>
                            {u.is_verified ? (
                              <>
                                <ShieldCheck size={13} className="text-emerald-600" />
                                Verified
                              </>
                            ) : 'Standard'}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <button
                            onClick={() => openMessageModal(u)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-all mr-2"
                          >
                            <MessageSquare size={13} />
                            Send Message
                          </button>
                          <button
                            onClick={() => toggleUserVerification(u.id, u.is_verified)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                              u.is_verified 
                                ? 'bg-slate-100 text-slate-700 hover:bg-slate-200' 
                                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            }`}
                          >
                            {u.is_verified ? <UserMinus size={13} /> : <UserCheck size={13} />}
                            {u.is_verified ? 'Remove Verification' : 'Verify'}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'products' && (
        <div className="glass-panel bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
          {/* Controls */}
          <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search products by title or seller..."
                value={searchProduct}
                onChange={(e) => setSearchProduct(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-sm font-semibold"
              />
            </div>
            <select
              value={productStatusFilter}
              onChange={(e) => setProductStatusFilter(e.target.value)}
              className="px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-bold focus:outline-none focus:border-primary bg-white text-slate-600"
            >
              <option value="all">All Products</option>
              <option value="pending">Pending Approval</option>
              <option value="active">Active Products</option>
            </select>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-xs font-bold text-slate-400 uppercase">
                  <th className="py-4 px-6">Product Details</th>
                  <th className="py-4 px-6">Seller</th>
                  <th className="py-4 px-6">Price</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Moderator Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm font-semibold text-slate-600">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-8 text-center text-slate-400">No products found matching filters.</td>
                  </tr>
                ) : (
                  filteredProducts.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-4 px-6">
                        <div>
                          <p className="font-extrabold text-slate-800">{p.title}</p>
                          <p className="text-xs text-slate-400 font-medium capitalize">{p.category}</p>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div>
                          <p className="font-bold text-slate-700">{p.seller?.full_name || 'Unknown'}</p>
                          <p className="text-xs text-slate-400 font-medium">{p.seller?.email || 'N/A'}</p>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className="font-black text-slate-800">₹{Number(p.price).toFixed(2)}</span>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold ${
                          p.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                        }`}>
                          {p.is_active ? <Check size={12} /> : <AlertTriangle size={12} />}
                          {p.is_active ? 'Active' : 'Pending Approval'}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button
                          onClick={() => toggleProductApproval(p.id, p.is_active)}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                            p.is_active 
                              ? 'bg-slate-100 text-slate-700 hover:bg-slate-200' 
                              : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm shadow-emerald-500/20'
                          }`}
                        >
                          {p.is_active ? <X size={12} /> : <Check size={12} />}
                          {p.is_active ? 'Deactivate' : 'Approve & List'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'support' && (
        <div className="glass-panel bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50">
            <h3 className="text-sm font-bold text-slate-700">Platform Support Tickets</h3>
            <p className="text-xs text-slate-400">View and resolve questions, complaints, or problems submitted by platform users.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-xs font-bold text-slate-400 uppercase">
                  <th className="py-4 px-6">Submitter</th>
                  <th className="py-4 px-6">Topic / Subject</th>
                  <th className="py-4 px-6">Detailed Message</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm font-semibold text-slate-600">
                {supportTicketsList.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-8 text-center text-slate-400">No support tickets submitted yet.</td>
                  </tr>
                ) : (
                  supportTicketsList.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-4 px-6">
                        <div>
                          <p className="font-extrabold text-slate-850">{t.user?.full_name || 'Anonymous'}</p>
                          <p className="text-xs text-slate-400 font-medium">{t.user?.email || 'N/A'}</p>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className="font-bold text-slate-800 block max-w-xs truncate">{t.subject}</span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          {new Date(t.created_at).toLocaleString()}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <p className="text-xs text-slate-500 font-medium max-w-md whitespace-pre-wrap">
                          {t.message}
                        </p>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          t.status === 'open' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
                        }`}>
                          {t.status === 'open' ? <Clock size={12} /> : <CheckCircle2 size={12} />}
                          <span className="capitalize">{t.status}</span>
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button
                          onClick={() => toggleTicketStatus(t.id, t.status)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                            t.status === 'open' 
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' 
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {t.status === 'open' ? <Check size={12} /> : <Clock size={12} />}
                          {t.status === 'open' ? 'Mark Resolved' : 'Reopen Ticket'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'withdrawals' && (
        <div className="glass-panel bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50">
            <h3 className="text-sm font-bold text-slate-700">Bank Withdrawal Requests</h3>
            <p className="text-xs text-slate-400">View and track payout withdrawals processed or requested by sellers and buyers.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-xs font-bold text-slate-400 uppercase">
                  <th className="py-4 px-6">User Details</th>
                  <th className="py-4 px-6">Amount</th>
                  <th className="py-4 px-6">Payment / Bank Destination</th>
                  <th className="py-4 px-6">Date Requested</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm font-semibold text-slate-600">
                {transactionsList.filter(tx => tx.type === 'withdrawal').length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-8 text-center text-slate-400">No withdrawal requests found.</td>
                  </tr>
                ) : (
                  transactionsList
                    .filter(tx => tx.type === 'withdrawal')
                    .map((tx) => {
                      const userProfile = usersList.find(u => u.id === tx.seller_id || u.id === tx.buyer_id);
                      return (
                        <tr key={tx.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="py-4 px-6">
                            <div>
                              <p className="font-extrabold text-slate-850 flex items-center gap-1.5">
                                {userProfile?.full_name || 'Anonymous User'}
                                {userProfile?.role === 'admin' && renderBlueTick()}
                              </p>
                              <p className="text-xs text-slate-400 font-medium">{userProfile?.email || 'N/A'}</p>
                              <span className="inline-block mt-1 px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded text-[9px] uppercase font-bold">
                                {userProfile?.role || 'User'}
                              </span>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <span className="font-black text-rose-600 text-base">₹{Number(tx.amount).toFixed(2)}</span>
                          </td>
                          <td className="py-4 px-6">
                            <div>
                              <p className="font-bold text-slate-800">{tx.description}</p>
                              <p className="text-[10px] text-slate-400 font-medium">Transaction ID: {tx.id}</p>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <span className="text-xs text-slate-500 font-bold">
                              {new Date(tx.created_at).toLocaleString()}
                            </span>
                          </td>
                          <td className="py-4 px-6">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              tx.status === 'Completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                            }`}>
                              {tx.status === 'Completed' ? <Check size={12} /> : <Clock size={12} />}
                              {tx.status === 'Completed' ? 'Processed' : 'Pending Approval'}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-right">
                            {tx.status === 'Pending' && (
                              <button
                                onClick={() => completeWithdrawal(tx.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black transition-all shadow-sm shadow-emerald-500/10"
                              >
                                <Check size={12} /> Approve & Pay
                              </button>
                            )}
                            {tx.status === 'Completed' && (
                              <span className="text-xs text-slate-400 font-bold">No action needed</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Send Message Modal */}
      {showMsgModal && selectedUserForMsg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl p-6 border border-slate-150 animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center pb-4 border-b border-slate-100 mb-6">
              <div>
                <h3 className="text-lg font-black text-slate-800">Send Notice / Message</h3>
                <p className="text-xs text-slate-400">To: <span className="font-bold text-slate-700">{selectedUserForMsg.full_name}</span> ({selectedUserForMsg.email})</p>
              </div>
              <button 
                onClick={() => setShowMsgModal(false)}
                className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSendMessage} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Message Subject</label>
                <input 
                  type="text"
                  required
                  value={msgTitle}
                  onChange={(e) => setMsgTitle(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/10 rounded-xl text-sm focus:outline-none transition-all font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Detailed Message Body</label>
                <textarea 
                  rows={4}
                  required
                  placeholder="Type your announcement, alert, or notice here..."
                  value={msgBody}
                  onChange={(e) => setMsgBody(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/10 rounded-xl text-sm focus:outline-none transition-all font-semibold resize-none"
                />
              </div>

              <div className="flex gap-4 pt-4 border-t border-slate-100 mt-6">
                <button
                  type="button"
                  onClick={() => setShowMsgModal(false)}
                  className="flex-1 py-3 px-5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold rounded-2xl transition-colors text-xs text-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingMsg}
                  className="flex-1 py-3 px-6 bg-primary hover:bg-primary-dark text-white font-extrabold rounded-2xl transition-all text-xs text-center shadow-lg shadow-primary/20 flex items-center justify-center gap-2"
                >
                  {sendingMsg ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <>
                      <Send size={14} />
                      <span>Send Notice</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
