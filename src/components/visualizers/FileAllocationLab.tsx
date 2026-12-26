import React, { useMemo, useState } from 'react';

type FileAlgo = 'contiguous' | 'linked' | 'indexed';

interface FileAllocationLabProps {
  mode?: 'io-count' | 'student-os';
  totalBlocks?: number;
  blockSizeKb?: number;
  freeBlocks?: number[];
  files?: Array<{ name: string; kb: number }>;
}

const IO_TABLE = [
  { op: 'Insert at Beginning', contig: '201 (100R+100W+1W)', linked: '1 W', indexed: '1 W' },
  { op: 'Insert at Middle', contig: '101 (50R+50W+1W)', linked: '52 (50R+2W)', indexed: '1 W' },
  { op: 'Insert at End', contig: '1 W', linked: '1–101 I/O', indexed: '1 W' },
  { op: 'Remove from Beginning', contig: '198 (99R+99W)', linked: '1 R', indexed: '0 I/O' },
  { op: 'Remove from Middle', contig: '98 (49R+49W)', linked: '51 (50R+1W)', indexed: '0 I/O' },
  { op: 'Remove from End', contig: '0 I/O', linked: '99–100 R', indexed: '0 I/O' },
];

export const FileAllocationLab: React.FC<FileAllocationLabProps> = ({
  mode = 'student-os',
  totalBlocks = 50,
  blockSizeKb = 4,
  freeBlocks = [3, 6, 7, 8, 10, 11, 15, 17, 18, 19, 20, 23, 26, 30, 33, 34, 36, 37, 43, 44],
  files = [
    { name: 'File1', kb: 9 },
    { name: 'File2', kb: 15 },
    { name: 'File3', kb: 20 },
  ],
}) => {
  const [algo, setAlgo] = useState<FileAlgo>('indexed');

  const allocation = useMemo(() => {
    const freeSet = new Set(freeBlocks);
    const orderedFree = [...freeBlocks].sort((a, b) => a - b);
    const blockOwner = new Map<number, { file: string; isIndex?: boolean }>();
    const fat: Array<{ file: string; need: number; status: string; blocks: string; indexBlock?: number }> = [];

    if (algo === 'contiguous') {
      const available = new Set(orderedFree);
      for (const f of files) {
        const need = Math.ceil(f.kb / blockSizeKb);
        let found: number[] | null = null;
        for (const start of orderedFree) {
          const run = Array.from({ length: need }, (_, k) => start + k);
          if (run.every((b) => available.has(b))) {
            found = run;
            break;
          }
        }
        if (found) {
          found.forEach((b) => {
            available.delete(b);
            blockOwner.set(b, { file: f.name });
          });
          fat.push({ file: f.name, need, status: 'Allocated', blocks: `${found[0]}–${found[found.length - 1]}` });
        } else {
          fat.push({ file: f.name, need, status: 'Failed (no run)', blocks: '—' });
        }
      }
    } else if (algo === 'linked') {
      let cursor = 0;
      for (const f of files) {
        const need = Math.ceil(f.kb / blockSizeKb);
        const picked = orderedFree.slice(cursor, cursor + need);
        cursor += need;
        if (picked.length === need) {
          picked.forEach((b) => blockOwner.set(b, { file: f.name }));
          fat.push({ file: f.name, need, status: 'Allocated', blocks: picked.join(' → ') });
        } else {
          fat.push({ file: f.name, need, status: 'Failed', blocks: '—' });
        }
      }
    } else {
      let head = 0;
      let tail = orderedFree.length - 1;
      for (const f of files) {
        const need = Math.ceil(f.kb / blockSizeKb);
        if (tail - head + 1 >= need + 1) {
          const idxBlock = orderedFree[tail--];
          const dataBlocks = orderedFree.slice(head, head + need);
          head += need;
          blockOwner.set(idxBlock, { file: f.name, isIndex: true });
          dataBlocks.forEach((b) => blockOwner.set(b, { file: f.name }));
          fat.push({
            file: f.name,
            need,
            status: 'Allocated',
            indexBlock: idxBlock,
            blocks: `[${dataBlocks.join(', ')}]`,
          });
        } else {
          fat.push({ file: f.name, need, status: 'Failed', blocks: '—' });
        }
      }
    }

    return { freeSet, blockOwner, fat };
  }, [algo, freeBlocks, files, blockSizeKb]);

  if (mode === 'io-count') {
    return (
      <div className="space-y-4">
        <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white">
          <table className="w-full text-xs font-mono">
            <thead className="border-b border-[#E5E7EB] bg-[#F8F9FA] text-[10px] uppercase text-[#6B7280]">
              <tr>
                <th className="px-3.5 py-2.5 text-left">Operation (100 blocks)</th>
                <th className="px-3 py-2.5 text-center">Contiguous</th>
                <th className="px-3 py-2.5 text-center">Linked</th>
                <th className="px-3 py-2.5 text-center text-[#059669]">Indexed (in RAM)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {IO_TABLE.map((row) => (
                <tr key={row.op}>
                  <td className="px-3.5 py-2.5 font-sans font-medium text-[#0A0A0A]">{row.op}</td>
                  <td className="px-3 py-2.5 text-center text-[#52525B]">{row.contig}</td>
                  <td className="px-3 py-2.5 text-center text-[#52525B]">{row.linked}</td>
                  <td className="px-3 py-2.5 text-center font-bold text-[#059669]">{row.indexed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">
          Because the FCB and index block stay in memory, Indexed allocation avoids shifting data or walking linked lists — only 0–1 disk I/O per change.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="inline-flex rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5">
        {(['contiguous', 'linked', 'indexed'] as FileAlgo[]).map((a) => (
          <button
            key={a}
            onClick={() => setAlgo(a)}
            className={`rounded-full px-3.5 py-1 text-xs font-medium capitalize ${
              algo === a ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B]'
            }`}
          >
            {a}
          </button>
        ))}
      </div>

      {/* 50-block disk map */}
      <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
        {Array.from({ length: totalBlocks }, (_, b) => {
          const isFreeOriginally = allocation.freeSet.has(b);
          const owner = allocation.blockOwner.get(b);
          const cls = owner?.isIndex
            ? 'border-[#10B981] bg-[#10B981] text-white font-bold'
            : owner
              ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white font-semibold'
              : isFreeOriginally
                ? 'border-[#CBD5E1] bg-white text-[#0A0A0A]'
                : 'border-[#E5E7EB] bg-[#F1F2F4] text-[#9CA3AF]';
          return (
            <div
              key={b}
              title={owner ? `${owner.file}${owner.isIndex ? ' (Index Block)' : ''}` : isFreeOriginally ? 'Free block' : 'Used before allocation'}
              className={`h-10 rounded-md border flex flex-col items-center justify-center font-mono text-[10px] leading-tight ${cls}`}
            >
              <span>{b}</span>
              {owner && <span className="text-[8px] opacity-85">{owner.isIndex ? 'IDX' : owner.file.replace('File', 'F')}</span>}
            </div>
          );
        })}
      </div>

      {/* Updated FAT */}
      <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white">
        <table className="w-full font-mono text-xs">
          <thead className="border-b border-[#E5E7EB] bg-[#F8F9FA] text-[10px] uppercase text-[#6B7280]">
            <tr>
              <th className="px-3 py-2 text-left">File</th>
              <th className="px-2 py-2 text-center">Blocks</th>
              {algo === 'indexed' && <th className="px-2 py-2 text-center">Index</th>}
              <th className="px-3 py-2 text-left">Allocated Map</th>
              <th className="px-3 py-2 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {allocation.fat.map((row) => (
              <tr key={row.file}>
                <td className="px-3 py-2 font-bold text-[#0A0A0A]">{row.file}</td>
                <td className="px-2 py-2 text-center">{row.need}</td>
                {algo === 'indexed' && <td className="px-2 py-2 text-center text-[#059669] font-bold">{row.indexBlock ?? '—'}</td>}
                <td className="px-3 py-2 text-[#52525B]">{row.blocks}</td>
                <td className={`px-3 py-2 text-right font-semibold ${row.status === 'Allocated' ? 'text-[#059669]' : 'text-[#EF4444]'}`}>
                  {row.status}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
