import { Globe, Heart, Shield, Star, ArrowRight, BadgeCheck, Users, MapPin, CheckCircle, Flame } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect } from "react";

const FEATURES = [
  {
    icon: "🌍",
    title: "Global Connections",
    desc: "Meet real people from Tanzania, Kenya, UK, USA, Germany, and 60+ countries worldwide.",
  },
  {
    icon: "❤️",
    title: "Serious Relationships",
    desc: "Built for people seeking meaningful, long-term connections — not just casual encounters.",
  },
  {
    icon: "🔒",
    title: "Safe & Verified",
    desc: "Selfie-based profile verification, anti-scam protection, and 24/7 moderation.",
  },
  {
    icon: "⚡",
    title: "Smart Matching",
    desc: "Compatibility scoring based on interests, relationship goals, languages, and more.",
  },
  {
    icon: "💬",
    title: "Real-Time Chat",
    desc: "Message your matches instantly with read receipts, reactions, and rich media.",
  },
  {
    icon: "🌐",
    title: "Multilingual",
    desc: "Available in English, Swahili, and French — more languages coming soon.",
  },
];

const STATS = [
  { value: "60+", label: "Countries" },
  { value: "18+", label: "Age Minimum" },
  { value: "100%", label: "Real Profiles" },
  { value: "Free", label: "To Join" },
];

const STEPS = [
  { step: "1", title: "Create Your Profile", desc: "Register with your email, set up your profile with photos and bio." },
  { step: "2", title: "Discover People", desc: "Browse profiles from your country, Africa, or worldwide. Set your own discovery mode." },
  { step: "3", title: "Like & Match", desc: "Swipe right to like. When two people like each other, it's a match!" },
  { step: "4", title: "Start Chatting", desc: "Message your matches directly. No blurring, no paywalls for basic messaging." },
];

const TESTIMONIALS = [
  { name: "Amara N.", location: "🇹🇿 Tanzania", text: "I met my fiancé through Spark Dating. He was living in Germany but we connected over our shared love of music." },
  { name: "David K.", location: "🇬🇧 United Kingdom", text: "The global discovery feature is amazing. I found someone special from Kenya — we've been dating for 8 months." },
  { name: "Fatima O.", location: "🇳🇬 Nigeria", text: "Unlike other apps, people here are genuinely looking for serious relationships. Verified profiles make a big difference." },
];

