import { Globe, Smartphone, Code, Box, Terminal, Layout, Database, MessageSquare, ShieldAlert, Cpu } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Categories() {
  const categoriesList = [
    { icon: Globe, name: 'Websites', count: '1.2k+ products', color: 'from-blue-500 to-cyan-400', desc: 'Pre-built landing pages, blogs, and portals.' },
    { icon: Smartphone, name: 'Play Console', count: '800+ accounts', color: 'from-purple-500 to-pink-500', desc: 'Google Play Console and developer accounts.' },
    { icon: Code, name: 'App Source Code', count: '3.5k+ products', color: 'from-emerald-500 to-teal-400', desc: 'Raw source files and complex mobile/web components.' },
    { icon: Box, name: 'SaaS Products', count: '450+ products', color: 'from-orange-500 to-yellow-400', desc: 'Software-as-a-Service projects ready to scale.' },
    { icon: Terminal, name: 'Scripts', count: '2.1k+ products', color: 'from-indigo-500 to-blue-500', desc: 'Python, JS, Shell scripts and automation utilities.' },
    { icon: Layout, name: 'Templates', count: '5.4k+ products', color: 'from-pink-500 to-rose-400', desc: 'Figma, Tailwind, and React template files.' },
    { icon: Database, name: 'APIs', count: '320+ products', color: 'from-cyan-500 to-blue-500', desc: 'Robust backends, database integrations and REST hooks.' },
    { icon: MessageSquare, name: 'Telegram Channels', count: '890+ products', color: 'from-blue-400 to-indigo-400', desc: 'Established audiences and automation bots.' },
    { icon: Cpu, name: 'Digital Services', count: '1.5k+ projects', color: 'from-violet-500 to-purple-500', desc: 'Custom development, installations, and support.' },
    { icon: ShieldAlert, name: 'Digital Assets', count: '90+ products', color: 'from-slate-500 to-slate-400', desc: 'Domains, custom accounts, and unique digital creations.' }
  ];

  return (
    <div className="min-h-screen pt-24 pb-12 bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Explore All Categories</h1>
          <p className="text-slate-500 mt-2">Discover premium assets sorted by specific feature domains.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categoriesList.map((cat, i) => (
            <Link 
              to={`/products?category=${cat.name}`} 
              key={i} 
              className="glass-panel bg-white/70 backdrop-blur-md p-6 border border-slate-100 hover:border-primary/20 hover:scale-[1.01] transition-all duration-300 group flex items-start space-x-5"
            >
              <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${cat.color} p-[1px] shadow-lg flex-shrink-0`}>
                <div className="w-full h-full bg-card rounded-2xl flex items-center justify-center">
                  <cat.icon size={26} className="text-foreground" />
                </div>
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900 group-hover:text-primary transition-colors">{cat.name}</h3>
                <span className="inline-block text-xs font-semibold text-primary/80 bg-primary/5 px-2.5 py-0.5 rounded-full mt-1.5">{cat.count}</span>
                <p className="text-sm text-slate-500 mt-3 leading-relaxed">{cat.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
