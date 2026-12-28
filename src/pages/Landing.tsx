import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { ArrowRight, BadgeCheck, Check, Compass, Globe2, Heart, HeartHandshake, LockKeyhole, MessageCircle, ShieldCheck, Sparkles, Star, Users, Zap } from "lucide-react";

const people = [
  { name: "Amina", age: 25, city: "Dar es Salaam, Tanzania", image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=900&q=85", flag: "🇹🇿", online: true },
  { name: "Daniel", age: 28, city: "Nairobi, Kenya", image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=900&q=85", flag: "🇰🇪", online: true },
  { name: "Sofia", age: 26, city: "London, United Kingdom", image: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=900&q=85", flag: "🇬🇧", online: false },
];

const features = [
  { icon: Compass, title: "Discover your spark", text: "Meet people who share your interests, values and relationship goals." },
  { icon: Globe2, title: "Local or worldwide", text: "Start close to home or open your world to new cultures and connections." },
  { icon: HeartHandshake, title: "Mutual connections", text: "A match begins when interest is shared. You decide what happens next." },
  { icon: MessageCircle, title: "Conversations that flow", text: "Get to know your matches with simple, private in-app messaging." },
  { icon: ShieldCheck, title: "Safety comes first", text: "Block, report and manage your privacy with tools designed for adults." },
  { icon: Star, title: "Make your profile shine", text: "Share your personality with photos, interests and a profile that feels like you." },
];

function Brand() {
  return <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#ff4458] to-[#fd267d] shadow-lg shadow-rose-500/20"><Heart size={21} fill="white" className="text-white" /></span>;
}

export default function Landing() {
  const navigate = useNavigate();
  const { user } = useAuth();
  useEffect(() => { if (user) navigate("/", { replace: true }); }, [user, navigate]);

  return (
    <main className="min-h-screen overflow-hidden bg-[#fffdfd] text-[#20232b]">
      <header className="sticky top-0 z-40 border-b border-rose-100/70 bg-white/85 backdrop-blur-xl">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <a href="#home" className="flex items-center gap-3"><Brand /><span><b className="block text-base font-black tracking-tight">Spark Dating</b><small className="block text-[9px] font-bold uppercase tracking-[.22em] text-slate-400">WORLDWIDE CONNECTIONS</small></span></a>
          <div className="hidden items-center gap-8 md:flex"><a href="#discover" className="text-sm font-semibold text-slate-600 hover:text-rose-500">Discover</a><a href="#features" className="text-sm font-semibold text-slate-600 hover:text-rose-500">Why Spark</a><a href="#safety" className="text-sm font-semibold text-slate-600 hover:text-rose-500">Safety</a></div>
          <div className="flex items-center gap-2"><button onClick={() => navigate("/login")} className="rounded-full px-3 py-2 text-sm font-bold text-slate-700 hover:bg-rose-50">Log in</button><button onClick={() => navigate("/register")} className="rounded-full bg-gradient-to-r from-[#ff4458] to-[#fd267d] px-5 py-2.5 text-sm font-extrabold text-white shadow-lg shadow-rose-500/20 transition hover:-translate-y-0.5">Join Spark <ArrowRight size={15} className="ml-1 inline" /></button></div>
        </nav>
      </header>

      <section id="home" className="relative isolate min-h-[680px] overflow-hidden bg-slate-950">
        <img src="https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?w=2200&q=90" alt="A couple enjoying a warm sunset together" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#160d18]/95 via-[#21101d]/75 to-[#21101d]/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#160d18]/65 via-transparent to-black/10" />
        <div className="relative mx-auto grid min-h-[680px] max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[1.05fr_.95fr] lg:px-10">
          <div className="max-w-2xl text-white">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white/90 backdrop-blur"><Sparkles size={15} className="text-rose-300" /> REAL PEOPLE · REAL CONNECTIONS</div>
            <h1 className="text-5xl font-black leading-[1.02] tracking-[-.045em] sm:text-6xl lg:text-[4.6rem]">Find your global <span className="bg-gradient-to-r from-[#ff9b8f] via-[#ff6687] to-[#ffb36b] bg-clip-text text-transparent">spark.</span><br />Connect worldwide.</h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-white/75 sm:text-lg">Your next meaningful connection could be just around the corner — or across the world. Meet, match and start something genuine.</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row"><button onClick={() => navigate("/register")} className="rounded-2xl bg-gradient-to-r from-[#ff4458] to-[#fd267d] px-7 py-4 text-base font-extrabold text-white shadow-xl shadow-rose-950/30 transition hover:-translate-y-1">Create Account <ArrowRight size={18} className="ml-2 inline" /></button><button onClick={() => navigate("/login")} className="rounded-2xl border border-white/30 bg-white/10 px-7 py-4 text-base font-bold text-white backdrop-blur hover:bg-white/20">I already have an account</button></div>
            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-3 text-xs font-semibold text-white/70"><span className="flex items-center gap-2"><Check size={15} className="text-emerald-300" /> Adults 18+ only</span><span className="flex items-center gap-2"><Check size={15} className="text-emerald-300" /> Free to get started</span><span className="flex items-center gap-2"><Check size={15} className="text-emerald-300" /> Your privacy matters</span></div>
          </div>
          <div id="discover" className="relative mx-auto hidden w-full max-w-[470px] lg:block">
            <div className="absolute -inset-8 rounded-[3rem] bg-rose-500/20 blur-3xl" />
            <div className="relative rounded-[2.2rem] border border-white/20 bg-white/10 p-4 shadow-2xl backdrop-blur-xl">
              <div className="mb-4 flex items-center justify-between px-1 text-white"><div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-emerald-400" /><span className="text-sm font-bold">Discover people</span></div><span className="rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold">WORLDWIDE</span></div>
              <div className="relative h-[440px] overflow-hidden rounded-[1.7rem]">
                <img src={people[0].image} alt="Example Spark member profile" className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/10" />
                <div className="absolute left-4 right-4 top-4 flex gap-1">{[0,1,2,3].map(i => <span key={i} className="h-1 flex-1 rounded-full bg-white/80" />)}</div>
                <div className="absolute bottom-5 left-5 right-5 text-white"><div className="flex items-center gap-2"><h3 className="text-3xl font-black">Amina, 25</h3><BadgeCheck size={22} className="text-sky-300" /></div><p className="mt-1 text-sm text-white/85">📍 Dar es Salaam, Tanzania · 5 km away</p><p className="mt-3 text-sm text-white/90">Travel, music, good food and meaningful conversations.</p><div className="mt-4 flex gap-2"><span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">Travel</span><span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">Music</span><span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">Foodie</span></div></div>
              </div>
              <div className="flex items-center justify-center gap-5 py-4"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-rose-500 shadow-lg"><span className="text-2xl">×</span></span><span className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#ff4458] to-[#fd267d] text-white shadow-xl"><Heart size={25} fill="white" /></span><span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-blue-500 shadow-lg"><Zap size={20} /></span></div>
            </div>
            <div className="absolute -left-10 top-24 rounded-2xl border border-white/30 bg-white/95 px-4 py-3 shadow-xl"><p className="text-xs font-extrabold text-slate-900">✨ It’s a match!</p><p className="mt-0.5 text-[10px] text-slate-500">A new connection starts</p></div>
            <div className="absolute -right-8 bottom-24 rounded-2xl border border-white/30 bg-white/95 px-4 py-3 shadow-xl"><p className="text-xs font-extrabold text-slate-900">🌍 Meet worldwide</p><p className="mt-0.5 text-[10px] text-slate-500">Your world, your choice</p></div>
          </div>
        </div>
      </section>

      <section className="border-b border-rose-100 bg-white"><div className="mx-auto grid max-w-6xl grid-cols-2 gap-5 px-5 py-7 sm:grid-cols-4 sm:px-8">{[{icon:Users,title:"Real connections",sub:"Get to know people"},{icon:Globe2,title:"Around the world",sub:"Local and global"},{icon:Heart,title:"Mutual matches",sub:"Interest goes both ways"},{icon:ShieldCheck,title:"Safer dating",sub:"Tools to stay in control"}].map(({icon:Icon,title,sub})=><div key={title} className="flex items-center gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-[#f04468]"><Icon size={20}/></span><span><b className="block text-sm font-extrabold text-slate-800">{title}</b><small className="text-xs text-slate-500">{sub}</small></span></div>)}</div></section>

      <section id="features" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28"><div className="mx-auto mb-12 max-w-2xl text-center"><span className="text-xs font-black uppercase tracking-[.22em] text-[#f04468]">A better way to connect</span><h2 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-5xl">Your kind of connection <span className="text-[#f04468]">starts here.</span></h2><p className="mt-5 text-base leading-7 text-slate-500">Thoughtful discovery, genuine conversations and the freedom to meet people near you or anywhere in the world.</p></div><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{features.map(({icon:Icon,title,text},i)=><article key={title} className="group rounded-[1.7rem] border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-rose-200 hover:shadow-xl hover:shadow-rose-900/5"><span className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#ff4458] to-[#fd267d] text-white shadow-lg shadow-rose-500/20"><Icon size={25}/></span><h3 className="text-lg font-extrabold text-slate-900">{title}</h3><p className="mt-3 text-sm leading-7 text-slate-500">{text}</p></article>)}</div></section>

      <section className="bg-[#fff4f3] py-20"><div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[.8fr_1.2fr] lg:items-center"><div><span className="text-xs font-black uppercase tracking-[.2em] text-[#f04468]">Simple by design</span><h2 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-5xl">From hello to something real.</h2><p className="mt-5 text-base leading-7 text-slate-600">Create a profile that feels like you, discover people with shared interests, and let a mutual connection grow at your own pace.</p><button onClick={() => navigate("/register")} className="mt-8 rounded-xl bg-gradient-to-r from-[#ff4458] to-[#fd267d] px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-rose-500/20">Get started <ArrowRight size={16} className="ml-2 inline"/></button></div><div className="grid gap-4 sm:grid-cols-2">{[{n:"01",t:"Create your profile",d:"Add your photos, interests and a little about yourself."},{n:"02",t:"Explore your world",d:"Swipe, browse nearby or discover people globally."},{n:"03",t:"Find a mutual spark",d:"When you both like each other, it’s a match."},{n:"04",t:"Start talking",d:"Say hello and see where a good conversation leads."}].map(s=><div key={s.n} className="rounded-3xl border border-rose-100 bg-white p-6 shadow-sm"><span className="text-sm font-black tracking-widest text-[#f04468]">{s.n}</span><h3 className="mt-4 font-extrabold text-slate-900">{s.t}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{s.d}</p></div>)}</div></div></section>

      <section id="safety" className="mx-auto max-w-7xl px-5 py-20 sm:px-8"><div className="relative overflow-hidden rounded-[2rem] bg-[#17151b] px-7 py-12 text-white sm:px-12 lg:px-16"><div className="absolute -right-20 -top-24 h-80 w-80 rounded-full bg-rose-500/20 blur-3xl"/><div className="relative grid gap-10 lg:grid-cols-[1fr_.8fr] lg:items-center"><div><span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-rose-200"><ShieldCheck size={14}/> Your comfort matters</span><h2 className="mt-5 text-3xl font-black sm:text-4xl">Connection should feel <span className="text-rose-300">good and safe.</span></h2><p className="mt-4 max-w-xl text-sm leading-7 text-white/65">Keep personal details private, take time to build trust, meet in public places for first meetings, and use block or report tools whenever you need them.</p><button onClick={() => navigate("/safety")} className="mt-7 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-slate-900 hover:bg-rose-50">Visit Safety Center <ArrowRight size={15} className="ml-2 inline"/></button></div><div className="grid gap-3 sm:grid-cols-2">{[{icon:LockKeyhole,t:"Protect your privacy",d:"Share details thoughtfully."},{icon:ShieldCheck,t:"Block and report",d:"Take action when needed."},{icon:BadgeCheck,t:"Be authentic",d:"Use accurate photos."},{icon:HeartHandshake,t:"Respect boundaries",d:"Every connection is mutual."}].map(({icon:Icon,t,d})=><div key={t} className="rounded-2xl border border-white/10 bg-white/[.06] p-4"><Icon size={21} className="text-rose-300"/><h3 className="mt-3 text-sm font-extrabold">{t}</h3><p className="mt-1 text-xs text-white/50">{d}</p></div>)}</div></div></div></section>

      <section className="px-5 pb-20 sm:px-8"><div className="mx-auto max-w-6xl rounded-[2rem] bg-gradient-to-r from-[#ff4458] to-[#fd267d] px-6 py-14 text-center shadow-2xl shadow-rose-500/20 sm:px-12"><span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-xs font-bold text-white ring-1 ring-white/20"><Sparkles size={14}/> Your next chapter starts here</span><h2 className="mx-auto mt-5 max-w-3xl text-3xl font-black text-white sm:text-5xl">Ready to find your global spark?</h2><p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-white/85 sm:text-base">Join Spark Dating World and make room for a connection worth knowing.</p><button onClick={() => navigate("/register")} className="mt-8 rounded-2xl bg-white px-8 py-4 text-sm font-black text-[#e83b62] shadow-xl hover:-translate-y-1">Create your account <ArrowRight size={17} className="ml-2 inline"/></button><p className="mt-4 text-xs text-white/70">For adults aged 18 and over.</p></div></section>
      <footer className="border-t border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-9 sm:px-8 md:flex-row md:items-center md:justify-between"><a href="#home" className="flex items-center gap-3"><Brand/><span><b className="block text-sm text-slate-900">Spark Dating World</b><small className="text-xs text-slate-500">Find your global spark.</small></span></a><div className="flex flex-wrap gap-5 text-sm font-semibold text-slate-500"><a href="#features">Features</a><a href="#safety">Safety</a><button onClick={() => navigate("/login")}>Log in</button></div><p className="text-xs text-slate-400">© {new Date().getFullYear()} Spark Dating World · Adults 18+.</p></div></footer>
    </main>
  );
}
