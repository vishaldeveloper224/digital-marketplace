import { useState } from 'react';
import { HelpCircle, Mail, ArrowRight, ShieldCheck, HelpCircle as HelpIcon, Sparkles, MessageCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

export default function Support() {
  const { user, profile } = useAuth();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!user) {
      setErrorMsg('Please log in to submit a support ticket.');
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('support_tickets')
        .insert([
          {
            user_id: user.id,
            subject,
            message,
            status: 'open'
          }
        ]);
      
      if (error) throw error;
      setSubmitted(true);
      setSubject('');
      setMessage('');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to submit ticket');
    } finally {
      setSubmitting(false);
    }
  };

  const faqs = [
    {
      q: 'How does the Escrow Payment System work?',
      a: 'When you purchase a digital product, your payment is held safely by DigiMarket. Once you receive the product files/access and confirm everything works, the funds are released to the seller.'
    },
    {
      q: 'Can I get a refund on a digital item?',
      a: 'Since digital assets are downloadable, refunds are only issued if the item is not as described, has critical bugs, or the seller fails to deliver manual items within the specified timeframe.'
    },
    {
      q: 'How are instant delivery products sent?',
      a: 'Immediately after successful checkout, a secure download link will appear on your order tracking page. You will also receive an automated email containing the download instructions.'
    }
  ];

  return (
    <div className="min-h-screen pt-24 pb-12 bg-slate-50 relative overflow-hidden z-10">
      {/* Radiant glow spots */}
      <div className="absolute top-20 left-1/4 w-[500px] h-[500px] bg-indigo-200/25 rounded-full blur-3xl -z-10 pointer-events-none animate-pulse duration-[8000ms]"></div>
      <div className="absolute top-40 right-1/4 w-[600px] h-[600px] bg-purple-200/20 rounded-full blur-3xl -z-10 pointer-events-none animate-pulse duration-[10000ms]"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Decorative Badge & Header */}
        <div className="mb-12 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-black rounded-full uppercase tracking-wider mb-4 animate-bounce">
            <Sparkles size={12} className="text-indigo-600" />
            <span>24/7 Escrow Dispute Resolution & Support</span>
          </div>
          <h1 className="text-4xl font-black text-slate-800 tracking-tight flex items-center justify-center gap-2">
            <span>Help & Support Center</span>
          </h1>
          <p className="text-slate-550 mt-2 text-sm font-semibold max-w-xl mx-auto">Submit support tickets, browse FAQs, or reach out to our platforms dispute moderator team.</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8 items-start">
          {/* Support Ticket Form */}
          <div className="lg:col-span-2 glass-panel bg-white/95 p-8 border border-slate-200/80 shadow-lg hover:shadow-xl transition-all duration-300">
            <h2 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-2.5">
              <div className="w-9 h-9 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center shadow-sm">
                <Mail size={18} />
              </div>
              <span>Open a Support Ticket</span>
            </h2>

            {submitted ? (
              <div className="bg-emerald-50/50 border border-emerald-100 text-emerald-800 p-8 rounded-2xl text-center space-y-4 shadow-sm animate-in fade-in zoom-in-95 duration-300">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
                  <ShieldCheck size={32} />
                </div>
                <div>
                  <h3 className="font-black text-lg text-emerald-950">Ticket Submitted Successfully!</h3>
                  <p className="text-xs text-emerald-700 font-semibold mt-1 max-w-sm mx-auto">Our moderation support team will review your query and respond within 12-24 hours via email.</p>
                </div>
                <button 
                  onClick={() => setSubmitted(false)} 
                  className="px-5 py-2.5 bg-white hover:bg-slate-50 border border-emerald-250 text-emerald-700 text-xs font-black rounded-xl transition-all shadow-sm active:scale-95"
                >
                  Submit another ticket
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Subject / Topic</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. Trouble downloading files, Payment query"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-sm focus:outline-none transition-all placeholder-slate-400 text-slate-800 font-semibold"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Detailed Message</label>
                  <textarea 
                    rows={5}
                    required
                    placeholder="Describe your issue in detail..."
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 rounded-xl text-sm focus:outline-none transition-all placeholder-slate-400 text-slate-800 font-semibold resize-none"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  ></textarea>
                </div>
                {errorMsg && (
                  <div className="p-4 bg-red-50 border border-red-150 text-red-700 text-xs font-bold rounded-xl">
                    {errorMsg}
                  </div>
                )}
                <button 
                  type="submit" 
                  disabled={submitting}
                  className="w-full flex items-center justify-center gap-2 py-4 px-6 bg-indigo-600 hover:bg-indigo-750 disabled:opacity-50 text-white font-extrabold rounded-2xl transition-all text-sm shadow-md shadow-indigo-600/10 active:scale-[0.99] cursor-pointer hover:shadow-lg"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <span>Submit Ticket</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Right sidebar - FAQs */}
          <div className="lg:col-span-1">
            <div className="glass-panel bg-white/95 p-6 border border-slate-200/80 shadow-lg space-y-6">
              <h2 className="text-lg font-black text-slate-850 flex items-center gap-2 border-b border-slate-100 pb-4">
                <div className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center shadow-sm">
                  <HelpIcon size={16} />
                </div>
                <span>Frequently Asked Questions</span>
              </h2>
              
              <div className="space-y-4">
                {faqs.map((faq, i) => (
                  <div key={i} className="p-4 bg-slate-50 border border-slate-150/60 rounded-2xl space-y-2 hover:border-indigo-150 transition-colors">
                    <h4 className="font-black text-xs text-indigo-950 uppercase tracking-wide flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />
                      <span>{faq.q}</span>
                    </h4>
                    <p className="text-xs text-slate-500 font-medium leading-relaxed">{faq.a}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
