import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { BANKER_PRESETS, simulateBankersAlgorithm } from '../../engine/bankersAlgorithm';
import { usePlayback } from '../../hooks/usePlayback';
import { PlaybackControls } from '../PlaybackControls';

type DeadlockTab = 'rag' | 'banker';

const NODE_POS: Record<string, { x: number; y: number; type: 'proc' | 'res' }> = {
  P1: { x: 130, y: 74, type: 'proc' },
  P2: { x: 320, y: 218, type: 'proc' },
  P3: { x: 510, y: 74, type: 'proc' },
  R1: { x: 130, y: 218, type: 'res' },
  R2: { x: 320, y: 74, type: 'res' },
  R3: { x: 510, y: 218, type: 'res' },
};

const EDGES = [
  { id: 'R1->P1', from: 'R1', to: 'P1', kind: 'hold' as const },
  { id: 'P1->R2', from: 'P1', to: 'R2', kind: 'request' as const },
  { id: 'R2->P2', from: 'R2', to: 'P2', kind: 'hold' as const },
  { id: 'P2->R3', from: 'P2', to: 'R3', kind: 'request' as const },
  { id: 'R3->P3', from: 'R3', to: 'P3', kind: 'hold' as const },
  { id: 'P3->R1', from: 'P3', to: 'R1', kind: 'request' as const },
];

const COFFMAN = [
  { id: 'mutual', label: 'Mutual Exclusion' },
  { id: 'holdWait', label: 'Hold & Wait' },
  { id: 'noPreempt', label: 'No Preemption' },
  { id: 'circular', label: 'Circular Wait' },
] as const;

function getCycleEdges(active: Set<string>): Set<string> {
  const adj = new Map<string, Array<{ to: string; id: string }>>();
  EDGES.forEach((e) => {
    if (!active.has(e.id)) return;
    if (!adj.has(e.from)) adj.set(e.from, []);
    adj.get(e.from)!.push({ to: e.to, id: e.id });
  });
  const out = new Set<string>();
  const visiting = new Set<string>();
  const ns: string[] = [];
  const es: string[] = [];
  const dfs = (u: string) => {
    visiting.add(u);
    ns.push(u);
    for (const nx of adj.get(u) ?? []) {
      es.push(nx.id);
      const i = ns.indexOf(nx.to);
      if (i !== -1) for (let k = i; k < es.length; k++) out.add(es[k]);
      else if (!visiting.has(nx.to)) dfs(nx.to);
      es.pop();
    }
    ns.pop();
    visiting.delete(u);
  };
  Object.keys(NODE_POS).forEach(dfs);
  return out;
}

