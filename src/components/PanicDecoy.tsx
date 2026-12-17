import {BookOpen} from 'lucide-react';

interface PanicDecoyProps {
  onRestore: () => void;
  panicKey: string;
}

export function PanicDecoy({onRestore, panicKey}: PanicDecoyProps) {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#f8fafc] text-[#0f172a]">
      <header className="border-b border-slate-200 bg-white px-6 py-3.5">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-slate-700" />
            <span className="text-sm font-semibold text-slate-900">
              HIST-204 · Modern World History Seminar Notes
            </span>
          </div>
          <button
            type="button"
            onClick={onRestore}
            className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            Exit Preview ({panicKey})
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-10 leading-relaxed">
        <p className="text-xs font-medium text-slate-500">Module 04 · Industrialization & Global Trade</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          Railways, Maritime Telegraphs, and 19th-Century Commodity Networks
        </h1>

        <div className="mt-6 space-y-5 text-sm text-slate-700">
          <p>
            Between 1850 and 1900, steam-powered transport and submarine telegraph cables reduced intercontinental
            communication latency from several weeks to minutes. Port cities adapted by standardizing customs
            ledgers, freight bills, and commodity grading scales.
          </p>

          <h2 className="pt-2 text-lg font-semibold text-slate-900">Key Seminar Discussion Questions</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              How did standardized railway time zones reshape regional scheduling and commercial banking practices?
            </li>
            <li>
              Compare the capital requirements of transcontinental rail lines with early oceanic cable consortia.
            </li>
            <li>
              Identify two primary-source merchant accounts illustrating price convergence in grain markets.
            </li>
          </ul>

          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900">Assigned Reading Summary</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Chapters 7–9 cover telegraph clearinghouses, metric standardization treaties, and municipal port
              electrification projects. Prepare a 300-word synthesis prior to Thursday&apos;s seminar review.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
