import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { usePlayback } from '../../hooks/usePlayback';
import { PlaybackControls } from '../PlaybackControls';

type ProcTab = 'fsm' | 'fork' | 'syscall' | 'memory';
type ProcessState = 'New' | 'Ready' | 'Running' | 'Waiting' | 'Terminated';

const STATE_POS: Record<ProcessState, { x: number; y: number }> = {
  New: { x: 80, y: 100 },
  Ready: { x: 245, y: 100 },
  Running: { x: 430, y: 100 },
  Waiting: { x: 338, y: 215 },
  Terminated: { x: 605, y: 100 },
};

const EVENTS: Array<{ label: string; from: ProcessState; to: ProcessState; note: string }> = [
  { label: 'Admit', from: 'New', to: 'Ready', note: 'PCB created; process enters the Ready queue.' },
  { label: 'Dispatch', from: 'Ready', to: 'Running', note: 'Scheduler loads PC/registers from PCB onto CPU.' },
  { label: 'Quantum', from: 'Running', to: 'Ready', note: 'Timer interrupt preempts process back to Ready.' },
  { label: 'I/O Req', from: 'Running', to: 'Waiting', note: 'Process blocks on I/O, freeing the CPU.' },
  { label: 'I/O Done', from: 'Waiting', to: 'Ready', note: 'I/O completes — moves to Ready (never Running directly).' },
  { label: 'Exit', from: 'Running', to: 'Terminated', note: 'Process exits; OS records status and frees memory.' },
];

const FSM_DEMO: Array<{ state: ProcessState; pc: string; ax: string; note: string }> = [
  { state: 'New', pc: '0x00401000', ax: '0x0000', note: 'PID 1042 allocated with initial PCB.' },
  { state: 'Ready', pc: '0x00401000', ax: '0x0000', note: 'Admitted to Ready queue awaiting CPU.' },
  { state: 'Running', pc: '0x00401004', ax: '0x000C', note: 'Dispatched onto CPU core; executing instructions.' },
  { state: 'Ready', pc: '0x00401014', ax: '0x001E', note: 'Time quantum expired; state saved in PCB.' },
  { state: 'Running', pc: '0x00401018', ax: '0x001E', note: 'Re-dispatched with saved registers restored.' },
  { state: 'Waiting', pc: '0x00401028', ax: '0x002A', note: 'Issued blocking disk read; moved to Waiting.' },
  { state: 'Ready', pc: '0x00401028', ax: '0x002A', note: 'Disk interrupt fired; back in Ready queue.' },
  { state: 'Running', pc: '0x0040102C', ax: '0x0040', note: 'Resumed execution after I/O.' },
  { state: 'Terminated', pc: '0x00401034', ax: '0x0000', note: 'Exited with code 0; resources reclaimed.' },
];

const FORK_STEPS = [
  {
    code: 'main()',
    showChild: false,
    execed: false,
    parentWaiting: false,
    childExited: false,
    note: 'Single parent process (PID 100) runs shell code.',
  },
  {
    code: 'pid_t p = fork();',
    showChild: true,
    execed: false,
    parentWaiting: false,
    childExited: false,
    note: 'fork() clones PID 100 → child PID 101 (returns 101 to parent, 0 to child).',
  },
  {
    code: 'exec("/bin/ls");',
    showChild: true,
    execed: true,
    parentWaiting: false,
    childExited: false,
    note: 'Child calls exec(): PID 101 stays the same, memory image is replaced by /bin/ls.',
  },
  {
    code: 'wait(NULL);',
    showChild: true,
    execed: true,
    parentWaiting: true,
    childExited: false,
    note: 'Parent blocks in wait() while child PID 101 runs to completion.',
  },
  {
    code: 'child exit(0) → reaped',
    showChild: true,
    execed: true,
    parentWaiting: false,
    childExited: true,
    note: 'Child exits cleanly; wait() reaps its status (prevents zombie) and parent resumes.',
  },
];

const SYSCALL_STEPS = [
  { modeBit: 1, stage: 0, note: 'User program calls open("data.txt") in User Mode (mode bit = 1).' },
  { modeBit: 1, stage: 1, note: 'C library wrapper places syscall number in register and executes trap / syscall instruction.' },
  { modeBit: 0, stage: 2, note: 'Hardware switches CPU to Kernel Mode (mode bit = 0) and jumps to the syscall dispatch table.' },
  { modeBit: 0, stage: 3, note: 'Kernel validates user pointers, runs sys_open() handler, and reads inode metadata.' },
  { modeBit: 1, stage: 4, note: 'Kernel writes file descriptor return value, restores mode bit = 1, and resumes user code.' },
];