export const DeadlockLab: React.FC<{ initialTab?: DeadlockTab }> = ({ initialTab = 'rag' }) => {
  const [tab, setTab] = useState<DeadlockTab>(initialTab);

  // RAG
  const [activeEdges, setActiveEdges] = useState<Set<string>>(() => new Set(EDGES.map((e) => e.id)));
  const [coffman, setCoffman] = useState<Record<string, boolean>>({
    mutual: true,
    holdWait: true,
    noPreempt: true,
    circular: true,
  });
  const cycle = useMemo(() => getCycleEdges(activeEdges), [activeEdges]);
  const allCoffman = Object.values(coffman).every(Boolean);
  const deadlocked = cycle.size > 0 && allCoffman;

  // Banker's
  const [presetId, setPresetId] = useState(BANKER_PRESETS[0].id);
  const [alloc, setAlloc] = useState(BANKER_PRESETS[0].allocation.map((r) => [...r]));
  const [maxM, setMaxM] = useState(BANKER_PRESETS[0].max.map((r) => [...r]));
  const [avail, setAvail] = useState([...BANKER_PRESETS[0].available]);

  const sim = useMemo(() => simulateBankersAlgorithm(alloc, maxM, avail), [alloc, maxM, avail]);
  const pb = usePlayback({ totalSteps: sim.steps.length, baseIntervalMs: 1150, enableShortcuts: tab === 'banker' });
  const step = sim.steps[pb.stepIndex];

  const toggleEdge = (id: string) =>
    setActiveEdges((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5">
          {([
            ['rag', 'RAG & Coffman'],
            ['banker', 'Banker’s Algorithm'],
          ] as Array<[DeadlockTab, string]>).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`rounded-full px-3.5 py-1 text-xs font-medium ${
                tab === id ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B] hover:text-[#0A0A0A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'banker' && (
          <div className="flex flex-wrap gap-1.5">
            {BANKER_PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setPresetId(p.id);
                  setAlloc(p.allocation.map((r) => [...r]));
                  setMaxM(p.max.map((r) => [...r]));
                  setAvail([...p.available]);
                  pb.reset();
                }}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                  presetId === p.id ? 'border-[#0A0A0A] bg-[#F8F9FA] text-[#0A0A0A]' : 'border-[#E5E7EB] text-[#6B7280]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === 'rag' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-y border-[#E5E7EB] py-3">
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setActiveEdges(new Set(EDGES.map((e) => e.id)));
                  setCoffman({ mutual: true, holdWait: true, noPreempt: true, circular: true });
                }}
                className="btn-pill-primary py-1 px-3.5 text-xs"
              >
                Trigger Cycle
              </button>
              <button
                onClick={() =>
                  setActiveEdges((prev) => {
                    const n = new Set(prev);
                    n.delete('P3->R1');
                    return n;
                  })
                }
                className="btn-pill-secondary py-1 px-3.5 text-xs"
              >
                Break Cycle
              </button>
            </div>
            <span className={`rounded-full px-3 py-0.5 font-mono text-[11px] font-semibold ${deadlocked ? 'bg-[#EF4444]/10 text-[#991B1B]' : 'bg-[#10B981]/10 text-[#065F46]'}`}>
              {deadlocked ? 'DEADLOCK' : 'SAFE'}
            </span>
          </div>

          <div className={`rounded-xl border p-4 ${deadlocked ? 'border-[#EF4444]/60 bg-[#EF4444]/[0.02]' : 'border-[#E5E7EB] bg-[#F8F9FA]/60'}`}>
            <svg viewBox="0 0 640 278" className="w-full max-w-xl mx-auto h-auto select-none">
              <defs>
                <marker id="dl-g" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" /></marker>
                <marker id="dl-r" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#EF4444" /></marker>
                <marker id="dl-k" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#0A0A0A" /></marker>
              </defs>
              {EDGES.map((e) => {
                if (!activeEdges.has(e.id)) return null;
                const a = NODE_POS[e.from];
                const b = NODE_POS[e.to];
                const bad = cycle.has(e.id) && allCoffman;
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const len = Math.hypot(dx, dy) || 1;
                return (
                  <line
                    key={e.id}
                    x1={a.x + (dx / len) * 32}
                    y1={a.y + (dy / len) * 32}
                    x2={b.x - (dx / len) * 32}
                    y2={b.y - (dy / len) * 32}
                    stroke={bad ? '#EF4444' : e.kind === 'hold' ? '#0A0A0A' : '#64748B'}
                    strokeWidth={bad ? 2.5 : 1.75}
                    strokeDasharray={e.kind === 'request' ? '5 4' : undefined}
                    markerEnd={bad ? 'url(#dl-r)' : e.kind === 'hold' ? 'url(#dl-k)' : 'url(#dl-g)'}
                    className="cursor-pointer"
                    onClick={() => toggleEdge(e.id)}
                  />
                );
              })}
              {Object.entries(NODE_POS).map(([id, pos]) => (
                <g key={id}>
                  {pos.type === 'proc' ? (
                    <circle cx={pos.x} cy={pos.y} r={25} fill="#FFFFFF" stroke={deadlocked ? '#EF4444' : '#0A0A0A'} strokeWidth={1.75} />
                  ) : (
                    <rect x={pos.x - 23} y={pos.y - 23} width={46} height={46} rx={9} fill="#FFFFFF" stroke={deadlocked ? '#EF4444' : '#334155'} strokeWidth={1.75} />
                  )}
                  <text x={pos.x} y={pos.y + 4} textAnchor="middle" fill="#0A0A0A" fontSize={12} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                    {id}
                  </text>
                </g>
              ))}
            </svg>
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {COFFMAN.map((c) => {
                const on = coffman[c.id];
                return (
                  <button
                    key={c.id}
                    onClick={() => setCoffman((prev) => ({ ...prev, [c.id]: !prev[c.id] }))}
                    className={`rounded-full border px-3 py-1 text-[11px] font-medium ${
                      on ? 'border-[#E5E7EB] bg-white text-[#0A0A0A]' : 'border-[#10B981] bg-[#10B981]/10 text-[#065F46]'
                    }`}
                  >
                    {c.label}: {on ? 'Holds' : 'Broken'}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">
            {deadlocked
              ? 'All 4 Coffman conditions hold with a single-instance cycle — break any condition or click an edge.'
              : 'Deadlock prevented — at least one Coffman condition is broken or no cycle exists.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="border-y border-[#E5E7EB] py-3">
            <PlaybackControls
              stepIndex={pb.stepIndex}
              totalSteps={sim.steps.length}
              isPlaying={pb.isPlaying}
              speed={pb.speed}
              onTogglePlay={pb.togglePlay}
              onPrev={pb.prev}
              onNext={pb.next}
              onReset={pb.reset}
              onSpeedChange={pb.setSpeed}
              onJumpTo={pb.jumpTo}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-xs font-mono">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[#6B7280] mr-1">Safe Seq:</span>
              {step?.safeSequence.length ? (
                step.safeSequence.map((pid) => (
                  <motion.span key={pid} initial={{ scale: 0.85 }} animate={{ scale: 1 }} className="rounded-full bg-[#10B981] px-2 py-0.5 text-white font-semibold">
                    {pid}
                  </motion.span>
                ))
              ) : (
                <span className="text-[#9CA3AF]">—</span>
              )}
            </div>
            <span>Work: <strong className="text-[#0A0A0A]">[{step?.work.join(', ')}]</strong></span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white">
            <table className="w-full text-xs font-mono">
              <thead className="border-b border-[#E5E7EB] bg-[#F8F9FA] text-[10px] uppercase text-[#6B7280]">
                <tr>
                  <th className="px-3 py-2 text-left">Proc</th>
                  <th colSpan={sim.resourceNames.length} className="px-2 py-2 border-l border-[#E5E7EB]">Alloc</th>
                  <th colSpan={sim.resourceNames.length} className="px-2 py-2 border-l border-[#E5E7EB]">Max</th>
                  <th colSpan={sim.resourceNames.length} className="px-2 py-2 border-l border-[#E5E7EB]">Need</th>
                  <th className="px-3 py-2 border-l border-[#E5E7EB]">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {sim.processNames.map((pid, i) => {
                  const st = step?.rowStatuses[i] ?? 'pending';
                  return (
                    <tr key={pid} className={st === 'granted' ? 'bg-[#10B981]/10' : st === 'skipped' ? 'bg-[#F8F9FA]' : ''}>
                      <td className="px-3 py-1.5 font-bold text-[#0A0A0A]">{pid}</td>
                      {alloc[i].map((v, j) => (
                        <td key={`a${j}`} className={`px-1 py-1 text-center ${j === 0 ? 'border-l border-[#E5E7EB]' : ''}`}>
                          <input type="number" min={0} max={20} value={v} onChange={(e) => { setPresetId('custom'); setAlloc((prev) => prev.map((r, ri) => (ri === i ? r.map((x, ci) => (ci === j ? Number(e.target.value) || 0 : x)) : r))); pb.reset(); }} className="input-light w-10 py-0.5 text-center" />
                        </td>
                      ))}
                      {maxM[i].map((v, j) => (
                        <td key={`m${j}`} className={`px-1 py-1 text-center ${j === 0 ? 'border-l border-[#E5E7EB]' : ''}`}>
                          <input type="number" min={0} max={20} value={v} onChange={(e) => { setPresetId('custom'); setMaxM((prev) => prev.map((r, ri) => (ri === i ? r.map((x, ci) => (ci === j ? Number(e.target.value) || 0 : x)) : r))); pb.reset(); }} className="input-light w-10 py-0.5 text-center" />
                        </td>
                      ))}
                      {sim.need[i].map((v, j) => (
                        <td key={`n${j}`} className={`px-2 py-1 text-center ${j === 0 ? 'border-l border-[#E5E7EB]' : ''} ${step && v > step.work[j] && st !== 'granted' ? 'text-[#EF4444] font-bold' : ''}`}>
                          {v}
                        </td>
                      ))}
                      <td className="px-3 py-1.5 text-center border-l border-[#E5E7EB]">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] ${st === 'granted' ? 'bg-[#10B981]/15 text-[#065F46]' : st === 'skipped' ? 'bg-[#EF4444]/10 text-[#991B1B]' : 'bg-[#F1F2F4] text-[#6B7280]'}`}>
                          {st}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">
            {step?.narration}
          </p>
        </div>
      )}
    </div>
  );
};