export default function Landing() {
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    if (user) navigate("/");
  }, [user, navigate]);

  return (
    <div className="min-h-screen bg-white font-sans">
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-purple-700 via-pink-600 to-orange-400 overflow-hidden">
        {/* Decorative circles */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/4" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/4" />

        <nav className="relative z-10 flex items-center justify-between max-w-6xl mx-auto px-6 py-5">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
              <Flame size={20} className="text-white" />
            </div>
            <span className="text-white font-black text-xl">Spark Dating</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/login")}
              className="text-white/90 font-semibold text-sm hover:text-white transition-colors hidden sm:block"
            >
              Sign In
            </button>
            <button
              onClick={() => navigate("/register")}
              className="bg-white text-purple-700 font-bold text-sm px-5 py-2.5 rounded-full hover:bg-purple-50 transition-colors shadow-lg"
            >
              Join Free
            </button>
          </div>
        </nav>

        <div className="relative z-10 max-w-4xl mx-auto px-6 pt-12 pb-24 text-center">
          <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-4 py-2 mb-6">
            <Globe size={14} className="text-white" />
            <span className="text-white text-sm font-medium">Global · 60+ Countries · Free to Join</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-black text-white mb-6 leading-tight">
            Find Your Perfect<br/>
            <span className="text-yellow-300">Global Match</span>
          </h1>
          <p className="text-white/85 text-lg md:text-xl mb-8 max-w-2xl mx-auto leading-relaxed">
            Serious Relationships. Real People. Global Connections.<br/>
            Connect with amazing people from Tanzania, across Africa, and worldwide.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => navigate("/register")}
              className="bg-white text-purple-700 font-black text-base px-8 py-4 rounded-2xl hover:bg-purple-50 transition-colors shadow-xl flex items-center gap-2 justify-center"
            >
              Start for Free <ArrowRight size={18} />
            </button>
            <button
              onClick={() => navigate("/login")}
              className="bg-white/20 backdrop-blur-sm text-white font-bold text-base px-8 py-4 rounded-2xl hover:bg-white/30 transition-colors border border-white/30"
            >
              Sign In
            </button>
          </div>
          <p className="text-white/60 text-sm mt-4">18+ only · Real profiles · No fake matches</p>
        </div>

        {/* Stats bar */}
        <div className="relative z-10 bg-white/10 backdrop-blur-sm border-t border-white/20">
          <div className="max-w-4xl mx-auto px-6 py-4 grid grid-cols-4 gap-4">
            {STATS.map(({ value, label }) => (
              <div key={label} className="text-center">
                <p className="text-white font-black text-xl">{value}</p>
                <p className="text-white/70 text-xs">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-black text-gray-900 mb-3">Why Spark Dating?</h2>
            <p className="text-gray-500 text-lg max-w-xl mx-auto">Built for people who want real connections across borders.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(({ icon, title, desc }) => (
              <div key={title} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                <div className="text-3xl mb-4">{icon}</div>
                <h3 className="font-bold text-gray-900 text-base mb-2">{title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-black text-gray-900 mb-3">How It Works</h2>
            <p className="text-gray-500 text-lg">Simple, fast, and designed for real connections.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {STEPS.map(({ step, title, desc }) => (
              <div key={step} className="flex items-start gap-4 p-5 bg-gray-50 rounded-2xl border border-gray-100">
                <div className="w-10 h-10 gradient-brand rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                  <span className="text-white font-black text-sm">{step}</span>
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-sm mb-1">{title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-purple-50">
        <div className="max-w-4xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-black text-gray-900 mb-3">Real Success Stories</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map(({ name, location, text }) => (
              <div key={name} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <div className="flex gap-1 mb-3">
                  {[0,1,2,3,4].map((i) => <Star key={i} size={14} className="text-yellow-400 fill-yellow-400" />)}
                </div>
                <p className="text-gray-600 text-sm leading-relaxed mb-4">"{text}"</p>
                <div>
                  <p className="font-bold text-gray-900 text-sm">{name}</p>
                  <p className="text-gray-400 text-xs">{location}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Global reach */}
      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-black text-gray-900 mb-3">Truly Global</h2>
          <p className="text-gray-500 mb-8">Spark Dating connects people from every corner of the world.</p>
          <div className="flex flex-wrap gap-3 justify-center">
            {["🇹🇿 Tanzania","🇰🇪 Kenya","🇺🇬 Uganda","🇳🇬 Nigeria","🇬🇭 Ghana","🇿🇦 South Africa",
              "🇬🇧 UK","🇺🇸 USA","🇨🇦 Canada","🇩🇪 Germany","🇫🇷 France","🇦🇪 UAE",
              "🇮🇳 India","🇦🇺 Australia","🇧🇷 Brazil","🇸🇬 Singapore","+ 50 more"].map((c) => (
              <span key={c} className="bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-full text-sm text-gray-700 font-medium">
                {c}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Safety */}
      <section className="py-16 bg-green-50">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <Shield size={40} className="text-green-600 mx-auto mb-4" />
          <h2 className="text-2xl font-black text-gray-900 mb-3">Your Safety is Our Priority</h2>
          <p className="text-gray-600 text-sm leading-relaxed mb-6 max-w-xl mx-auto">
            Spark Dating takes safety seriously. Every profile is reviewable, scammers are removed quickly, and our verification system ensures real people.
          </p>
          <div className="grid grid-cols-3 gap-4">
            {[
              { icon: BadgeCheck, label: "Selfie Verification" },
              { icon: Shield, label: "Anti-Scam Protection" },
              { icon: Users, label: "24/7 Moderation" },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="bg-white rounded-xl p-3 shadow-sm border border-green-100">
                <Icon size={20} className="text-green-600 mx-auto mb-1" />
                <p className="text-xs font-medium text-gray-700">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-gradient-to-br from-purple-700 via-pink-600 to-orange-400 text-center">
        <div className="max-w-2xl mx-auto px-6">
          <h2 className="text-3xl md:text-4xl font-black text-white mb-4">Ready to Find Your Match?</h2>
          <p className="text-white/80 mb-8 text-lg">Join thousands of people worldwide looking for serious relationships on Spark Dating.</p>
          <button
            onClick={() => navigate("/register")}
            className="bg-white text-purple-700 font-black text-lg px-10 py-4 rounded-2xl hover:bg-purple-50 transition-colors shadow-xl"
          >
            🔥 Join Spark Dating — Free
          </button>
          <p className="text-white/60 text-sm mt-4">18+ only · No credit card required · Cancel anytime</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-10">
        <div className="max-w-5xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Flame size={18} className="text-purple-400" />
                <span className="text-white font-black">Spark Dating</span>
              </div>
              <p className="text-xs leading-relaxed">Serious Relationships. Real People. Global Connections.</p>
            </div>
            <div>
              <p className="text-white font-semibold text-sm mb-3">Company</p>
              <div className="space-y-2 text-xs">
                <a href="/about" className="block hover:text-white transition-colors">About Us</a>
                <a href="/safety" className="block hover:text-white transition-colors">Safety</a>
                <a href="/contact" className="block hover:text-white transition-colors">Contact</a>
              </div>
            </div>
            <div>
              <p className="text-white font-semibold text-sm mb-3">Legal</p>
              <div className="space-y-2 text-xs">
                <a href="/terms" className="block hover:text-white transition-colors">Terms of Service</a>
                <a href="/privacy" className="block hover:text-white transition-colors">Privacy Policy</a>
              </div>
            </div>
            <div>
              <p className="text-white font-semibold text-sm mb-3">Support</p>
              <div className="space-y-2 text-xs">
                <a href="/help" className="block hover:text-white transition-colors">Help Center</a>
                <a href="/safety" className="block hover:text-white transition-colors">Safety Tips</a>
              </div>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
            <p>© {new Date().getFullYear()} Spark Dating. All rights reserved.</p>
            <p>Built for global connections 🌍</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