const MEMORY_STEPS = [
  { focus: 'all', note: 'Processes have isolated address spaces; threads share Code, Data & Heap.' },
  { focus: 'heap', note: 'Writing x = 42 in P1 leaves P2 unchanged; writing x = 42 in T1 updates T2 immediately.' },
  { focus: 'stack', note: 'Every thread keeps a private Stack for local variables and return addresses.' },
  { focus: 'crash', note: 'Crash isolation: P1 crash leaves P2 alive; T1 segfault terminates the whole process.' },
];

interface ProcessStateLabProps {
  initialTab?: ProcTab;
}

interface TreeNode {
  pid: number;
  parentPid: number | null;
  image: string;
  status: 'running' | 'waiting' | 'exited' | 'reaped';
  ret: string;
}

const INITIAL_TREE: TreeNode[] = [
  { pid: 100, parentPid: null, image: '/bin/bash', status: 'running', ret: 'root' },
];

export const ProcessStateLab: React.FC<ProcessStateLabProps> = ({ initialTab = 'fsm' }) => {
  const [tab, setTab] = useState<ProcTab>(initialTab);
  const [customFsm, setCustomFsm] = useState<typeof FSM_DEMO | null>(null);
  const fsmHist = customFsm ?? FSM_DEMO;

  // Interactive fork/exec/wait tree builder
  const [treeNodes, setTreeNodes] = useState<TreeNode[] | null>(null);
  const [selectedPid, setSelectedPid] = useState<number>(100);
  const [treeNote, setTreeNote] = useState<string | null>(null);

  const fsmPb = usePlayback({ totalSteps: fsmHist.length, baseIntervalMs: 1200, enableShortcuts: tab === 'fsm' });
  const forkPb = usePlayback({ totalSteps: FORK_STEPS.length, baseIntervalMs: 1400, enableShortcuts: tab === 'fork' && !treeNodes });
  const sysPb = usePlayback({ totalSteps: SYSCALL_STEPS.length, baseIntervalMs: 1300, enableShortcuts: tab === 'syscall' });
  const memPb = usePlayback({ totalSteps: MEMORY_STEPS.length, baseIntervalMs: 1600, enableShortcuts: tab === 'memory' });

  const fsm = fsmHist[fsmPb.stepIndex] ?? FSM_DEMO[0];
  const fork = FORK_STEPS[forkPb.stepIndex];
  const mem = MEMORY_STEPS[memPb.stepIndex];

  const pos = useMemo(() => STATE_POS[fsm.state], [fsm.state]);

  const activeTree = treeNodes ?? INITIAL_TREE;
  const selectedNode = activeTree.find((n) => n.pid === selectedPid) ?? activeTree[0];

  const handleForkAction = (action: 'fork' | 'exec' | 'wait' | 'exit') => {
    const base = treeNodes ? treeNodes.map((n) => ({ ...n })) : INITIAL_TREE.map((n) => ({ ...n }));
    const target = base.find((n) => n.pid === selectedPid) ?? base[0];
    if (!target) return;

    if (action === 'fork') {
      if (target.status === 'exited' || target.status === 'reaped') {
        setTreeNote(`PID ${target.pid} already exited and cannot call fork().`);
        return;
      }
      if (base.length >= 7) {
        setTreeNote('Tree limit reached (7 nodes) — reset to keep exploring.');
        return;
      }
      const nextPid = Math.max(...base.map((n) => n.pid)) + 1;
      base.push({
        pid: nextPid,
        parentPid: target.pid,
        image: target.image,
        status: 'running',
        ret: 'fork() → 0',
      });
      target.ret = `fork() → ${nextPid}`;
      setTreeNodes(base);
      setSelectedPid(nextPid);
      setTreeNote(`PID ${target.pid} called fork(): cloned child PID ${nextPid} (returns ${nextPid} to parent, 0 to child).`);
    } else if (action === 'exec') {
      if (target.status === 'exited' || target.status === 'reaped') {
        setTreeNote(`PID ${target.pid} cannot call exec() after exiting.`);
        return;
      }
      target.image = target.image === '/bin/bash' ? '/bin/ls' : target.image === '/bin/ls' ? '/usr/bin/grep' : '/bin/cat';
      target.status = 'running';
      setTreeNodes(base);
      setTreeNote(`PID ${target.pid} called exec("${target.image}"): same PID kept, memory image replaced.`);
    } else if (action === 'wait') {
      const children = base.filter((n) => n.parentPid === target.pid);
      if (children.length === 0) {
        setTreeNote(`PID ${target.pid} has no children to wait() for — returns -1 (ECHILD).`);
        return;
      }
      const zombie = children.find((c) => c.status === 'exited');
      if (zombie) {
        zombie.status = 'reaped';
        target.status = 'running';
        setTreeNodes(base);
        setTreeNote(`wait() reaped zombie child PID ${zombie.pid} and resumed PID ${target.pid}.`);
      } else {
        target.status = 'waiting';
        setTreeNodes(base);
        setTreeNote(`PID ${target.pid} blocked in wait() until a child calls exit(0).`);
      }
    } else if (action === 'exit') {
      if (target.status === 'reaped') return;
      const parent = base.find((n) => n.pid === target.parentPid);
      if (parent && parent.status === 'waiting') {
        target.status = 'reaped';
        parent.status = 'running';
        setTreeNote(`PID ${target.pid} exited and was immediately reaped by waiting parent PID ${parent.pid}.`);
      } else {
        target.status = 'exited';
        setTreeNote(
          parent
            ? `PID ${target.pid} exited (ZOMBIE until parent PID ${parent.pid} calls wait()).`
            : `Root PID ${target.pid} exited.`
        );
      }
      setTreeNodes(base);
    }
  };

  const resetFork = () => {
    setTreeNodes(null);
    setTreeNote(null);
    setSelectedPid(100);
    forkPb.reset();
  };

  const triggerEvent = (ev: (typeof EVENTS)[number]) => {
    if (ev.from !== fsm.state) return;
    const nextPc = `0x${(parseInt(fsm.pc, 16) + 8).toString(16).padStart(8, '0').toUpperCase()}`;
    const updated = [
      ...fsmHist.slice(0, fsmPb.stepIndex + 1),
      { state: ev.to, pc: nextPc, ax: fsm.ax, note: ev.note },
    ];
    setCustomFsm(updated);
    fsmPb.setIsPlaying(false);
    fsmPb.jumpTo(updated.length - 1);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5">
          {([
            ['fsm', 'State Machine & PCB'],
            ['fork', 'fork() / exec() / wait()'],
            ['syscall', 'Syscall Path'],
            ['memory', 'Process vs. Thread'],
          ] as Array<[ProcTab, string]>).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                tab === id ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B] hover:text-[#0A0A0A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {tab === 'fsm' && customFsm && (
          <button
            onClick={() => {
              setCustomFsm(null);
              fsmPb.reset();
            }}
            className="text-xs text-[#52525B] underline underline-offset-4"
          >
            Reset demo
          </button>
        )}
      </div>

      <div className="border-y border-[#E5E7EB] py-3">
        {tab === 'fsm' && (
          <PlaybackControls
            stepIndex={fsmPb.stepIndex}
            totalSteps={fsmHist.length}
            isPlaying={fsmPb.isPlaying}
            speed={fsmPb.speed}
            onTogglePlay={fsmPb.togglePlay}
            onPrev={fsmPb.prev}
            onNext={fsmPb.next}
            onReset={() => {
              setCustomFsm(null);
              fsmPb.reset();
            }}
            onSpeedChange={fsmPb.setSpeed}
            onJumpTo={fsmPb.jumpTo}
          />
        )}
        {tab === 'fork' && (
          <PlaybackControls
            stepIndex={forkPb.stepIndex}
            totalSteps={FORK_STEPS.length}
            isPlaying={forkPb.isPlaying}
            speed={forkPb.speed}
            onTogglePlay={forkPb.togglePlay}
            onPrev={forkPb.prev}
            onNext={forkPb.next}
            onReset={resetFork}
            onSpeedChange={forkPb.setSpeed}
            onJumpTo={forkPb.jumpTo}
          />
        )}
        {tab === 'syscall' && (
          <PlaybackControls
            stepIndex={sysPb.stepIndex}
            totalSteps={SYSCALL_STEPS.length}
            isPlaying={sysPb.isPlaying}
            speed={sysPb.speed}
            onTogglePlay={sysPb.togglePlay}
            onPrev={sysPb.prev}
            onNext={sysPb.next}
            onReset={sysPb.reset}
            onSpeedChange={sysPb.setSpeed}
            onJumpTo={sysPb.jumpTo}
          />
        )}
        {tab === 'memory' && (
          <PlaybackControls
            stepIndex={memPb.stepIndex}
            totalSteps={MEMORY_STEPS.length}
            isPlaying={memPb.isPlaying}
            speed={memPb.speed}
            onTogglePlay={memPb.togglePlay}
            onPrev={memPb.prev}
            onNext={memPb.next}
            onReset={memPb.reset}
            onSpeedChange={memPb.setSpeed}
            onJumpTo={memPb.jumpTo}
          />
        )}
      </div>

      {tab === 'fsm' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA]/60 p-4 overflow-x-auto">
            <svg viewBox="0 0 685 268" className="w-full min-w-[540px] h-auto select-none">
              <defs>
                <marker id="ps-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#9CA3AF" />
                </marker>
              </defs>
              <path d="M 130 100 L 192 100" stroke="#9CA3AF" strokeWidth="1.5" fill="none" markerEnd="url(#ps-arr)" />
              <path d="M 296 88 L 376 88" stroke="#9CA3AF" strokeWidth="1.5" fill="none" markerEnd="url(#ps-arr)" />
              <path d="M 378 112 C 350 140, 325 140, 296 112" stroke="#9CA3AF" strokeWidth="1.5" fill="none" markerEnd="url(#ps-arr)" />
              <path d="M 482 100 L 552 100" stroke="#9CA3AF" strokeWidth="1.5" fill="none" markerEnd="url(#ps-arr)" />
              <path d="M 418 130 Q 402 188 386 205" stroke="#9CA3AF" strokeWidth="1.5" fill="none" markerEnd="url(#ps-arr)" />
              <path d="M 290 205 Q 274 188 258 132" stroke="#9CA3AF" strokeWidth="1.5" fill="none" markerEnd="url(#ps-arr)" />

              {(Object.keys(STATE_POS) as ProcessState[]).map((s) => {
                const p = STATE_POS[s];
                const cur = fsm.state === s;
                const stroke = cur && s === 'Running' ? '#10B981' : cur && s === 'Terminated' ? '#EF4444' : cur ? '#0A0A0A' : '#D1D5DB';
                return (
                  <g key={s}>
                    <rect x={p.x - 50} y={p.y - 26} width={100} height={52} rx={12} fill="#FFFFFF" stroke={stroke} strokeWidth={cur ? 2 : 1.25} />
                    <text x={p.x} y={p.y + 4} textAnchor="middle" fill="#0A0A0A" fontSize={12.5} fontWeight={cur ? 700 : 500} fontFamily="Plus Jakarta Sans, sans-serif">
                      {s}
                    </text>
                  </g>
                );
              })}

              <motion.g
                initial={false}
                animate={{ x: pos.x, y: pos.y - 40 }}
                transition={{ type: 'spring', stiffness: 280, damping: 26 }}
              >
                <rect x={-18} y={-10} width={36} height={20} rx={10} fill="#0A0A0A" />
                <text x={0} y={3.5} textAnchor="middle" fill="#FFFFFF" fontSize={10} fontWeight={600} fontFamily="JetBrains Mono, monospace">
                  P1
                </text>
              </motion.g>
            </svg>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-3">
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white p-3">
              {EVENTS.map((ev) => {
                const enabled = ev.from === fsm.state;
                return (
                  <button
                    key={ev.label}
                    onClick={() => triggerEvent(ev)}
                    disabled={!enabled}
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-medium ${
                      enabled
                        ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                        : 'border-[#E5E7EB] bg-[#F8F9FA] text-[#9CA3AF]'
                    }`}
                  >
                    {ev.label}
                    <ArrowRight className="h-3 w-3 opacity-70" strokeWidth={1.5} />
                    {ev.to}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3 font-mono text-[11px]">
              <div>
                <div className="text-[9.5px] text-[#6B7280]">PID / State</div>
                <div className="font-semibold text-[#0A0A0A]">1042 · {fsm.state}</div>
              </div>
              <div>
                <div className="text-[9.5px] text-[#6B7280]">PC</div>
                <div className="font-semibold text-[#0A0A0A]">{fsm.pc}</div>
              </div>
              <div>
                <div className="text-[9.5px] text-[#6B7280]">AX Reg</div>
                <div className="font-semibold text-[#0A0A0A]">{fsm.ax}</div>
              </div>
            </div>
          </div>

          <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">
            {fsm.note}
          </p>
        </div>
      )}

      {tab === 'fork' && (
        <div className="space-y-4">
          {/* Interactive builder buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5">
            <span className="font-mono text-[11px] text-[#52525B]">
              {treeNodes ? (
                <>Selected: <strong className="text-[#0A0A0A]">PID {selectedNode.pid}</strong> ({selectedNode.status})</>
              ) : (
                'Click any syscall to build your own process tree:'
              )}
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => handleForkAction('fork')} className="btn-pill-primary py-1 px-3 font-mono text-[11px]">fork()</button>
              <button onClick={() => handleForkAction('exec')} className="btn-pill-soft py-1 px-3 font-mono text-[11px]">exec()</button>
              <button onClick={() => handleForkAction('wait')} className="btn-pill-soft py-1 px-3 font-mono text-[11px]">wait()</button>
              <button onClick={() => handleForkAction('exit')} className="btn-pill-soft py-1 px-3 font-mono text-[11px]">exit(0)</button>
              {treeNodes && (
                <button onClick={resetFork} className="text-[11px] text-[#52525B] underline underline-offset-4 ml-1">
                  Demo mode
                </button>
              )}
            </div>
          </div>

          {!treeNodes ? (
            <div className="flex flex-col items-center gap-5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA]/60 py-8 px-4">
              <div className="rounded-full border border-[#0A0A0A] bg-white px-4 py-1 font-mono text-xs font-semibold text-[#0A0A0A]">
                {fork.code}
              </div>

              <div className="flex flex-col items-center">
                <div
                  className={`w-48 rounded-xl border p-3.5 text-center transition-colors ${
                    fork.parentWaiting
                      ? 'border-[#334155] bg-[#F8F9FA]'
                      : 'border-[#0A0A0A] bg-white'
                  }`}
                >
                  <div className="font-mono text-xs font-bold text-[#0A0A0A]">Parent · PID 100</div>
                  <div className="font-mono text-[11px] text-[#52525B] mt-0.5">
                    /bin/bash {fork.parentWaiting ? '(blocked in wait)' : '(running)'}
                  </div>
                  {fork.showChild && (
                    <div className="mt-1.5 font-mono text-[10px] text-[#10B981]">fork() → 101</div>
                  )}
                </div>

                {fork.showChild && (
                  <>
                    <div className="h-7 w-[1.5px] bg-[#0A0A0A]" />
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`w-52 rounded-xl border p-3.5 text-center ${
                        fork.childExited
                          ? 'border-[#10B981] bg-[#10B981]/10'
                          : fork.execed
                            ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                            : 'border-[#334155] bg-white'
                      }`}
                    >
                      <div className="font-mono text-xs font-bold">Child · PID 101</div>
                      <div className={`font-mono text-[11px] mt-0.5 ${fork.execed && !fork.childExited ? 'text-white/75' : 'text-[#52525B]'}`}>
                        {fork.childExited ? 'exited (0) · reaped' : fork.execed ? '/bin/ls (replaced)' : '/bin/bash (copy)'}
                      </div>
                      <div className={`mt-1.5 font-mono text-[10px] ${fork.execed && !fork.childExited ? 'text-[#10B981]' : 'text-[#52525B]'}`}>
                        fork() → 0
                      </div>
                    </motion.div>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA]/60 p-5">
              <div className="flex flex-wrap gap-3 justify-center">
                {activeTree.map((node) => {
                  const selected = node.pid === selectedPid;
                  const statusCls =
                    node.status === 'exited'
                      ? 'border-[#EF4444] bg-[#EF4444]/10 text-[#991B1B]'
                      : node.status === 'reaped'
                        ? 'border-[#10B981] bg-[#10B981]/10 text-[#065F46]'
                        : node.status === 'waiting'
                          ? 'border-[#334155] bg-[#F1F2F4] text-[#0A0A0A]'
                          : 'border-[#0A0A0A] bg-white text-[#0A0A0A]';
                  return (
                    <motion.button
                      key={node.pid}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      onClick={() => setSelectedPid(node.pid)}
                      className={`w-44 rounded-xl border p-3 text-left transition-all ${statusCls} ${
                        selected ? 'ring-2 ring-[#0A0A0A] ring-offset-2 ring-offset-[#F8F9FA]' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-xs font-bold">
                        <span>PID {node.pid}</span>
                        <span className="text-[9.5px] font-normal opacity-75">
                          {node.parentPid ? `ppid ${node.parentPid}` : 'init'}
                        </span>
                      </div>
                      <div className="font-mono text-[11px] opacity-80 mt-0.5 truncate">{node.image}</div>
                      <div className="mt-1.5 flex items-center justify-between font-mono text-[10px]">
                        <span className="uppercase">{node.status === 'exited' ? 'zombie' : node.status}</span>
                        <span className="opacity-70">{node.ret}</span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}

          <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">
            {treeNote ?? fork.note}
          </p>
        </div>
      )}

      {tab === 'syscall' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between font-mono text-xs">
            <span className="text-[#52525B]">User Mode (bit = 1) ↔ Kernel Mode (bit = 0)</span>
            <span className={`rounded-full px-3 py-0.5 font-semibold ${SYSCALL_STEPS[sysPb.stepIndex].modeBit === 0 ? 'bg-[#0A0A0A] text-white' : 'border border-[#E5E7EB] bg-white text-[#0A0A0A]'}`}>
              Mode bit = {SYSCALL_STEPS[sysPb.stepIndex].modeBit} ({SYSCALL_STEPS[sysPb.stepIndex].modeBit === 0 ? 'KERNEL' : 'USER'})
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            {[
              'open("data.txt")',
              'libc + trap',
              'Dispatch Table',
              'sys_open()',
              'Return fd=3',
            ].map((label, idx) => {
              const cur = SYSCALL_STEPS[sysPb.stepIndex].stage === idx;
              const isKernel = idx === 2 || idx === 3;
              return (
                <div
                  key={label}
                  className={`rounded-xl border p-3 text-center font-mono text-[11px] transition-colors ${
                    cur
                      ? isKernel
                        ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white font-bold'
                        : 'border-[#10B981] bg-[#10B981]/15 text-[#065F46] font-bold'
                      : 'border-[#E5E7EB] bg-[#F8F9FA] text-[#52525B]'
                  }`}
                >
                  <div className="text-[9px] opacity-65 mb-1">{isKernel ? 'KERNEL' : 'USER'}</div>
                  <div>{label}</div>
                </div>
              );
            })}
          </div>
          <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">
            {SYSCALL_STEPS[sysPb.stepIndex].note}
          </p>
        </div>
      )}

      {tab === 'memory' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 space-y-3">
              <div className="text-xs font-semibold text-[#0A0A0A]">Two Processes (Isolated)</div>
              <div className="grid grid-cols-2 gap-2.5">
                {['P1', 'P2'].map((pid, idx) => {
                  const crash = mem.focus === 'crash' && idx === 0;
                  return (
                    <div key={pid} className={`rounded-lg border p-2.5 space-y-1 text-[10.5px] font-mono ${crash ? 'border-[#EF4444] bg-[#EF4444]/5' : 'border-[#E5E7EB] bg-[#F8F9FA]'}`}>
                      <div className="font-bold text-[#0A0A0A]">{pid} {crash ? '(dead)' : ''}</div>
                      <MiniMem label="Stack" val="private" active={mem.focus === 'stack'} />
                      <MiniMem label="Heap" val={mem.focus === 'heap' && idx === 0 ? 'x=42' : 'x=10'} active={mem.focus === 'heap'} />
                      <MiniMem label="Code" val="copy" />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className={`rounded-xl border p-4 space-y-3 ${mem.focus === 'crash' ? 'border-[#EF4444] bg-[#EF4444]/5' : 'border-[#E5E7EB] bg-white'}`}>
              <div className="text-xs font-semibold text-[#0A0A0A]">
                One Process, Two Threads {mem.focus === 'crash' ? '(both killed)' : '(shared)'}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {['T1', 'T2'].map((t) => (
                  <div key={t} className="rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] p-2 font-mono text-[10.5px]">
                    <div className="font-bold text-[#0A0A0A] mb-1">{t}</div>
                    <MiniMem label="Stack" val="private" active={mem.focus === 'stack'} />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 font-mono text-[10.5px]">
                <MiniMem label="Shared Heap" val={mem.focus === 'heap' ? 'x=42' : 'x=10'} active={mem.focus === 'heap'} />
                <MiniMem label="Shared Code" val=".text" />
              </div>
            </div>
          </div>

          <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">
            {mem.note}
          </p>
        </div>
      )}
    </div>
  );
};

const MiniMem: React.FC<{ label: string; val: string; active?: boolean }> = ({ label, val, active }) => (
  <div className={`flex justify-between rounded border px-2 py-1 ${active ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white' : 'border-[#E5E7EB] bg-white text-[#52525B]'}`}>
    <span>{label}</span>
    <span>{val}</span>
  </div>
);
