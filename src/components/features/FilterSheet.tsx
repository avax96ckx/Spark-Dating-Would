import { useState, useEffect } from "react";
import { X, SlidersHorizontal, Globe, MapPin } from "lucide-react";
import type { DiscoveryFilters } from "@/types";
import { COUNTRIES, RELATIONSHIP_GOALS, LANGUAGE_OPTIONS, INTEREST_OPTIONS } from "@/constants/countries";

interface FilterSheetProps {
  filters: DiscoveryFilters;
  onApply: (f: DiscoveryFilters) => void;
  onClose: () => void;
}

export default function FilterSheet({ filters, onApply, onClose }: FilterSheetProps) {
  const [local, setLocal] = useState<DiscoveryFilters>({ ...filters });

  const update = (key: keyof DiscoveryFilters, value: unknown) => {
    setLocal((prev) => ({ ...prev, [key]: value }));
  };

  const modeOptions = [
    { value: "nearby", label: "📍 Nearby", desc: "People close to you" },
    { value: "country", label: "🏠 My Country", desc: "Same country only" },
    { value: "africa", label: "🌍 Africa", desc: "Across Africa" },
    { value: "worldwide", label: "🌐 Worldwide", desc: "Global connections" },
  ] as const;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-white rounded-t-3xl shadow-2xl overflow-hidden" style={{ maxHeight: "88vh" }}>
        {/* Handle */}
        <div className="flex justify-center pt-3">
          <div className="w-10 h-1 bg-gray-200 rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={20} className="text-purple-600" />
            <h2 className="text-lg font-black text-gray-900">Filters</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        <div className="overflow-y-auto no-scrollbar pb-32" style={{ maxHeight: "calc(88vh - 140px)" }}>
          <div className="px-5 py-4 space-y-6">

            {/* Discovery Mode */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Globe size={16} className="text-purple-600" />
                <p className="text-sm font-bold text-gray-800">Discovery Mode</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {modeOptions.map((m) => (
                  <button
                    key={m.value}
                    onClick={() => update("discoveryMode", m.value)}
                    className={`flex flex-col items-start p-3 rounded-2xl border-2 text-left transition-all ${
                      local.discoveryMode === m.value
                        ? "border-purple-500 bg-purple-50"
                        : "border-gray-100 bg-white hover:border-gray-200"
                    }`}
                  >
                    <span className="text-sm font-bold text-gray-800 mb-0.5">{m.label}</span>
                    <span className="text-xs text-gray-400">{m.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Country (when mode is country/worldwide) */}
            {(local.discoveryMode === "country" || local.discoveryMode === "worldwide") && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <MapPin size={16} className="text-purple-600" />
                  <p className="text-sm font-bold text-gray-800">Country</p>
                </div>
                <select
                  value={local.country}
                  onChange={(e) => update("country", e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 rounded-2xl text-sm text-gray-800 outline-none border-2 border-transparent focus:border-purple-400 transition-colors"
                >
                  <option value="">All Countries</option>
                  {Object.entries(
                    COUNTRIES.reduce<Record<string, typeof COUNTRIES>>((acc, c) => {
                      if (!acc[c.region]) acc[c.region] = [];
                      acc[c.region].push(c);
                      return acc;
                    }, {})
                  ).map(([region, countries]) => (
                    <optgroup key={region} label={region}>
                      {countries.map((c) => (
                        <option key={c.code} value={c.code}>{c.flag} {c.name}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            )}

            {/* Age Range */}
            <div>
              <p className="text-sm font-bold text-gray-800 mb-3">
                Age Range: <span className="text-purple-600">{local.ageMin} – {local.ageMax}</span>
              </p>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <p className="text-xs text-gray-400 mb-1">Min age</p>
                  <input
                    type="range"
                    min={18} max={local.ageMax - 1} value={local.ageMin}
                    onChange={(e) => update("ageMin", Number(e.target.value))}
                    className="w-full accent-purple-600"
                  />
                  <p className="text-xs text-center text-gray-500 mt-1">{local.ageMin}</p>
                </div>
                <div className="flex-1">
                  <p className="text-xs text-gray-400 mb-1">Max age</p>
                  <input
                    type="range"
                    min={local.ageMin + 1} max={99} value={local.ageMax}
                    onChange={(e) => update("ageMax", Number(e.target.value))}
                    className="w-full accent-purple-600"
                  />
                  <p className="text-xs text-center text-gray-500 mt-1">{local.ageMax}</p>
                </div>
              </div>
            </div>

            {/* Gender */}
            <div>
              <p className="text-sm font-bold text-gray-800 mb-3">Show me</p>
              <div className="flex gap-2">
                {[
                  { value: "everyone", label: "Everyone" },
                  { value: "women", label: "Women" },
                  { value: "men", label: "Men" },
                ].map((g) => (
                  <button
                    key={g.value}
                    onClick={() => update("gender", g.value)}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-semibold border-2 transition-all ${
                      local.gender === g.value
                        ? "border-purple-500 gradient-brand text-white"
                        : "border-gray-100 text-gray-600 bg-white hover:border-gray-200"
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Relationship Goal */}
            <div>
              <p className="text-sm font-bold text-gray-800 mb-3">Relationship Goal</p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => update("relationshipGoal", "")}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border-2 transition-all ${
                    !local.relationshipGoal
                      ? "border-purple-500 gradient-brand text-white"
                      : "border-gray-100 text-gray-600 bg-white"
                  }`}
                >
                  Any
                </button>
                {RELATIONSHIP_GOALS.map((g) => (
                  <button
                    key={g}
                    onClick={() => update("relationshipGoal", local.relationshipGoal === g ? "" : g)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border-2 transition-all ${
                      local.relationshipGoal === g
                        ? "border-purple-500 gradient-brand text-white"
                        : "border-gray-100 text-gray-600 bg-white"
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            {/* Language Filter */}
            <div>
              <p className="text-sm font-bold text-gray-800 mb-3">Language</p>
              <select
                value={local.language || ""}
                onChange={(e) => update("language", e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 rounded-2xl text-sm text-gray-800 outline-none border-2 border-transparent focus:border-purple-400 transition-colors"
              >
                <option value="">Any Language</option>
                {LANGUAGE_OPTIONS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>

            {/* Verified Only */}
            <div className="flex items-center justify-between bg-blue-50 rounded-2xl p-4 border border-blue-100">
              <div>
                <p className="text-sm font-bold text-blue-800">Verified Profiles Only</p>
                <p className="text-xs text-blue-500 mt-0.5">Show only blue-badge verified users</p>
              </div>
              <button
                onClick={() => update("verifiedOnly", !local.verifiedOnly)}
                className={`w-12 h-6 rounded-full relative transition-all duration-200 ${local.verifiedOnly ? "gradient-brand" : "bg-gray-200"}`}
              >
                <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${local.verifiedOnly ? "left-6" : "left-0.5"}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Apply button */}
        <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-5 py-4 pb-8">
          <div className="flex gap-3">
            <button
              onClick={() => {
                const reset = {
                  ageMin: 18, ageMax: 60, distance: 10000, country: "",
                  discoveryMode: "worldwide" as const, gender: "everyone",
                  relationshipGoal: "", verifiedOnly: false, language: "",
                };
                setLocal(reset);
              }}
              className="px-5 py-3.5 border-2 border-gray-200 text-gray-600 font-semibold rounded-2xl text-sm hover:bg-gray-50 transition-colors"
            >
              Reset
            </button>
            <button
              onClick={() => onApply(local)}
              className="flex-1 gradient-brand text-white font-bold py-3.5 rounded-2xl shadow-md hover:opacity-90 transition-opacity text-sm"
            >
              Apply Filters
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
