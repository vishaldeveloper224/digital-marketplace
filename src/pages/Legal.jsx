import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ShieldCheck, FileText, RefreshCw, Lock, Sparkles } from 'lucide-react';

export default function Legal() {
  const { hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const element = document.getElementById(hash.replace('#', ''));
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      window.scrollTo(0, 0);
    }
  }, [hash]);

  return (
    <div className="min-h-screen pt-24 pb-12 bg-[#F8FAFC]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="mb-12 text-center">
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight flex items-center justify-center">
            <Sparkles className="text-primary mr-2" size={28} />
            Legal, Trust & Security Center
          </h1>
          <p className="text-slate-500 mt-2">
            Read our platform guidelines, buyer protection terms, privacy policy, and refund rules.
          </p>
        </div>

        {/* Stacked Legal Sections */}
        <div className="space-y-8">
          
          {/* Terms of Service Section */}
          <div id="terms" className="glass-panel bg-white/70 backdrop-blur-md p-8 border border-slate-100 space-y-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center border-b border-slate-100 pb-3">
              <FileText className="text-primary mr-2" size={22} />
              Terms of Service
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              By using the DigiMarket marketplace, you agree to comply with our platform terms. Sellers must host authentic digital files, code, or assets. Buyers agree to download items for licensed use only and not redistribute them.
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              Transactions are securely held in our escrow environment until order verification is complete. Any attempt to abuse checkout systems or upload malicious software results in immediate account suspension.
            </p>
          </div>

          {/* Privacy Shield Section */}
          <div id="privacy" className="glass-panel bg-white/70 backdrop-blur-md p-8 border border-slate-100 space-y-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center border-b border-slate-100 pb-3">
              <ShieldCheck className="text-purple-600 mr-2" size={22} />
              Privacy Shield & Data Policy
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              We encrypt and protect all personal credentials, payment metadata, and order downloads. Your payment card information is securely processed via certified processors and is never stored on our database servers.
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              We only share necessary delivery variables with sellers to facilitate access to digital templates or script downloads. Under no circumstances do we license or sell user account demographics.
            </p>
          </div>

          {/* Refund Guidelines Section */}
          <div id="refunds" className="glass-panel bg-white/70 backdrop-blur-md p-8 border border-slate-100 space-y-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center border-b border-slate-100 pb-3">
              <RefreshCw className="text-emerald-600 mr-2" size={22} />
              Refund Guidelines
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Digital products are considered downloadable and final sale. However, refunds are fully eligible if:
            </p>
            <ul className="list-disc pl-5 text-sm text-slate-600 space-y-2">
              <li>The delivered file is corrupted or fails to download completely.</li>
              <li>The item features and code are not as described in the product details.</li>
              <li>The product has major security vulnerabilities and the seller refuses support.</li>
            </ul>
            <p className="text-sm text-slate-600 leading-relaxed">
              Refund claims must be filed through a support dispute ticket within 14 days of purchase.
            </p>
          </div>

          {/* SSL Secured Section */}
          <div id="security" className="glass-panel bg-white/70 backdrop-blur-md p-8 border border-slate-100 space-y-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center border-b border-slate-100 pb-3">
              <Lock className="text-orange-500 mr-2" size={22} />
              SSL Secured & Payment Protection
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              DigiMarket uses bank-grade 256-bit SSL encryption to secure all database transactions and payment data channels.
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              Our servers regularly scan for malware, RLS database rules restrict profile leakage, and multi-factor authentications protect merchant payouts to ensure absolute data privacy.
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}
