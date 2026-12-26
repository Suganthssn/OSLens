import React, { useRef, useState } from 'react';
import { CheckCircle2, Download, Printer, RotateCcw, Upload, XCircle } from 'lucide-react';
import { ACADEMIC_UNITS } from '../../data/academicUnits';
import { useProgressStore } from '../../store/useProgressStore';

function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const NotesToolsSection: React.FC = () => {
  const notes = useProgressStore((s) => s.notes);
  const saveNote = useProgressStore((s) => s.saveNote);
  const exportJson = useProgressStore((s) => s.exportJson);
  const importJson = useProgressStore((s) => s.importJson);
  const resetAll = useProgressStore((s) => s.resetAll);
  const xp = useProgressStore((s) => s.xp);
  const revisedCount = useProgressStore((s) => s.revisedQuestions.length);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const generalNote = notes['general'] ?? '';

  const handleExportMarkdown = () => {
    const formulaLines = ACADEMIC_UNITS.flatMap((u) => [
      `### ${u.label} — ${u.title}`,
      ...u.notes.formulas.map((f) => `- \`${f}\``),
      '',
    ]);
    const md = [
      '# OSLens — Personal Notes & Formula Sheet',
      '',
      '## My Notes',
      generalNote.trim() || '_No personal notes yet._',
      '',
      '## Formula Sheet',
      '',
      ...formulaLines,
    ].join('\n');
    downloadTextFile('oslens-notes.md', md, 'text/markdown;charset=utf-8');
    setStatus({ kind: 'ok', text: 'Exported oslens-notes.md.' });
  };

  const handleExportJson = () => {
    downloadTextFile('oslens-progress.json', exportJson(), 'application/json;charset=utf-8');
    setStatus({ kind: 'ok', text: 'Exported oslens-progress.json.' });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      const res = importJson(raw);
      if (res.ok) {
        setStatus({ kind: 'ok', text: 'Progress imported successfully.' });
      } else {
        setStatus({ kind: 'err', text: res.error ?? 'Invalid JSON file.' });
      }
    } catch {
      setStatus({ kind: 'err', text: 'Could not read the selected file.' });
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmReset = () => {
    resetAll();
    setConfirmReset(false);
    setStatus({ kind: 'ok', text: 'All local progress and notes cleared.' });
  };

  return (
    <div className="space-y-6">
      {/* Personal Notes + Export Markdown */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#0A0A0A]">Personal Notes</h2>
            <p className="text-xs text-[#52525B]">Saved automatically in your browser’s localStorage.</p>
          </div>
          <button onClick={handleExportMarkdown} className="btn-pill-soft text-xs py-1.5 px-3.5">
            <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
            Export Markdown
          </button>
        </div>
        <textarea
          value={generalNote}
          onChange={(e) => saveNote('general', e.target.value)}
          rows={5}
          placeholder="Jot down quick exam reminders, tricky tie-breaking rules, or questions to revisit…"
          aria-label="Personal study notes"
          className="w-full rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3 text-sm text-[#0A0A0A] placeholder:text-[#9CA3AF] focus:border-[#0A0A0A] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0A0A0A]/15"
        />
      </div>

      {/* Formula Sheet + Print */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#0A0A0A]">Formula Sheet</h2>
            <p className="text-xs text-[#52525B]">One-page printable summary across all five syllabus units.</p>
          </div>
          <button
            onClick={() => window.print()}
            className="btn-pill-soft text-xs py-1.5 px-3.5 print:hidden"
          >
            <Printer className="h-3.5 w-3.5" strokeWidth={1.5} />
            Print summary
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {ACADEMIC_UNITS.map((unit) => (
            <div key={unit.id} className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3.5 space-y-2">
              <div className="font-mono text-[11px] font-semibold text-[#0A0A0A]">
                {unit.label} · {unit.title}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {unit.notes.formulas.map((f) => (
                  <span
                    key={f}
                    className="rounded-full border border-[#E5E7EB] bg-white px-2.5 py-0.5 font-mono text-[11px] text-[#0A0A0A]"
                  >
                    {f}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Progress Backup & Reset */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#0A0A0A]">Progress Data</h2>
            <p className="text-xs text-[#52525B]">
              Currently stored locally: <strong className="font-mono text-[#0A0A0A]">{xp} XP</strong> ·{' '}
              <strong className="font-mono text-[#0A0A0A]">{revisedCount}</strong> revised questions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button onClick={handleExportJson} className="btn-pill-soft text-xs py-1.5 px-3.5">
              <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
              Export JSON
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="btn-pill-soft text-xs py-1.5 px-3.5"
            >
              <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
              Import JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
              aria-label="Import progress JSON file"
            />
            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#EF4444]/40 bg-white px-3.5 py-1.5 text-xs font-medium text-[#991B1B] hover:border-[#EF4444] hover:bg-[#EF4444]/[0.05] transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                Reset progress
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5">
                <button
                  onClick={handleConfirmReset}
                  className="rounded-full bg-[#EF4444] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#DC2626]"
                >
                  Confirm reset
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="btn-pill-soft text-xs py-1.5 px-3"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {status && (
          <div
            className={`inline-flex items-center gap-1.5 text-xs ${
              status.kind === 'ok' ? 'text-[#065F46]' : 'text-[#991B1B]'
            }`}
            role="status"
          >
            {status.kind === 'ok' ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={1.75} />
            ) : (
              <XCircle className="h-3.5 w-3.5 text-[#EF4444]" strokeWidth={1.75} />
            )}
            <span>{status.text}</span>
          </div>
        )}
      </div>
    </div>
  );
};
