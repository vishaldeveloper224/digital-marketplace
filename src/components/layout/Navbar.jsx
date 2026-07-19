import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { ShoppingCart, User, LogOut, Bell, ShoppingBag, LayoutDashboard, Settings, Wallet, ShieldAlert } from 'lucide-react';
import { parseFullName, renderBlueTick } from '../../lib/utils';
import { supabase } from '../../lib/supabase';

export default function Navbar() {
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();
  const { cartCount } = useCart();
  const userRole = profile?.role || user?.user_metadata?.role || 'buyer';
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [readNotificationIds, setReadNotificationIds] = useState(() => {
    return JSON.parse(localStorage.getItem('digimarket_read_notifications') || '[]');
  });

  useEffect(() => {
    if (!user) return;

    async function fetchRealNotifications() {
      try {
        setLoadingNotifications(true);

        // 1. Fetch custom notifications
        let customNotifs = [];
        try {
          const { data: dbNotifs, error: notifErr } = await supabase
            .from('notifications')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });
          
          if (!notifErr && dbNotifs) {
            customNotifs = dbNotifs.map(n => ({
              id: n.id,
              title: n.title,
              message: n.message,
              time: new Date(n.created_at).toLocaleString(),
              rawDate: new Date(n.created_at)
            }));
          }
        } catch (e) {}

        // 2. Fetch escrow orders involving this user
        const { data, error } = await supabase
          .from('escrow_orders')
          .select('*, transaction:transaction_id(*, product:product_id(*))')
          .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
          .order('created_at', { ascending: false });

        if (error) throw error;

        // Map activity logs to notifications
        const list = [...customNotifs];
        (data || []).forEach((order) => {
          const productTitle = order.transaction?.product?.title || 'Digital Product';
          const isUserSeller = order.seller_id === user.id;

          (order.activity_logs || []).forEach((log, index) => {
            const showToUser = 
              (log.user === 'Buyer' && isUserSeller) ||
              (log.user === 'Seller' && !isUserSeller) ||
              (log.user === 'System') ||
              (log.action.includes('Placed') && isUserSeller); 

            if (showToUser) {
              list.push({
                id: `${order.id}-${index}`,
                title: log.action.split(':')[0] || 'Order Update',
                message: `${log.action} - Product: "${productTitle}"`,
                time: new Date(log.timestamp).toLocaleString(),
                rawDate: new Date(log.timestamp)
              });
            }
          });
        });

        // Sort notifications by timestamp desc using rawDate
        list.sort((a, b) => (b.rawDate || 0) - (a.rawDate || 0));
        setNotifications(list.slice(0, 10)); // keep last 10 notifications
      } catch (err) {
        console.error('Error fetching notifications:', err.message);
      } finally {
        setLoadingNotifications(false);
      }
    }

    fetchRealNotifications();
    
    // Refresh notifications every 15 seconds
    const interval = setInterval(fetchRealNotifications, 15000);
    return () => clearInterval(interval);
  }, [user]);

  const unreadNotifications = notifications.filter(n => !readNotificationIds.includes(n.id));
  const unreadCount = unreadNotifications.length;

  const handleMarkAllRead = () => {
    const ids = notifications.map(n => n.id);
    localStorage.setItem('digimarket_read_notifications', JSON.stringify(ids));
    setReadNotificationIds(ids);
  };

  const handleLogout = async () => {
    setShowLogoutModal(false);
    await signOut();
    navigate('/login');
  };

  return (
    <>
    <nav className="fixed w-full z-50 glass-panel border-b-0 rounded-none bg-background/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex-shrink-0 flex items-center">
            <Link to="/" className="flex items-center space-x-2.5 group">
              <div className="relative w-9 h-9 flex items-center justify-center bg-gradient-to-tr from-primary to-purple-600 rounded-xl shadow-md shadow-primary/20 group-hover:scale-105 transition-transform duration-200">
                <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="currentColor" fillOpacity="0.8"/>
                  <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.5"/>
                </svg>
              </div>
              <span className="text-xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-primary to-purple-600 group-hover:opacity-90 transition-opacity">
                DigiMarket
              </span>
            </Link>
          </div>
          
          <div className="hidden md:flex space-x-1 items-center">
            <Link to="/" className="text-sm font-semibold text-slate-600 hover:text-primary hover:bg-slate-50 px-3.5 py-2 rounded-xl transition-all duration-200">Home</Link>
            <Link to="/products" className="text-sm font-semibold text-slate-600 hover:text-primary hover:bg-slate-50 px-3.5 py-2 rounded-xl transition-all duration-200">Products</Link>
            <Link to="/categories" className="text-sm font-semibold text-slate-600 hover:text-primary hover:bg-slate-50 px-3.5 py-2 rounded-xl transition-all duration-200">Categories</Link>
            <Link to="/sellers" className="text-sm font-semibold text-slate-600 hover:text-primary hover:bg-slate-50 px-3.5 py-2 rounded-xl transition-all duration-200">Top Sellers</Link>
            <Link to="/support" className="text-sm font-semibold text-slate-600 hover:text-primary hover:bg-slate-50 px-3.5 py-2 rounded-xl transition-all duration-200">Support</Link>
          </div>

          <div className="flex items-center space-x-3">
            <Link to="/cart" className="p-2.5 text-slate-500 hover:text-primary hover:bg-slate-50 rounded-xl transition-all relative">
              <ShoppingCart size={19} />
              {cartCount > 0 && (
                <span className="absolute top-1 right-1 bg-primary text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-pulse">
                  {cartCount}
                </span>
              )}
            </Link>

            <div 
              className="relative"
              onMouseLeave={() => setShowNotifications(false)}
            >
              <button 
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setShowProfileMenu(false); // Close profile menu if open
                }}
                className="p-2.5 text-slate-500 hover:text-primary hover:bg-slate-50 rounded-xl transition-all relative"
              >
                <Bell size={19} />
                {unreadCount > 0 && (
                  <span className="absolute top-2 right-2.5 w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden z-50">
                  <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                    <h3 className="font-bold text-slate-800">Notifications</h3>
                    <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-1 rounded-md">
                      {unreadCount} New
                    </span>
                  </div>
                  
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length > 0 ? (
                      notifications.map(notification => {
                        const isUnread = !readNotificationIds.includes(notification.id);
                        return (
                          <div 
                            key={notification.id} 
                            className={`p-4 border-b border-slate-50 hover:bg-slate-50 transition-colors cursor-pointer ${isUnread ? 'bg-primary/5' : ''}`}
                          >
                            <div className="flex justify-between items-start mb-1">
                              <h4 className={`text-sm font-semibold ${isUnread ? 'text-slate-800' : 'text-slate-600'}`}>
                                {notification.title}
                              </h4>
                              <span className="text-xs text-slate-400">{notification.time}</span>
                            </div>
                            <p className="text-xs text-slate-500 leading-relaxed">
                              {notification.message}
                            </p>
                          </div>
                        );
                      })
                    ) : (
                      <div className="p-8 text-center text-slate-500 text-sm">
                        No notifications yet
                      </div>
                    )}
                  </div>
                  
                  <div className="p-3 border-t border-slate-100 text-center bg-slate-50/50">
                    <button 
                      onClick={() => {
                        handleMarkAllRead();
                        setShowNotifications(false);
                      }}
                      className="text-sm font-semibold text-primary hover:text-primary-hover transition-colors"
                    >
                      Mark all as read
                    </button>
                  </div>
                </div>
              )}
            </div>

            {user ? (
              <div className="flex items-center space-x-3">
                 {userRole === 'seller' && (
                   <Link 
                     to="/seller/dashboard" 
                     className="hidden md:flex items-center gap-1.5 text-xs font-black text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3.5 py-2 rounded-xl transition-all shadow-sm shadow-emerald-500/5 hover:scale-[1.02]"
                   >
                     <LayoutDashboard size={14} className="text-emerald-600" />
                     <span>Seller Dashboard</span>
                   </Link>
                 )}
                 {userRole === 'admin' && (
                   <Link 
                     to="/admin/dashboard" 
                     className="hidden md:flex items-center gap-1.5 text-xs font-black text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 px-3.5 py-2 rounded-xl transition-all shadow-sm shadow-red-500/5 hover:scale-[1.02]"
                   >
                     <LayoutDashboard size={14} className="text-red-600" />
                     <span>Admin Dashboard</span>
                   </Link>
                 )}
                <div 
                  className="relative"
                  onMouseLeave={() => setShowProfileMenu(false)}
                >
                  <button 
                    onClick={() => {
                      setShowProfileMenu(!showProfileMenu);
                      setShowNotifications(false); // Close notifications if open
                    }}
                    className="flex items-center space-x-2 p-1 hover:bg-slate-50 rounded-xl transition-all focus:outline-none"
                  >
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-primary to-purple-600 flex items-center justify-center text-white shadow-md shadow-primary/10 transform active:scale-95 transition-transform">
                      <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="currentColor" fillOpacity="0.8"/>
                        <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M2 12L17L22 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.5"/>
                      </svg>
                    </div>
                  </button>

                  {showProfileMenu && (
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                      {/* User Header Info */}
                      <div className="p-4 border-b border-slate-100 bg-slate-50/50">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Signed in as</p>
                        {(() => {
                          const { name: cleanNavbarName, visibleBadges } = parseFullName(profile?.full_name);
                          return (
                            <p className="font-extrabold text-slate-800 truncate flex items-center">
                              {cleanNavbarName || 'User'}
                              {renderBlueTick(visibleBadges)}
                            </p>
                          );
                        })()}
                        <p className="text-xs text-slate-500 truncate">{user.email}</p>
                         <span className="inline-block mt-2 px-2 py-0.5 bg-primary/10 text-primary text-[10px] font-bold rounded-md uppercase">
                           {userRole}
                         </span>
                      </div>

                      {/* Dropdown Options */}
                      <div className="p-2 space-y-1">
                        <Link 
                          to="/profile" 
                          onClick={() => setShowProfileMenu(false)}
                          className="flex items-center space-x-3 px-3 py-2 text-sm text-slate-600 hover:text-primary hover:bg-slate-50 rounded-xl transition-colors"
                        >
                          <User size={16} />
                          <span className="font-semibold">My Profile</span>
                        </Link>
                        
                        <Link 
                          to="/orders" 
                          onClick={() => setShowProfileMenu(false)}
                          className="flex items-center space-x-3 px-3 py-2 text-sm text-slate-600 hover:text-primary hover:bg-slate-50 rounded-xl transition-colors"
                        >
                          <ShoppingBag size={16} />
                          <span className="font-semibold">My Orders</span>
                        </Link>

                        <Link 
                          to="/wallet" 
                          onClick={() => setShowProfileMenu(false)}
                          className="flex items-center space-x-3 px-3 py-2 text-sm text-slate-600 hover:text-primary hover:bg-slate-50 rounded-xl transition-colors"
                        >
                          <Wallet size={16} />
                          <span className="font-semibold">My Wallet</span>
                        </Link>

                        {userRole === 'admin' && (
                           <>
                             <Link 
                               to="/admin/dashboard" 
                               onClick={() => setShowProfileMenu(false)}
                               className="flex items-center space-x-3 px-3 py-2 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-xl transition-colors"
                             >
                               <LayoutDashboard size={16} className="text-red-500" />
                               <span className="font-extrabold">Admin Dashboard</span>
                             </Link>
                             <Link 
                               to="/admin/disputes" 
                               onClick={() => setShowProfileMenu(false)}
                               className="flex items-center space-x-3 px-3 py-2 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-xl transition-colors"
                             >
                               <ShieldAlert size={16} className="text-red-500" />
                               <span className="font-extrabold">Admin Disputes</span>
                             </Link>
                           </>
                          )}

                         {userRole === 'seller' && (
                           <>
                             <Link 
                               to="/seller/dashboard" 
                               onClick={() => setShowProfileMenu(false)}
                               className="flex items-center space-x-3 px-3 py-2 text-sm text-slate-600 hover:text-primary hover:bg-slate-50 rounded-xl transition-colors"
                             >
                               <LayoutDashboard size={16} />
                               <span className="font-semibold">Dashboard</span>
                             </Link>
                           </>
                         )}
                        
                        <div className="border-t border-slate-50 my-1"></div>

                        <button 
                          onClick={() => {
                            setShowProfileMenu(false);
                            setShowLogoutModal(true);
                          }}
                          className="w-full flex items-center space-x-3 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-xl transition-colors text-left"
                        >
                          <LogOut size={16} />
                          <span className="font-semibold">Logout</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link to="/login" className="text-sm font-semibold text-slate-600 hover:text-primary hover:bg-slate-50 px-3.5 py-2 rounded-xl transition-all duration-200">Login</Link>
                <Link to="/register" className="bg-primary hover:bg-primary-hover text-white text-sm font-semibold px-6 py-2 rounded-xl transition-all shadow-[0_4px_15px_rgba(99,102,241,0.2)] hover:shadow-[0_4px_25px_rgba(99,102,241,0.35)] active:scale-[0.97]">
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
    
    {/* Logout Confirmation Modal - Moved outside nav to prevent flex/backdrop-filter containing block issues */}
    {showLogoutModal && (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
        <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-[0_20px_50px_rgba(0,0,0,0.1)] transform scale-100 animate-in zoom-in-95 duration-200 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-red-400 to-rose-500"></div>
          
          <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-5 shadow-inner">
            <LogOut size={28} className="ml-1" />
          </div>
          
          <h3 className="text-xl font-extrabold text-gray-900 mb-2">Ready to leave?</h3>
          <p className="text-sm text-slate-500 mb-8 px-2">You will be logged out of your account. You'll need to log back in to manage your cart and purchases.</p>
          
          <div className="flex gap-3">
            <button 
              onClick={() => setShowLogoutModal(false)}
              className="flex-1 py-3 px-4 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold rounded-xl transition-colors border border-slate-200"
            >
              Stay Logged In
            </button>
            <button 
              onClick={handleLogout}
              className="flex-1 py-3 px-4 bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white font-bold rounded-xl transition-colors shadow-md shadow-red-500/20"
            >
              Yes, Logout
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
}
