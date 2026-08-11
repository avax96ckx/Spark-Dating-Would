import { Shield, Heart, AlertTriangle, ChevronRight, Phone, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

const SAFETY_TIPS = [
  {
    icon: "🚨",
    title: "Never Send Money",
    desc: "No matter how genuine someone seems, never send money to someone you met online. Romance scammers often build trust over weeks before making financial requests.",
  },
  {
    icon: "📍",
    title: "Meet in Public First",
    desc: "For first meetings, always choose public places — cafes, restaurants, malls. Tell a friend or family member where you're going and who you're meeting.",
  },
  {
    icon: "🔒",
    title: "Protect Personal Information",
    desc: "Don't share your home address, workplace, financial details, or government ID with someone you just met online. Take time to build trust.",
  },
  {
    icon: "📸",
    title: "Reverse Image Search Profiles",
    desc: "If something feels off about a profile photo, do a reverse Google image search. Scammers often use stolen photos of attractive people.",
  },
  {
    icon: "⚠️",
    title: "Red Flags to Watch",
    desc: "Be cautious of: asking to move off-app quickly, claiming to be overseas, love-bombing early on, avoiding video calls, or asking for financial help.",
  },
  {
    icon: "🛡️",
    title: "Use the Block & Report",
    desc: "If someone makes you uncomfortable, use Spark's Block and Report features immediately. You protect yourself and help keep the community safe.",
  },
  {
    icon: "💬",
    title: "Trust Your Instincts",
    desc: "If something feels wrong, it probably is. You have every right to stop communicating with someone who makes you feel uncomfortable.",
  },
  {
    icon: "🆔",
    title: "Verify Before Meeting",
    desc: "Before meeting someone in person, consider a video call first. It's a simple way to confirm they are who they say they are.",
  },
];

export default function Safety() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-white font-sans">
      {/* Header */}
      <header className="bg-gradient-to-br from-purple-700 to-pink-600 px-6 py-12 text-white text-center">
        <button onClick={() => navigate(-1)} className="absolute left-4 top-4 p-2 hover:bg-white/20 rounded-full transition-colors">
          <ArrowLeft size={20} className="text-white" />
        </button>
        <Shield size={48} className="mx-auto mb-4 text-white" />
        <h1 className="text-3xl font-black mb-2">Safety Center</h1>
        <p className="text-white/80 max-w-md mx-auto text-sm leading-relaxed">
          Your safety is our top priority. Read these guidelines to stay safe on Spark Dating.
        </p>
      </header>

      <div className="max-w-3xl mx-auto px-6 py-12">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 mb-8 flex items-start gap-4">
          <AlertTriangle size={24} className="text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-red-800 text-base mb-1">Emergency Safety</p>
            <p className="text-red-600 text-sm leading-relaxed">
              If you are in immediate danger, call your local emergency services immediately.
              If you suspect a scam or fraud, report it to your local police and contact us.
            </p>
          </div>
        </div>

        <div className="space-y-4 mb-10">
          {SAFETY_TIPS.map(({ icon, title, desc }) => (
            <div key={title} className="bg-gray-50 rounded-2xl p-5 border border-gray-100">
              <div className="flex items-start gap-4">
                <span className="text-3xl flex-shrink-0">{icon}</span>
                <div>
                  <h3 className="font-bold text-gray-900 text-base mb-1">{title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-purple-50 rounded-2xl p-6 text-center border border-purple-100 mb-8">
          <Heart size={32} className="text-purple-600 mx-auto mb-3" />
          <h3 className="font-bold text-gray-900 text-lg mb-2">Report Suspicious Activity</h3>
          <p className="text-gray-500 text-sm mb-4">
            See something suspicious? Use the Report button on any profile or message.
            Your reports help keep Spark Dating safe for everyone.
          </p>
          <a href="/" className="gradient-brand text-white font-semibold px-6 py-3 rounded-xl text-sm hover:opacity-90 transition-opacity inline-block">
            Return to App
          </a>
        </div>

        <div className="text-center">
          <p className="text-gray-400 text-sm">Need help? Contact us at safety@sparkdating.app</p>
        </div>
      </div>
    </div>
  );
}
