import React, { useState } from 'react';
import {
  Sun,
  Snowflake,
  Sparkles,
  Award,
  ShieldCheck,
  Copy,
  Dna,
} from 'lucide-react';
import type { BiomarkerTelemetry, CryptographicBadge } from '../types';
import { api } from '../services/api';
import { sounds } from '../utils/audio';

interface PillarBiomarkersProps {
  biomarkers: BiomarkerTelemetry | null;
  onRefresh: () => void;
  soundEnabled: boolean;
}

export const PillarBiomarkers: React.FC<PillarBiomarkersProps> = ({
  biomarkers,
  onRefresh,
  soundEnabled,
}) => {
  const [selectedBadge, setSelectedBadge] = useState<CryptographicBadge | null>(null);
  const [copiedHash, setCopiedHash] = useState(false);

  const handleProtocolAction = async (actionType: string, value: number, label: string) => {
    try {
      await api.logBiomarkerAction(actionType, value);
      if (soundEnabled) sounds.playCoinChime();
      alert(`⚡ Protocol Executed: "${label}" logged. Biomarkers re-calibrated.`);
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  const bpi = biomarkers?.bpiOverall ?? 85;
  const dopamine = biomarkers?.dopamineIndex ?? 82;
  const testosterone = biomarkers?.testosteroneIndex ?? 88;
  const cortisol = biomarkers?.cortisolIndex ?? 22;
  const focus = biomarkers?.focusCapacityScore ?? 90;

  const chronoAge = biomarkers?.chronologicalAge ?? 25.0;
  const bioAge = biomarkers?.biologicalAge ?? 22.2;
  const longevityDelta = biomarkers?.longevityDeltaYears ?? 2.8;
  const projectedLifespan = biomarkers?.projectedLifespanYears ?? 88.5;

  const badges = biomarkers?.badges ?? [];

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl glass-panel-glow-cyan p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="rounded-md bg-purple-500/20 px-2.5 py-0.5 font-mono text-xs font-bold text-purple-300 border border-purple-500/40">
                PILLAR V
              </span>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white uppercase font-mono">
                Self-Actualization Matrix & Biomarker Core
              </h2>
            </div>
            <p className="mt-1 text-sm text-slate-300 max-w-2xl">
              Real-time endocrine synthesis, longevity vector calculations, and cryptographic proof-of-execution badges.
            </p>
          </div>

          {/* BPI Main Radial Card */}
          <div className="flex items-center space-x-4 rounded-xl bg-purple-950/40 border border-purple-500/40 p-4 shrink-0 shadow-lg shadow-purple-500/10">
            <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-tr from-purple-500 to-cyan-400 p-0.5">
              <div className="flex h-full w-full items-center justify-center rounded-full bg-[#0c1222]">
                <span className="text-xl font-black font-mono text-white">{bpi}</span>
              </div>
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase text-purple-300 font-bold">Biomarker Power Index</div>
              <div className="text-xs text-slate-300 font-mono">Overall Telemetry Score</div>
            </div>
          </div>
        </div>
      </div>

      {/* Longevity Vector Matrix */}
      <div className="glass-panel rounded-2xl p-6 border border-white/10 space-y-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center space-x-2">
            <Dna className="h-5 w-5 text-cyan-400" />
            <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-white">
              The Longevity Vector & Epigenetic Telemetry
            </h3>
          </div>
          <span className="rounded bg-emerald-500/20 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-300 border border-emerald-500/30">
            Epigenetic Advantage Active
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-center font-mono">
          <div className="rounded-xl bg-black/40 p-4 border border-white/5 space-y-1">
            <div className="text-[10px] text-slate-400 uppercase">Chronological Age</div>
            <div className="text-2xl font-black text-slate-300">{chronoAge} yrs</div>
          </div>

          <div className="rounded-xl bg-emerald-950/30 p-4 border border-emerald-500/30 space-y-1">
            <div className="text-[10px] text-emerald-400 uppercase font-bold">Biological Age</div>
            <div className="text-2xl font-black text-emerald-300">{bioAge} yrs</div>
          </div>

          <div className="rounded-xl bg-cyan-950/30 p-4 border border-cyan-500/30 space-y-1">
            <div className="text-[10px] text-cyan-400 uppercase font-bold">Biological Advantage</div>
            <div className="text-2xl font-black text-cyan-300">+{longevityDelta} yrs</div>
          </div>

          <div className="rounded-xl bg-purple-950/30 p-4 border border-purple-500/30 space-y-1">
            <div className="text-[10px] text-purple-400 uppercase font-bold">Projected Lifespan</div>
            <div className="text-2xl font-black text-purple-300">{projectedLifespan} yrs</div>
          </div>
        </div>
      </div>

      {/* 4-Pillar Endocrine Sub-Indices */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Dopamine */}
        <div className="glass-panel rounded-2xl p-5 border border-white/10 space-y-2">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-slate-400">DOPAMINE DENSITY</span>
            <span className="text-amber-400 font-bold">{dopamine}/100</span>
          </div>
          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full" style={{ width: `${dopamine}%` }} />
          </div>
          <p className="text-[10px] font-mono text-slate-400">Baseline reset via staking mechanics</p>
        </div>

        {/* Testosterone */}
        <div className="glass-panel rounded-2xl p-5 border border-white/10 space-y-2">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-slate-400">TESTOSTERONE INDEX</span>
            <span className="text-cyan-400 font-bold">{testosterone}/100</span>
          </div>
          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-cyan-500 to-indigo-500 rounded-full" style={{ width: `${testosterone}%` }} />
          </div>
          <p className="text-[10px] font-mono text-slate-400">Fueled by PPL tonnage & micronutrients</p>
        </div>

        {/* Cortisol */}
        <div className="glass-panel rounded-2xl p-5 border border-white/10 space-y-2">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-slate-400">CORTISOL (STRESS)</span>
            <span className="text-emerald-400 font-bold">{cortisol}/100 (Optimal)</span>
          </div>
          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full" style={{ width: `${100 - cortisol}%` }} />
          </div>
          <p className="text-[10px] font-mono text-slate-400">Suppressed by cold plunge & sunlight</p>
        </div>

        {/* Focus */}
        <div className="glass-panel rounded-2xl p-5 border border-white/10 space-y-2">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-slate-400">FOCUS CAPACITY</span>
            <span className="text-purple-400 font-bold">{focus}/100</span>
          </div>
          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full" style={{ width: `${focus}%` }} />
          </div>
          <p className="text-[10px] font-mono text-slate-400">Unbroken flow state execution</p>
        </div>
      </div>

      {/* Daily Stoic Protocol Quick Action Triggers */}
      <div className="glass-panel rounded-2xl p-6 border border-white/10 space-y-4">
        <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-white">
          Daily Stoic Protocol Calibration Triggers
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            onClick={() => handleProtocolAction('sunlight', 20, 'Direct Morning Sunlight')}
            className="flex items-center space-x-3 rounded-xl border border-amber-500/30 bg-amber-950/20 hover:bg-amber-950/40 p-4 transition-all cursor-pointer text-left"
          >
            <Sun className="h-6 w-6 text-amber-400 shrink-0" />
            <div>
              <div className="font-mono text-xs font-bold text-white">+20m Morning Sunlight</div>
              <div className="font-mono text-[10px] text-amber-300/80">+Testosterone, -Cortisol</div>
            </div>
          </button>

          <button
            onClick={() => handleProtocolAction('deep_work', 45, 'Zen Monk Flow Session')}
            className="flex items-center space-x-3 rounded-xl border border-cyan-500/30 bg-cyan-950/20 hover:bg-cyan-950/40 p-4 transition-all cursor-pointer text-left"
          >
            <Sparkles className="h-6 w-6 text-cyan-400 shrink-0" />
            <div>
              <div className="font-mono text-xs font-bold text-white">+45m Monk Deep Work</div>
              <div className="font-mono text-[10px] text-cyan-300/80">+Focus Capacity Score</div>
            </div>
          </button>

          <button
            onClick={() => handleProtocolAction('meditation_or_plunge', 5, 'Ice Plunge & Breathwork')}
            className="flex items-center space-x-3 rounded-xl border border-purple-500/30 bg-purple-950/20 hover:bg-purple-950/40 p-4 transition-all cursor-pointer text-left"
          >
            <Snowflake className="h-6 w-6 text-purple-400 shrink-0" />
            <div>
              <div className="font-mono text-xs font-bold text-white">+3m Ice Plunge / Plunge</div>
              <div className="font-mono text-[10px] text-purple-300/80">+Dopamine, -Cortisol</div>
            </div>
          </button>
        </div>
      </div>

      {/* Cryptographic Badges Showcase */}
      <div className="glass-panel rounded-2xl p-6 border border-white/10 space-y-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center space-x-2">
            <Award className="h-5 w-5 text-purple-400" />
            <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-white">
              Cryptographic Proof-of-Execution Badges
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-400">
            Immutable SHA-256 telemetry proof
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {badges.map((badge) => {
            const isUnlocked = !!badge.unlockedAt;
            return (
              <div
                key={badge.id}
                onClick={() => setSelectedBadge(badge)}
                className={`relative rounded-2xl border p-5 transition-all cursor-pointer space-y-3 ${
                  isUnlocked
                    ? badge.tier === 'obsidian'
                      ? 'border-purple-500/50 bg-purple-950/20 hover:border-purple-400 shadow-lg shadow-purple-500/10'
                      : badge.tier === 'diamond'
                      ? 'border-cyan-500/50 bg-cyan-950/20 hover:border-cyan-400 shadow-lg shadow-cyan-500/10'
                      : 'border-amber-500/50 bg-amber-950/20 hover:border-amber-400 shadow-lg shadow-amber-500/10'
                    : 'border-white/5 bg-black/40 opacity-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                      badge.tier === 'obsidian'
                        ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                        : badge.tier === 'diamond'
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    }`}
                  >
                    {badge.tier} Tier
                  </span>

                  {isUnlocked && (
                    <span className="flex items-center space-x-1 text-[10px] font-mono text-emerald-400 font-bold">
                      <ShieldCheck className="h-3 w-3" />
                      <span>Verified</span>
                    </span>
                  )}
                </div>

                <div>
                  <h4 className="font-mono text-sm font-black text-white">{badge.name}</h4>
                  <p className="text-xs text-slate-300 mt-1 font-mono leading-relaxed">
                    {badge.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <span className="truncate max-w-[150px]">{badge.verificationHash}</span>
                  <span className="text-cyan-400">View Proof →</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Badge Proof Modal */}
      {selectedBadge && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl border border-purple-500/40 bg-[#0c1222] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-mono text-sm font-bold uppercase text-white">
                Cryptographic Badge Telemetry
              </h3>
              <button onClick={() => setSelectedBadge(null)} className="text-slate-400 hover:text-white cursor-pointer">
                ✕
              </button>
            </div>

            <div className="space-y-3 font-mono text-xs">
              <div>
                <div className="text-slate-400">Badge Title</div>
                <div className="font-bold text-white text-base">{selectedBadge.name}</div>
              </div>

              <div>
                <div className="text-slate-400">Tier & Category</div>
                <div className="text-purple-300 uppercase">{selectedBadge.tier} • {selectedBadge.category}</div>
              </div>

              <div>
                <div className="text-slate-400">Verification Hash (SHA-256 Proof)</div>
                <div className="flex items-center space-x-2 rounded-lg bg-black/60 p-2.5 text-cyan-300 border border-white/10 break-all text-[11px]">
                  <span>{selectedBadge.verificationHash}</span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(selectedBadge.verificationHash);
                      setCopiedHash(true);
                      setTimeout(() => setCopiedHash(false), 2000);
                    }}
                    className="p-1 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                </div>
                {copiedHash && <span className="text-[10px] text-emerald-400">Hash copied to clipboard!</span>}
              </div>
            </div>

            <button
              onClick={() => setSelectedBadge(null)}
              className="w-full rounded-xl bg-purple-600/30 hover:bg-purple-600/50 border border-purple-500/40 py-2.5 font-mono text-xs font-bold text-white uppercase cursor-pointer"
            >
              Close Verification
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
