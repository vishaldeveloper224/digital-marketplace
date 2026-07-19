import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { parseFullName, renderBlueTick } from '../lib/utils';
import { 
  User, Mail, Shield, Award, Edit2, Check, ArrowLeft, Loader2,
  Smartphone, Key, Laptop, Globe, Trash2, LogOut, QrCode, Lock, X 
} from 'lucide-react';

const isPlaceholder = false;

export default function Profile() {
  const { user, profile, fetchProfile } = useAuth();
  const navigate = useNavigate();
  
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('buyer');
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [sellerStats, setSellerStats] = useState({ products: 0, sales: 0, earnings: 0 });
  const [visibleBadges, setVisibleBadges] = useState([]);

  useEffect(() => {
    if (!user || profile?.role !== 'seller') return;

    const fetchSellerStats = async () => {
      try {
        const { count: prodCount, error: prodErr } = await supabase
          .from('products')
          .select('*', { count: 'exact', head: true })
          .eq('seller_id', user.id);
        
        const { data: salesData, error: salesErr } = await supabase
          .from('escrow_orders')
          .select('price, status')
          .eq('seller_id', user.id);

        if (prodErr || salesErr) throw prodErr || salesErr;

        const completedSales = (salesData || []).filter(s => s.status === 'released');
        const earningsSum = completedSales.reduce((acc, curr) => acc + Number(curr.price), 0);

        setSellerStats({
          products: prodCount || 0,
          sales: completedSales.length,
          earnings: earningsSum
        });
      } catch (err) {
        console.error('Error fetching seller milestones:', err.message);
      }
    };

    fetchSellerStats();
  }, [user, profile]);

  const getSellerBadge = () => {
    const { products, sales, earnings } = sellerStats;
    if (products >= 10 && sales >= 10 && earnings >= 25000) {
      return { name: 'Platinum Grandmaster', color: 'text-sky-700 bg-sky-50 border-sky-200 shadow-sky-500/10', icon: '💎', description: 'Platinum Badge Unlocked: Listed 10+ items, completed 10+ sales and earned ₹25k+.' };
    }
    if (products >= 5 && sales >= 3 && earnings >= 5000) {
      return { name: 'Gold Elite Creator', color: 'text-amber-700 bg-amber-50 border-amber-200 shadow-amber-500/10', icon: '🥇', description: 'Gold Badge Unlocked: Listed 5+ items, completed 3+ sales and earned ₹5k+.' };
    }
    if (products >= 3 && sales >= 1) {
      return { name: 'Silver Rising Star', color: 'text-slate-700 bg-slate-100 border-slate-300 shadow-slate-500/5', icon: '🥈', description: 'Silver Badge Unlocked: Listed 3+ items and completed 1+ sale.' };
    }
    if (products >= 1) {
      return { name: 'Bronze Seller', color: 'text-orange-700 bg-orange-50 border-orange-200 shadow-orange-500/5', icon: '🌱', description: 'Bronze Badge Unlocked: Listed 1+ product.' };
    }
    return { name: 'Novice Creator', color: 'text-slate-500 bg-slate-50 border-slate-200', icon: '🥚', description: 'List your first product to unlock the Bronze badge!' };
  };

  const getNextMilestoneTargets = () => {
    const { products, sales, earnings } = sellerStats;
    if (products >= 10 && sales >= 10 && earnings >= 25000) {
      return null; // Max rank reached!
    }
    if (products >= 5 && sales >= 3 && earnings >= 5000) {
      return { level: 'Platinum', products: 10, sales: 10, earnings: 25000 };
    }
    if (products >= 3 && sales >= 1) {
      return { level: 'Gold', products: 5, sales: 3, earnings: 5000 };
    }
    if (products >= 1) {
      return { level: 'Silver', products: 3, sales: 1, earnings: 0 };
    }
    return { level: 'Bronze', products: 1, sales: 0, earnings: 0 };
  };

  const getUnlockedBadges = () => {
    const list = [];
    if (profile?.role === 'admin') {
      list.push({ id: 'role_admin', name: '👑 Platform Admin' });
    }
    if (profile?.role === 'seller') {
      list.push({ id: 'role_seller', name: '⚡ Verified Seller' });
    }
    if (profile?.role === 'seller' && sellerStats.products >= 1) {
      list.push({ id: 'rank_seller', name: `${getSellerBadge().icon} ${getSellerBadge().name}` });
    }
    if (user?.user_metadata?.blue_tick) {
      list.push({ id: 'blue_tick', name: '🔵 Verified Creator (Blue Tick)' });
    }
    if (twoFactorEnabled) {
      list.push({ id: 'security_2fa', name: '🛡️ 2FA Protected' });
    }
    return list;
  };

  // 2FA & Active Sessions State (Simplified to Change Password)
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [showBlueTickModal, setShowBlueTickModal] = useState(false);
  const [blueTickStep, setBlueTickStep] = useState('pay');
  const [buyingBlueTick, setBuyingBlueTick] = useState(false);
  const [blueTickUpi, setBlueTickUpi] = useState('');

  const handleBuyBlueTick = async () => {
    setBuyingBlueTick(true);
    try {
      const currentVisible = user.user_metadata?.visible_badges || [];
      const newBadgesList = [...currentVisible];
      if (!newBadgesList.includes('blue_tick')) {
        newBadgesList.push('blue_tick');
      }

      const newMetadata = { 
        ...user.user_metadata, 
        blue_tick: true,
        visible_badges: newBadgesList
      };
      
      const { error: authErr } = await supabase.auth.updateUser({
        data: newMetadata
      });
      if (authErr) throw authErr;

      const { name } = parseFullName(profile?.full_name);
      const updatedFullName = `${name}|${newBadgesList.join(',')}`;

      const { error: profileErr } = await supabase
        .from('profiles')
        .update({ full_name: updatedFullName })
        .eq('id', user.id);

      if (profileErr) throw profileErr;

      await fetchProfile(user.id);
      setVisibleBadges(newBadgesList);
      setBlueTickStep('success');
    } catch (err) {
      alert(err.message || 'Failed to purchase Blue Tick');
    } finally {
      setBuyingBlueTick(false);
    }
  };

  const handleCancelBlueTick = async () => {
    if (!window.confirm('Are you sure you want to remove your Blue Verification badge?')) return;
    try {
      const currentVisible = user.user_metadata?.visible_badges || [];
      const newBadgesList = currentVisible.filter(b => b !== 'blue_tick');

      const newMetadata = { 
        ...user.user_metadata, 
        blue_tick: false,
        visible_badges: newBadgesList
      };
      
      const { error: authErr } = await supabase.auth.updateUser({
        data: newMetadata
      });
      if (authErr) throw authErr;

      const { name } = parseFullName(profile?.full_name);
      const updatedFullName = `${name}|${newBadgesList.join(',')}`;

      const { error: profileErr } = await supabase
        .from('profiles')
        .update({ full_name: updatedFullName })
        .eq('id', user.id);

      if (profileErr) throw profileErr;

      await fetchProfile(user.id);
      setVisibleBadges(newBadgesList);
      alert('Verification badge removed.');
    } catch (err) {
      alert(err.message || 'Failed to remove verification');
    }
  };
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [showDisable2FAModal, setShowDisable2FAModal] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState('');
  const [enabling2FA, setEnabling2FA] = useState(false);

  // Change Password state
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);

  // Backup recovery codes state
  const [showBackupCodesModal, setShowBackupCodesModal] = useState(false);
  const [backupCodes, setBackupCodes] = useState([]);

  useEffect(() => {
    if (user) {
      if (isPlaceholder) {
        setTwoFactorEnabled(localStorage.getItem(`digimarket_2fa_${user.id}`) === 'true');
      } else {
        setTwoFactorEnabled(user.user_metadata?.two_factor_enabled === true);
      }
    }
  }, [user]);

  const handleEnable2FA = async () => {
    setEnabling2FA(true);
    try {
      const generatedCodes = generateNewBackupCodes();
      if (isPlaceholder) {
        localStorage.setItem(`digimarket_2fa_${user.id}`, 'true');
        // Save backup codes if they don't exist yet
        if (!localStorage.getItem(`digimarket_backup_${user.id}`)) {
          localStorage.setItem(`digimarket_backup_${user.id}`, JSON.stringify(generatedCodes));
        }
        setTwoFactorEnabled(true);
      } else {
        // Save using Supabase Auth metadata
        const userCodes = user.user_metadata?.backup_codes;
        const finalCodes = (userCodes && Array.isArray(userCodes) && userCodes.length > 0) ? userCodes : generatedCodes;
        const { error } = await supabase.auth.updateUser({
          data: { 
            ...user.user_metadata,
            two_factor_enabled: true,
            backup_codes: finalCodes
          }
        });
        if (error) throw error;
        setTwoFactorEnabled(true);
      }
      setShow2FAModal(false);
      setMessage({ text: 'Two-Factor Authentication enabled successfully!', type: 'success' });
    } catch (err) {
      alert(err.message || 'Failed to enable 2FA.');
    } finally {
      setEnabling2FA(false);
    }
  };

  const handleDisable2FA = async () => {
    try {
      if (isPlaceholder) {
        localStorage.setItem(`digimarket_2fa_${user.id}`, 'false');
        setTwoFactorEnabled(false);
      } else {
        // Save using Supabase Auth metadata
        const { error } = await supabase.auth.updateUser({
          data: { two_factor_enabled: false }
        });
        if (error) throw error;
        setTwoFactorEnabled(false);
      }
      setShowDisable2FAModal(false);
      setMessage({ text: 'Two-Factor Authentication disabled successfully.', type: 'success' });
    } catch (err) {
      setMessage({ text: err.message || 'Failed to disable 2FA.', type: 'error' });
    }
  };

  const handleChangePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError('');

    if (newPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    setUpdatingPassword(true);
    try {
      if (isPlaceholder) {
        // Mock update password
        const mockUsers = JSON.parse(localStorage.getItem('digimarket_mock_users') || '[]');
        const updated = mockUsers.map(u => {
          if (u.id === user.id) {
            return { ...u, password: newPassword };
          }
          return u;
        });
        localStorage.setItem('digimarket_mock_users', JSON.stringify(updated));
      } else {
        // Real Supabase Auth Update Password
        const { error } = await supabase.auth.updateUser({
          password: newPassword
        });
        if (error) throw error;
      }
      setShowPasswordModal(false);
      setNewPassword('');
      setConfirmPassword('');
      setMessage({ text: 'Password updated successfully!', type: 'success' });
    } catch (err) {
      setPasswordError(err.message || 'Failed to update password.');
    } finally {
      setUpdatingPassword(false);
    }
  };

  const generateNewBackupCodes = () => {
    const codes = [];
    for (let i = 0; i < 8; i++) {
      codes.push(Math.floor(100000 + Math.random() * 900000).toString());
    }
    return codes;
  };

  const handleOpenBackupCodes = async () => {
    if (!twoFactorEnabled) {
      alert('Please enable Two-Factor Authentication (2FA) first to manage backup recovery codes.');
      return;
    }

    try {
      let currentCodes = [];
      if (isPlaceholder) {
        const stored = localStorage.getItem(`digimarket_backup_${user.id}`);
        if (stored) {
          currentCodes = JSON.parse(stored);
        } else {
          currentCodes = generateNewBackupCodes();
          localStorage.setItem(`digimarket_backup_${user.id}`, JSON.stringify(currentCodes));
        }
      } else {
        const userCodes = user.user_metadata?.backup_codes;
        if (userCodes && Array.isArray(userCodes) && userCodes.length > 0) {
          currentCodes = userCodes;
        } else {
          currentCodes = generateNewBackupCodes();
          const { error } = await supabase.auth.updateUser({
            data: { 
              ...user.user_metadata,
              backup_codes: currentCodes 
            }
          });
          if (error) throw error;
        }
      }
      setBackupCodes(currentCodes);
      setShowBackupCodesModal(true);
    } catch (err) {
      alert(err.message || 'Failed to load backup codes.');
    }
  };


  const handleCopyBackupCodes = () => {
    const text = backupCodes.join('\n');
    navigator.clipboard.writeText(text);
    alert('Backup codes copied to clipboard!');
  };

  const handleDownloadBackupCodes = () => {
    const text = `DIGIMARKET 2FA BACKUP CODES\nGenerated: ${new Date().toLocaleString()}\nKeep these codes in a safe place. Each code can be used once to bypass 2FA.\n\n` + backupCodes.join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `digimarket-backup-codes-${user.email}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (profile) {
      const { name, visibleBadges: parsedVisible } = parseFullName(profile.full_name);
      setFullName(name);
      setRole(profile.role || 'buyer');
      if (parsedVisible && parsedVisible.length > 0) {
        setVisibleBadges(parsedVisible);
      } else {
        const savedVisible = user.user_metadata?.visible_badges;
        if (savedVisible && Array.isArray(savedVisible)) {
          setVisibleBadges(savedVisible);
        } else {
          const unlockedIds = getUnlockedBadges().map(b => b.id);
          setVisibleBadges(unlockedIds);
        }
      }
    }
  }, [user, profile, navigate]);

  if (!user) return null;

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ text: '', type: '' });

    // Prevent role escalation to admin unless they are already an admin
    const originalRole = profile?.role || 'buyer';
    const sanitizedRole = (role === 'admin' && originalRole !== 'admin') ? originalRole : role;

    try {
      if (isPlaceholder) {
        // Mock update logic
        const mockUsers = JSON.parse(localStorage.getItem('digimarket_mock_users') || '[]');
        const updatedUsers = mockUsers.map(u => {
          if (u.id === user.id) {
            return { ...u, fullName: fullName, role: sanitizedRole };
          }
          return u;
        });
        localStorage.setItem('digimarket_mock_users', JSON.stringify(updatedUsers));
        await fetchProfile(user.id);
      } else {
        const savedBadges = [...visibleBadges];
        if (user.user_metadata?.blue_tick && !savedBadges.includes('blue_tick')) {
          savedBadges.push('blue_tick');
        }

        // Real Supabase upsert (inserts if missing, updates if exists)
        const { error } = await supabase
          .from('profiles')
          .upsert({ 
            id: user.id, 
            full_name: `${fullName}|${savedBadges.join(',')}`,
            email: user.email,
            role: sanitizedRole
          });
        
        if (error) throw error;

        // Save visible badges to user metadata
        const { error: metaErr } = await supabase.auth.updateUser({
          data: {
            ...user.user_metadata,
            visible_badges: savedBadges
          }
        });
        if (metaErr) throw metaErr;

        await fetchProfile(user.id);
      }

      setMessage({ text: 'Profile updated successfully!', type: 'success' });
      setIsEditing(false);
    } catch (err) {
      setMessage({ text: err.message || 'Failed to update profile', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen pt-24 pb-12 bg-[#F8FAFC]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Back Button */}
        <button 
          onClick={() => navigate(-1)}
          className="flex items-center space-x-2 text-slate-500 hover:text-indigo-600 mb-6 font-semibold transition-colors focus:outline-none"
        >
          <ArrowLeft size={16} />
          <span>Back</span>
        </button>

        {/* Profile Card */}
        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden mb-6">
          {/* Header Banner */}
          <div className="h-32 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 relative">
            <div className="absolute -bottom-10 left-8">
              <div className="w-20 h-20 rounded-2xl bg-white p-1 shadow-lg">
                <div className="w-full h-full rounded-xl bg-gradient-to-tr from-primary to-purple-600 flex items-center justify-center text-white">
                  <svg className="w-10 h-10 text-white" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="currentColor" fillOpacity="0.8"/>
                    <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.5"/>
                  </svg>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-14 pb-8 px-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
              <div>
                {(() => {
                  const { name: cleanProfileName } = parseFullName(profile?.full_name);
                  return (
                    <h1 className="text-2xl font-black text-slate-800 flex items-center gap-2">
                      {cleanProfileName || 'User Profile'}
                      {renderBlueTick(visibleBadges)}
                      <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full uppercase">
                        {profile?.role || 'Buyer'}
                      </span>
                    </h1>
                  );
                })()}
                <p className="text-slate-400 text-sm mt-0.5">{user.email}</p>
                
                {/* Badge Row */}
                <div className="flex flex-wrap gap-2.5 mt-4">
                  {/* Role Badge */}
                  {profile?.role === 'admin' && visibleBadges.includes('role_admin') && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-black text-purple-700 bg-purple-50 border border-purple-200/80 px-3 py-1.5 rounded-xl uppercase tracking-wider shadow-sm shadow-purple-500/5">
                      <span>👑</span>
                      <span>Platform Admin</span>
                    </span>
                  )}
                  
                  {profile?.role === 'seller' && visibleBadges.includes('role_seller') && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-3 py-1.5 rounded-xl uppercase tracking-wider shadow-sm shadow-emerald-500/5">
                      <span>⚡</span>
                      <span>Verified Seller</span>
                    </span>
                  )}

                  {/* Dynamic Rank Badge (Only shows if they have listed at least 1 product!) */}
                  {profile?.role === 'seller' && sellerStats.products >= 1 && visibleBadges.includes('rank_seller') && (
                    <span className={`inline-flex items-center gap-1 text-[10px] font-black border px-3 py-1.5 rounded-xl uppercase tracking-wider shadow-sm ${getSellerBadge().color}`}>
                      <span>{getSellerBadge().icon}</span>
                      <span>{getSellerBadge().name}</span>
                    </span>
                  )}

                  {/* Security Badge (Only shows if actively protected by 2FA) */}
                  {twoFactorEnabled && visibleBadges.includes('security_2fa') && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-black text-blue-700 bg-blue-50 border border-blue-200/80 px-3 py-1.5 rounded-xl uppercase tracking-wider shadow-sm shadow-blue-500/5">
                      <span>🛡️</span>
                      <span>2FA Protected</span>
                    </span>
                  )}
                </div>
              </div>

              {!isEditing && (
                <button
                  onClick={() => setIsEditing(true)}
                  className="flex items-center gap-2 text-xs font-bold py-2.5 px-4 bg-slate-50 border border-slate-200 hover:bg-slate-100 hover:border-slate-300 text-slate-700 rounded-xl transition-all"
                >
                  <Edit2 size={14} />
                  <span>Edit Profile</span>
                </button>
              )}
            </div>

            {message.text && (
              <div className={`p-4 rounded-2xl mb-6 text-sm font-semibold border ${
                message.type === 'success' 
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-100' 
                  : 'bg-rose-50 text-rose-700 border-rose-100'
              }`}>
                {message.text}
              </div>
            )}

            {/* Profile Form */}
            <form onSubmit={handleUpdateProfile} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Full Name</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-3.5 text-slate-400">
                      <User size={16} />
                    </span>
                    <input
                      type="text"
                      disabled={!isEditing}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your Full Name"
                      className={`w-full pl-10 pr-4 py-3 border rounded-xl text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
                        isEditing 
                          ? 'border-indigo-600/30 focus:border-indigo-600 bg-white text-slate-800' 
                          : 'border-slate-100 bg-slate-50/50 text-slate-500 cursor-not-allowed'
                      }`}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Account Role</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-3.5 text-slate-400">
                      <Award size={16} />
                    </span>
                    <input
                      type="text"
                      disabled
                      value={profile?.role ? profile.role.charAt(0).toUpperCase() + profile.role.slice(1) : 'Buyer'}
                      className="w-full pl-10 pr-4 py-3 border border-slate-100 bg-slate-50/50 text-slate-400 text-sm font-semibold rounded-xl cursor-not-allowed"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Email Address</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-3.5 text-slate-400">
                      <Mail size={16} />
                    </span>
                    <input
                      type="email"
                      disabled
                      value={user.email}
                      className="w-full pl-10 pr-4 py-3 border border-slate-100 bg-slate-50/50 text-slate-400 text-sm font-semibold rounded-xl cursor-not-allowed"
                    />
                  </div>
                </div>
              </div>

              {/* Badge Visibility Toggles */}
              {getUnlockedBadges().length > 0 && (
                <div className="border-t border-slate-100 pt-6 mt-6">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                    Badge Visibility (Choose which unlocked badges to show on profile)
                  </label>
                  
                  <div className="flex flex-wrap gap-4">
                    {getUnlockedBadges().map((badge) => {
                      const isChecked = visibleBadges.includes(badge.id);
                      return (
                        <label 
                          key={badge.id}
                          className={`flex items-center gap-2.5 px-4 py-2 border rounded-xl cursor-pointer text-xs font-bold transition-all ${
                            !isEditing ? 'opacity-70 cursor-not-allowed bg-slate-50 border-slate-100' :
                            isChecked 
                              ? 'border-indigo-600 bg-indigo-50/50 text-indigo-650' 
                              : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={!isEditing}
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                if (visibleBadges.length >= 3) {
                                  alert('You can only display a maximum of 3 badges on your profile.');
                                  return;
                                }
                                setVisibleBadges([...visibleBadges, badge.id]);
                              } else {
                                setVisibleBadges(visibleBadges.filter(id => id !== badge.id));
                              }
                            }}
                            className="w-3.5 h-3.5 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500 cursor-pointer disabled:cursor-not-allowed"
                          />
                          <span>{badge.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {isEditing && (
                <div className="flex gap-3 justify-end pt-4 border-t border-slate-50">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditing(false);
                      const { name } = parseFullName(profile?.full_name);
                      setFullName(name);
                      setRole(profile?.role || 'buyer');
                    }}
                    className="py-2.5 px-5 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold rounded-xl transition-colors border border-slate-200 text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-1.5 py-2.5 px-5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-all shadow-md shadow-indigo-600/20 text-sm"
                  >
                    {saving ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Check size={16} />
                    )}
                    <span>Save Changes</span>
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>


        {/* Blue Tick Badge Card */}
        {profile?.role === 'seller' && (
          <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-8 mb-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50/50 rounded-bl-full -z-10"></div>
            
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
              <div className="space-y-2 text-left max-w-xl">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-black text-slate-800">Blue Verification Checkmark</h3>
                  {user.user_metadata?.blue_tick && renderBlueTick(visibleBadges)}
                </div>
                <p className="text-xs text-slate-500 font-bold leading-relaxed">
                  {user.user_metadata?.blue_tick 
                    ? "Your Blue Verification badge is active! This badge is displayed directly beside your name on all your listed products, catalog cards, and dashboard feeds to build confidence."
                    : "Add the premium Blue Verification Checkmark to your creator profile. Verified sellers build 85% higher conversion trust among buyers. Available for just ₹499.00 (One-time payment)."}
                </p>
              </div>

              <div className="flex-shrink-0">
                {user.user_metadata?.blue_tick ? (
                  <button 
                    onClick={handleCancelBlueTick}
                    className="text-xs font-black py-3 px-5 bg-rose-50 border border-rose-100 hover:bg-rose-100 text-rose-600 rounded-xl transition-all"
                  >
                    Remove Verification
                  </button>
                ) : (
                  <button 
                    onClick={() => setShowBlueTickModal(true)}
                    className="text-xs font-black py-3 px-6 bg-blue-600 hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-600/20 text-white rounded-xl shadow-md transition-all active:scale-[0.98] flex items-center gap-1.5"
                  >
                    <span>Get Blue Tick</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Seller Milestones & Badges Progress */}
          {profile?.role === 'seller' && (
            <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-8 mb-6">
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Award size={16} className="text-indigo-650" />
                      <span>Seller Milestones & Level Rank</span>
                    </h3>
                    <p className="text-xs text-slate-400 font-semibold mt-0.5">Complete tasks to unlock next rank levels (Silver, Gold, Platinum).</p>
                  </div>
                  
                  <span className={`inline-flex items-center gap-1.5 text-xs font-extrabold border px-3.5 py-1.5 rounded-xl uppercase tracking-wider shadow-md ${getSellerBadge().color}`}>
                    <span>{getSellerBadge().icon}</span>
                    <span>{getSellerBadge().name}</span>
                  </span>
                </div>

                <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-6 space-y-5">
                  <div className="text-xs font-bold text-slate-500 flex justify-between items-center bg-white px-4 py-2.5 border border-slate-100 rounded-xl">
                    <span>Rank Requirement:</span>
                    <span className="text-slate-700">{getSellerBadge().description}</span>
                  </div>

                  {getNextMilestoneTargets() ? (
                    <div className="space-y-4">
                      <h4 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                        Next Level: {getNextMilestoneTargets().level} Level Tasks
                      </h4>

                      {/* Products progress */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs font-bold text-slate-500">
                          <span>Products Listed</span>
                          <span>{sellerStats.products} / {getNextMilestoneTargets().products} Items</span>
                        </div>
                        <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                          <div 
                            className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(100, (sellerStats.products / getNextMilestoneTargets().products) * 100)}%` }}
                          ></div>
                        </div>
                      </div>

                      {/* Sales progress */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs font-bold text-slate-500">
                          <span>Successful Sales</span>
                          <span>{sellerStats.sales} / {getNextMilestoneTargets().sales} Sales</span>
                        </div>
                        <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                          <div 
                            className="bg-purple-600 h-full rounded-full transition-all duration-500"
                            style={{ width: `${getNextMilestoneTargets().sales > 0 ? Math.min(100, (sellerStats.sales / getNextMilestoneTargets().sales) * 100) : 100}%` }}
                          ></div>
                        </div>
                      </div>

                      {/* Earnings progress */}
                      {getNextMilestoneTargets().earnings > 0 && (
                        <div className="space-y-1.5">
                          <div className="flex justify-between text-xs font-bold text-slate-500">
                            <span>Escrow Earnings</span>
                            <span>₹{sellerStats.earnings} / ₹{getNextMilestoneTargets().earnings}</span>
                          </div>
                          <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                            <div 
                              className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                              style={{ width: `${Math.min(100, (sellerStats.earnings / getNextMilestoneTargets().earnings) * 100)}%` }}
                            ></div>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-4 bg-emerald-50 border border-emerald-100 text-emerald-800 text-xs font-bold rounded-xl text-center flex items-center justify-center gap-2">
                      <span>🎉</span>
                      <span>Congratulations! You have achieved the maximum seller rank level: Platinum Grandmaster!</span>
                    </div>
                  )}
                </div>

                {/* Badges Quest Map */}
                <div className="space-y-4">
                  <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">
                    Seller Badges Roadmap & Quest Map
                  </h4>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    
                    {/* Bronze Badge Card */}
                    <div className={`p-4 border rounded-2xl transition-all ${
                      sellerStats.products >= 1 
                        ? 'bg-orange-50/40 border-orange-200/60 shadow-sm shadow-orange-500/5' 
                        : 'bg-white border-slate-200/60 opacity-60'
                    }`}>
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-2xl">🌱</span>
                        <div>
                          <h5 className="font-extrabold text-xs text-slate-800">Bronze Seller</h5>
                          <span className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded-full uppercase ${
                            sellerStats.products >= 1 ? 'text-orange-700 bg-orange-100' : 'text-slate-450 bg-slate-100'
                          }`}>
                            {sellerStats.products >= 1 ? 'Earned' : 'Locked'}
                          </span>
                        </div>
                      </div>
                      
                      <ul className="space-y-2 text-[10px] text-slate-650 font-bold border-t border-slate-100 pt-2.5">
                        <li className="flex items-center justify-between">
                          <span>List 1 Product</span>
                          <span className={sellerStats.products >= 1 ? 'text-emerald-600' : 'text-slate-400'}>
                            {sellerStats.products >= 1 ? '✅ 1/1' : `❌ ${sellerStats.products}/1`}
                          </span>
                        </li>
                      </ul>
                    </div>

                    {/* Silver Badge Card */}
                    <div className={`p-4 border rounded-2xl transition-all ${
                      (sellerStats.products >= 3 && sellerStats.sales >= 1)
                        ? 'bg-slate-50 border-slate-300 shadow-sm shadow-slate-500/5' 
                        : 'bg-white border-slate-200/60 opacity-60'
                    }`}>
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-2xl">🥈</span>
                        <div>
                          <h5 className="font-extrabold text-xs text-slate-800">Silver Rising Star</h5>
                          <span className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded-full uppercase ${
                            (sellerStats.products >= 3 && sellerStats.sales >= 1) ? 'text-slate-700 bg-slate-200' : 'text-slate-455 bg-slate-100'
                          }`}>
                            {(sellerStats.products >= 3 && sellerStats.sales >= 1) ? 'Earned' : 'Locked'}
                          </span>
                        </div>
                      </div>
                      
                      <ul className="space-y-2 text-[10px] text-slate-655 font-bold border-t border-slate-100 pt-2.5">
                        <li className="flex items-center justify-between">
                          <span>List 3 Products</span>
                          <span className={sellerStats.products >= 3 ? 'text-emerald-600' : 'text-slate-400'}>
                            {sellerStats.products >= 3 ? '✅ 3/3' : `❌ ${sellerStats.products}/3`}
                          </span>
                        </li>
                        <li className="flex items-center justify-between">
                          <span>Complete 1 Sale</span>
                          <span className={sellerStats.sales >= 1 ? 'text-emerald-600' : 'text-slate-400'}>
                            {sellerStats.sales >= 1 ? '✅ 1/1' : `❌ ${sellerStats.sales}/1`}
                          </span>
                        </li>
                      </ul>
                    </div>

                    {/* Gold Badge Card */}
                    <div className={`p-4 border rounded-2xl transition-all ${
                      (sellerStats.products >= 5 && sellerStats.sales >= 3 && sellerStats.earnings >= 5000)
                        ? 'bg-amber-50/40 border-amber-200/60 shadow-sm shadow-amber-500/5' 
                        : 'bg-white border-slate-200/60 opacity-60'
                    }`}>
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-2xl">🥇</span>
                        <div>
                          <h5 className="font-extrabold text-xs text-slate-800">Gold Elite Creator</h5>
                          <span className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded-full uppercase ${
                            (sellerStats.products >= 5 && sellerStats.sales >= 3 && sellerStats.earnings >= 5000) ? 'text-amber-700 bg-amber-100' : 'text-slate-455 bg-slate-100'
                          }`}>
                            {(sellerStats.products >= 5 && sellerStats.sales >= 3 && sellerStats.earnings >= 5000) ? 'Earned' : 'Locked'}
                          </span>
                        </div>
                      </div>
                      
                      <ul className="space-y-2 text-[10px] text-slate-655 font-bold border-t border-slate-100 pt-2.5">
                        <li className="flex items-center justify-between">
                          <span>List 5 Products</span>
                          <span className={sellerStats.products >= 5 ? 'text-emerald-600' : 'text-slate-400'}>
                            {sellerStats.products >= 5 ? '✅ 5/5' : `❌ ${sellerStats.products}/5`}
                          </span>
                        </li>
                        <li className="flex items-center justify-between">
                          <span>Complete 3 Sales</span>
                          <span className={sellerStats.sales >= 3 ? 'text-emerald-600' : 'text-slate-400'}>
                            {sellerStats.sales >= 3 ? '✅ 3/3' : `❌ ${sellerStats.sales}/3`}
                          </span>
                        </li>
                        <li className="flex items-center justify-between">
                          <span>Earn ₹5,000</span>
                          <span className={sellerStats.earnings >= 5000 ? 'text-emerald-600' : 'text-slate-400'}>
                            {sellerStats.earnings >= 5000 ? '✅ 5k/5k' : `❌ ₹${sellerStats.earnings}/5k`}
                          </span>
                        </li>
                      </ul>
                    </div>

                    {/* Platinum Badge Card */}
                    <div className={`p-4 border rounded-2xl transition-all ${
                      (sellerStats.products >= 10 && sellerStats.sales >= 10 && sellerStats.earnings >= 25000)
                        ? 'bg-sky-50/40 border-sky-200/60 shadow-sm shadow-sky-500/5' 
                        : 'bg-white border-slate-200/60 opacity-60'
                    }`}>
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-2xl">💎</span>
                        <div>
                          <h5 className="font-extrabold text-xs text-slate-800">Platinum Grandmaster</h5>
                          <span className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded-full uppercase ${
                            (sellerStats.products >= 10 && sellerStats.sales >= 10 && sellerStats.earnings >= 25000) ? 'text-sky-700 bg-sky-100' : 'text-slate-455 bg-slate-100'
                          }`}>
                            {(sellerStats.products >= 10 && sellerStats.sales >= 10 && sellerStats.earnings >= 25000) ? 'Earned' : 'Locked'}
                          </span>
                        </div>
                      </div>
                      
                      <ul className="space-y-2 text-[10px] text-slate-655 font-bold border-t border-slate-100 pt-2.5">
                        <li className="flex items-center justify-between">
                          <span>List 10 Products</span>
                          <span className={sellerStats.products >= 10 ? 'text-emerald-600' : 'text-slate-400'}>
                            {sellerStats.products >= 10 ? '✅ 10/10' : `❌ ${sellerStats.products}/10`}
                          </span>
                        </li>
                        <li className="flex items-center justify-between">
                          <span>Complete 10 Sales</span>
                          <span className={sellerStats.sales >= 10 ? 'text-emerald-600' : 'text-slate-400'}>
                            {sellerStats.sales >= 10 ? '✅ 10/10' : `❌ ${sellerStats.sales}/10`}
                          </span>
                        </li>
                        <li className="flex items-center justify-between">
                          <span>Earn ₹25,000</span>
                          <span className={sellerStats.earnings >= 25000 ? 'text-emerald-600' : 'text-slate-400'}>
                            {sellerStats.earnings >= 25000 ? '✅ 25k/25k' : `❌ ₹${sellerStats.earnings}/25k`}
                          </span>
                        </li>
                      </ul>
                    </div>

                  </div>
                </div>
              </div>
            </div>
          )}

        {/* Security & Settings Card */}
        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden p-8">
          <h2 className="text-lg font-black text-slate-800 mb-6 flex items-center gap-2">
            <Shield size={18} className="text-indigo-600" />
            <span>Account Security</span>
          </h2>
          
          <div className="space-y-4">
            <div className="flex justify-between items-center p-4 border border-slate-55 rounded-2xl hover:bg-slate-50/50 transition-colors">
              <div>
                <h3 className="font-bold text-slate-700 text-sm">Two-Factor Authentication (2FA)</h3>
                <p className="text-xs text-slate-400 mt-0.5 font-semibold">Secure your account with an extra verification step using an authenticator app.</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                  twoFactorEnabled 
                    ? 'text-emerald-700 bg-emerald-50 border border-emerald-200' 
                    : 'text-slate-450 bg-slate-100 border border-slate-200'
                }`}>
                  {twoFactorEnabled ? 'Enabled' : 'Disabled'}
                </span>
                <button
                  type="button"
                  onClick={() => twoFactorEnabled ? setShowDisable2FAModal(true) : setShow2FAModal(true)}
                  className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition-all ${
                    twoFactorEnabled
                      ? 'text-rose-600 border-rose-250 hover:bg-rose-50'
                      : 'text-indigo-650 border-indigo-200 hover:bg-indigo-50/50'
                  }`}
                >
                  {twoFactorEnabled ? 'Disable' : 'Enable'}
                </button>
              </div>
            </div>

            <div className="flex justify-between items-center p-4 border border-slate-55 rounded-2xl hover:bg-slate-50/50 transition-colors">
              <div>
                <h3 className="font-bold text-slate-700 text-sm">Change Password</h3>
                <p className="text-xs text-slate-400 mt-0.5 font-semibold">Update your account password regularly to keep your login secure.</p>
              </div>
              <button 
                type="button"
                onClick={() => setShowPasswordModal(true)}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100/70 border border-indigo-100 px-3.5 py-1.5 rounded-xl transition-all"
              >
                Update Password
              </button>
            </div>

            <div className="flex justify-between items-center p-4 border border-slate-55 rounded-2xl hover:bg-slate-50/50 transition-colors">
              <div>
                <h3 className="font-bold text-slate-700 text-sm">Backup Recovery Codes</h3>
                <p className="text-xs text-slate-400 mt-0.5 font-semibold">Generate and download unique 6-digit recovery codes to access your account if you lose your phone.</p>
              </div>
              <button 
                type="button"
                onClick={handleOpenBackupCodes}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100/70 border border-indigo-100 px-3.5 py-1.5 rounded-xl transition-all"
              >
                Manage Codes
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* 2FA Setup Modal */}
      {show2FAModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-[0_20px_50px_rgba(0,0,0,0.1)] text-left relative overflow-hidden">
            <button 
              onClick={() => setShow2FAModal(false)}
              className="absolute top-5 right-5 p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <X size={18} />
            </button>

            <h3 className="text-2xl font-black text-slate-800 mb-2 flex items-center gap-2">
              <Lock className="text-indigo-600" size={24} />
              <span>Enable 2-Step Verification</span>
            </h3>
            <p className="text-sm text-slate-500 mb-6 font-semibold">Would you like to enable Two-Factor Authentication (2FA) to protect your account from unauthorized access?</p>

            <div className="flex gap-4 justify-end pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShow2FAModal(false)}
                className="flex-1 py-3 px-5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-extrabold rounded-2xl transition-colors text-sm text-center"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleEnable2FA}
                disabled={enabling2FA}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-6 bg-gradient-to-tr from-indigo-600 to-purple-600 hover:opacity-95 hover:shadow-lg hover:shadow-indigo-600/20 active:scale-[0.98] text-white font-extrabold rounded-2xl transition-all text-sm"
              >
                {enabling2FA ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                <span>Confirm & Enable</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2FA Disable Modal */}
      {showDisable2FAModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-[0_20px_50px_rgba(0,0,0,0.1)] text-left relative overflow-hidden">
            <button 
              onClick={() => setShowDisable2FAModal(false)}
              className="absolute top-5 right-5 p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <X size={18} />
            </button>

            <h3 className="text-2xl font-black text-rose-800 mb-1 flex items-center gap-2">
              <Lock className="text-rose-600" size={24} />
              <span>Disable Authenticator 2FA?</span>
            </h3>
            <p className="text-sm text-slate-500 mb-6 font-semibold">Are you sure you want to disable Two-Factor Authentication? This will make your account less secure.</p>

            <div className="flex gap-4 justify-end pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowDisable2FAModal(false)}
                className="flex-1 py-3 px-5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-extrabold rounded-2xl transition-colors text-sm text-center"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDisable2FA}
                className="flex-1 py-3 px-6 bg-gradient-to-tr from-rose-605 to-red-600 bg-rose-600 hover:opacity-95 hover:shadow-lg hover:shadow-rose-600/20 active:scale-[0.98] text-white font-extrabold rounded-2xl transition-all text-sm"
              >
                Yes, Disable 2FA
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-[0_20px_50px_rgba(0,0,0,0.1)] text-left relative overflow-hidden">
            <button 
              onClick={() => { setShowPasswordModal(false); setNewPassword(''); setConfirmPassword(''); setPasswordError(''); }}
              className="absolute top-5 right-5 p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <X size={18} />
            </button>

            <h3 className="text-2xl font-black text-slate-800 mb-1 flex items-center gap-2">
              <Key className="text-indigo-600" size={24} />
              <span>Update Account Password</span>
            </h3>
            <p className="text-xs text-slate-450 mb-6 font-semibold">Create a strong password that is at least 6 characters long to protect your DigiMarket account.</p>

            <form onSubmit={handleChangePasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">New Password</label>
                <input 
                  type="password"
                  required
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-sm focus:outline-none transition-all placeholder-slate-300 text-slate-800 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Confirm New Password</label>
                <input 
                  type="password"
                  required
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-sm focus:outline-none transition-all placeholder-slate-300 text-slate-800 font-semibold"
                />
                {passwordError && (
                  <p className="text-xs text-rose-600 mt-2 font-semibold">
                    {passwordError}
                  </p>
                )}
              </div>

              <div className="flex gap-4 justify-end pt-4 border-t border-slate-100 mt-6">
                <button
                  type="button"
                  onClick={() => { setShowPasswordModal(false); setNewPassword(''); setConfirmPassword(''); setPasswordError(''); }}
                  className="flex-1 py-3 px-5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-extrabold rounded-2xl transition-colors text-sm text-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingPassword}
                  className="flex-1 flex items-center justify-center gap-2 py-3 px-6 bg-gradient-to-tr from-indigo-600 to-purple-600 hover:opacity-95 hover:shadow-lg hover:shadow-indigo-600/20 active:scale-[0.98] text-white font-extrabold rounded-2xl transition-all text-sm"
                >
                  {updatingPassword ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                  <span>Save Password</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Backup Recovery Codes Modal */}
      {showBackupCodesModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-[0_20px_50px_rgba(0,0,0,0.1)] text-left relative overflow-hidden">
            <button 
              onClick={() => setShowBackupCodesModal(false)}
              className="absolute top-5 right-5 p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <X size={18} />
            </button>

            <h3 className="text-2xl font-black text-slate-800 mb-1 flex items-center gap-2">
              <Key className="text-indigo-600" size={24} />
              <span>Backup Recovery Codes</span>
            </h3>
            <p className="text-xs text-slate-450 mb-6 font-semibold">Store these recovery codes safely. Each 6-digit code can be used once to log in if you lose access to your authenticator app.</p>

            <div className="grid grid-cols-2 gap-3 p-4 bg-slate-50 border border-slate-100 rounded-2xl mb-6 font-mono font-bold text-center text-sm text-slate-700 tracking-wider">
              {backupCodes.map((code, idx) => (
                <div key={idx} className="p-2.5 bg-white border border-slate-200/60 rounded-xl shadow-sm">
                  {code}
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2.5 pt-4 border-t border-slate-100">
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleCopyBackupCodes}
                  className="flex-1 py-2.5 px-4 border border-indigo-200 hover:bg-indigo-50/50 text-indigo-600 font-extrabold rounded-xl transition-all text-xs"
                >
                  Copy Codes
                </button>
                <button
                  type="button"
                  onClick={handleDownloadBackupCodes}
                  className="flex-1 py-2.5 px-4 border border-slate-200 hover:bg-slate-50 text-slate-600 font-extrabold rounded-xl transition-all text-xs"
                >
                  Download TXT
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Blue Tick Verification Payment Modal */}
      {showBlueTickModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-[0_20px_50px_rgba(0,0,0,0.1)] text-left relative overflow-hidden">
            <button 
              onClick={() => {
                setShowBlueTickModal(false);
                setBlueTickStep('pay');
              }}
              className="absolute top-5 right-5 p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <X size={18} />
            </button>

            {blueTickStep === 'pay' ? (
              <div className="space-y-6">
                <div className="text-center space-y-2">
                  <div className="w-14 h-14 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mx-auto shadow-inner">
                    <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-black text-slate-800">Get Creator Blue Tick</h3>
                  <p className="text-xs text-slate-450 font-bold">Showcase trust and increase listing conversions across the marketplace.</p>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-2">
                  <div className="flex justify-between items-center text-xs font-bold text-slate-500">
                    <span>Verification Fee:</span>
                    <span className="text-slate-850">₹499.00 (One-time)</span>
                  </div>
                  <div className="flex justify-between items-center text-xs font-bold text-slate-500">
                    <span>Validation Duration:</span>
                    <span className="text-slate-850">Lifetime Access</span>
                  </div>
                  <div className="flex justify-between items-center border-t border-slate-200 pt-2 font-black text-sm text-blue-650">
                    <span>Total Payable:</span>
                    <span>₹499.00</span>
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-wider">Pay via UPI Address</label>
                  <input 
                    type="text"
                    placeholder="e.g. mobile@upi"
                    value={blueTickUpi}
                    onChange={(e) => setBlueTickUpi(e.target.value)}
                    className="w-full px-4 py-3 border border-slate-200 focus:border-blue-500 focus:outline-none rounded-xl text-sm font-semibold uppercase text-slate-800"
                  />
                </div>

                <button 
                  onClick={handleBuyBlueTick}
                  disabled={buyingBlueTick || !blueTickUpi}
                  className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] disabled:opacity-50 text-white font-extrabold rounded-2xl text-xs transition-all flex items-center justify-center gap-2"
                >
                  {buyingBlueTick ? <Loader2 size={14} className="animate-spin" /> : null}
                  <span>Pay & Unlock Blue Tick</span>
                </button>
              </div>
            ) : (
              <div className="text-center space-y-6">
                <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto shadow-inner">
                  <Check size={32} strokeWidth={3} />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-black text-slate-800">Verification Active!</h3>
                  <p className="text-xs text-slate-450 font-bold">Congratulations! Your blue verification checkmark has been successfully loaded and activated across all your listings.</p>
                </div>
                <button 
                  onClick={() => {
                    setShowBlueTickModal(false);
                    setBlueTickStep('pay');
                    window.location.reload();
                  }}
                  className="w-full py-3 px-6 bg-slate-900 hover:bg-black text-white font-extrabold rounded-2xl text-xs transition-colors"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
