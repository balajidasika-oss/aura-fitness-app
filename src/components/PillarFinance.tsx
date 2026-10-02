import React, { useState } from 'react';
import {
  Wallet,
  Clock,
  TrendingUp,
  AlertTriangle,
  Plus,
  Unlock,
  CheckCircle2,
  Trash2
} from 'lucide-react';
import type { FinancialCockpitResponse, ImpulseVaultItem } from '../types';
import { api } from '../services/api';
import { sounds } from '../utils/audio';
import { getErrorMessage } from '../utils/errors';

interface PillarFinanceProps {
  finance: FinancialCockpitResponse | null;
  onRefresh: () => void;
  soundEnabled: boolean;
}

export const PillarFinance: React.FC<PillarFinanceProps> = ({
  finance,
  onRefresh,
  soundEnabled,
}) => {
  const [itemName, setItemName] = useState('');
  const [itemCost, setItemCost] = useState<number>(150);
  const [submitting, setSubmitting] = useState(false);

  const handleQuarantineItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;

    try {
      setSubmitting(true);
      await api.quarantineImpulseItem({
        name: itemName.trim(),
        cost: itemCost,
        quarantineHours: 48,
      });

      if (soundEnabled) sounds.playStakeDeploy();
      setItemName('');
      onRefresh();
    } catch (err) {
      console.error('Failed to quarantine item:', err);
      alert(`Failed to quarantine item: ${getErrorMessage(err)}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveBuy = async (id: string) => {
    try {
      const result = await api.resolveImpulseItem(id, 'approved');
      if (!result.success) {
        throw new Error('The purchase could not be unlocked.');
      }
      if (soundEnabled) sounds.playCoinChime();
      alert('Purchase unlocked from quarantine.');
      onRefresh();
    } catch (err) {
      console.error('Failed to approve buy:', err);
      alert(`Failed to approve purchase: ${getErrorMessage(err)}`);
    }
  };

  const handleDismissBuy = async (id: string) => {
    try {
      const result = await api.resolveImpulseItem(id, 'dismissed');
      if (!result.success) {
        throw new Error('The impulse purchase could not be dismissed.');
      }
      if (soundEnabled) sounds.playJackpotVictory();
      alert('🎉 Impulse purchase successfully resisted! Money saved.');
      onRefresh();
    } catch (err) {
      console.error('Failed to dismiss buy:', err);
      alert(`Failed to dismiss purchase: ${getErrorMessage(err)}`);
    }
  };

  const runwayMonths = finance?.runwayMonths ?? 14.5;
  const liquidRunway = finance?.liquidRunway ?? 42500;
  const burnRate = finance?.monthlyBurnRate ?? 2950;
  const quarantinedItems = finance?.impulseVault ?? [];

  return (
    <div className="space-y-8 animate-in fade-in duration-300 max-w-6xl mx-auto">
      {/* Hero: Financial Runway Engine */}
      <div className="glass-card-glow-amber rounded-3xl p-6 sm:p-8 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center space-x-2 rounded-full bg-amber-500/10 px-3 py-1 border border-amber-500/20 mb-2">
              <TrendingUp className="h-3.5 w-3.5 text-amber-400" />
              <span className="text-xs font-semibold tracking-wide text-amber-300 uppercase">
                CAPITAL RADAR & SURVIVAL RUNWAY
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Sovereignty Runway Radar
            </h2>
            <p className="text-sm text-slate-300 mt-1 max-w-xl">
              Zero-income survival capacity and 48-hour impulse purchase quarantine protocol.
            </p>
          </div>

          {/* Runway Gauge Box */}
          <div className="bg-black/40 p-5 rounded-2xl border border-white/10 shrink-0 flex items-center space-x-6">
            <div>
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Runway Freedom</div>
              <div className="text-4xl font-black text-amber-400 font-mono">
                {runwayMonths} <span className="text-xs text-amber-300/80 font-normal">months</span>
              </div>
            </div>
            <div className="h-10 w-[1px] bg-white/10" />
            <div>
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Monthly Burn Rate</div>
              <div className="text-sm font-bold text-white font-mono">${burnRate.toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold">
            <span>LIQUID WAR CHEST</span>
            <Wallet className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-black text-white font-mono">${liquidRunway.toLocaleString()}</div>
          <div className="text-[11px] text-emerald-400 font-medium">100% Instant Liquidity</div>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold">
            <span>SAVED VIA QUARANTINE</span>
            <CheckCircle2 className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-amber-400 font-mono">$1,850</div>
          <div className="text-[11px] text-amber-300 font-medium">12 impulse buys avoided</div>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold">
            <span>PASSIVE YIELD (APY)</span>
            <TrendingUp className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-black text-cyan-400 font-mono">5.2%</div>
          <div className="text-[11px] text-cyan-300 font-medium">Treasury bill compounding</div>
        </div>
      </div>

      {/* 48-Hour Impulse Quarantine Vault */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-4">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center space-x-2">
              <Clock className="h-5 w-5 text-amber-400" />
              <span>48-Hour Impulse Quarantine Vault</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Before buying any non-essential item, lock it here for 48 hours. If the urge passes, you save your runway.
            </p>
          </div>
          <div className="inline-flex items-center space-x-1 text-xs text-amber-400 font-mono bg-amber-500/10 px-3 py-1 rounded-xl border border-amber-500/20 shrink-0">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Dopamine Delay Protocol</span>
          </div>
        </div>

        {/* Add Item Form */}
        <form onSubmit={handleQuarantineItem} className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-7">
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Desired Item Name
            </label>
            <input
              type="text"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g. Mechanical Keyboard, Carbon Fiber Helmet..."
              className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              required
            />
          </div>

          <div className="sm:col-span-5">
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Estimated Cost ($)
            </label>
            <div className="flex space-x-2">
              <input
                type="number"
                value={itemCost}
                onChange={(e) => setItemCost(Number(e.target.value))}
                className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2.5 text-sm font-mono text-amber-400 focus:border-amber-400 focus:outline-none"
                required
              />
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-5 py-2.5 text-xs font-black uppercase text-white shadow-md hover:from-amber-400 hover:to-orange-500 transition-all cursor-pointer shrink-0 disabled:opacity-50 flex items-center space-x-1"
              >
                <Plus className="h-4 w-4" />
                <span>{submitting ? 'Locking...' : 'Quarantine'}</span>
              </button>
            </div>
          </div>
        </form>

        {/* Quarantined Items List */}
        <div className="space-y-3 pt-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Locked Items Under Cooldown ({quarantinedItems.length})
          </div>

          {quarantinedItems.length === 0 ? (
            <div className="rounded-2xl border border-white/5 bg-black/20 p-6 text-center text-slate-400 text-xs">
              No items in quarantine. Zero impulse debt recorded.
            </div>
          ) : (
            <div className="space-y-2">
              {quarantinedItems.map((item: ImpulseVaultItem) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-white/10 bg-black/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-amber-500/30 transition-all"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-bold text-white">{item.name}</span>
                      <span className="font-mono text-xs font-black text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                        ${item.cost}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 flex items-center space-x-2">
                      <Clock className="h-3 w-3 text-amber-400" />
                      <span>Cooldown ends: {new Date(item.unlocksAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleDismissBuy(item.id)}
                      className="flex items-center space-x-1 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-400 border border-emerald-500/20 transition-all cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Resisted! (+Save)</span>
                    </button>
                    <button
                      onClick={() => handleApproveBuy(item.id)}
                      className="flex items-center space-x-1 rounded-xl bg-white/5 hover:bg-white/10 px-3 py-1.5 text-xs font-semibold text-slate-300 border border-white/10 transition-all cursor-pointer"
                    >
                      <Unlock className="h-3.5 w-3.5" />
                      <span>Unlock Purchase</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
