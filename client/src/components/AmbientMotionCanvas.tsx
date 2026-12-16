import React from 'react';

const FLOATING_NODES = [
  { left: '8%', top: '18%', size: 10, delay: '0s', dur: '14s', color: 'bg-emerald-400/35' },
  { left: '22%', top: '72%', size: 14, delay: '2s', dur: '18s', color: 'bg-cyan-400/30' },
  { left: '46%', top: '28%', size: 8, delay: '4s', dur: '16s', color: 'bg-violet-400/30' },
  { left: '68%', top: '80%', size: 12, delay: '1s', dur: '15s', color: 'bg-emerald-400/25' },
  { left: '84%', top: '24%', size: 16, delay: '3s', dur: '20s', color: 'bg-cyan-400/25' },
  { left: '92%', top: '58%', size: 9, delay: '5s', dur: '13s', color: 'bg-rose-400/25' },
  { left: '14%', top: '48%', size: 7, delay: '6s', dur: '17s', color: 'bg-teal-400/30' },
  { left: '55%', top: '62%', size: 11, delay: '2.5s', dur: '19s', color: 'bg-indigo-400/25' },
];

export const AmbientMotionCanvas: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none"
    >
      {/* Drifting Kinetic Aurora Mesh Orbs */}
      <div className="ambient-orb-1 absolute -top-28 -left-24 w-[420px] h-[420px] rounded-full bg-emerald-400/15 dark:bg-emerald-500/10 blur-[110px]" />
      <div className="ambient-orb-2 absolute top-1/3 -right-32 w-[460px] h-[460px] rounded-full bg-cyan-400/15 dark:bg-cyan-500/10 blur-[120px]" />
      <div className="ambient-orb-3 absolute -bottom-32 left-1/3 w-[380px] h-[380px] rounded-full bg-violet-400/12 dark:bg-violet-500/10 blur-[110px]" />

      {/* Rotating Subtle Geometric Telemetry Rings */}
      <div className="hidden md:block absolute top-24 right-[8%] w-56 h-56 rounded-full border border-emerald-500/10 dark:border-emerald-400/10 animate-[spin_42s_linear_infinite]">
        <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-emerald-400/40 shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
      </div>
      <div className="hidden md:block absolute bottom-28 left-[6%] w-40 h-40 rounded-full border border-dashed border-cyan-500/10 dark:border-cyan-400/10 animate-[spin_32s_linear_infinite_reverse]">
        <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-cyan-400/40" />
      </div>

      {/* Floating Kinetic Particles */}
      {FLOATING_NODES.map((node, idx) => (
        <span
          key={idx}
          className={`absolute rounded-full backdrop-blur-sm ${node.color} ambient-float-particle`}
          style={{
            left: node.left,
            top: node.top,
            width: `${node.size}px`,
            height: `${node.size}px`,
            animationDelay: node.delay,
            animationDuration: node.dur,
          }}
        />
      ))}
    </div>
  );
};
