import React, { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { BLUEPRINT_DELIVERABLES } from '../data/blueprintData';
import { soundEngine } from '../utils/soundEngine';

interface ProductionBlueprintModalProps {
  onClose: () => void;
}

export const ProductionBlueprintModal: React.FC<ProductionBlueprintModalProps> = ({
  onClose,
}) => {
  const [activeId, setActiveId] = useState(BLUEPRINT_DELIVERABLES[0].id);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const current =
    BLUEPRINT_DELIVERABLES.find((d) => d.id === activeId) ?? BLUEPRINT_DELIVERABLES[0];

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    soundEngine.playClick();
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#05070d]/95 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10 bg-[#080c15]">
        <div>
          <h2 className="text-lg font-display font-bold text-white tracking-tight">
            Track 2 Agentic System Blueprint & Safety Evaluation
          </h2>
          <p className="text-xs text-slate-400">
            Multi-Agent Architecture · Gemini Function Calling · 56-Case AR/EN Safety Benchmark · Opt-In Privacy
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 whitespace-nowrap"
        >
          <X className="w-3.5 h-3.5" />
          Close Blueprint
        </button>
      </div>

      {/* Deliverable Tab Strip */}
      <div className="flex items-center gap-1.5 px-6 py-3 border-b border-white/10 bg-[#0a0f1a] overflow-x-auto">
        {BLUEPRINT_DELIVERABLES.map((del) => (
          <button
            key={del.id}
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setActiveId(del.id);
            }}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              del.id === activeId
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:text-white hover:bg-white/10'
            }`}
          >
            {del.shortTitle}
          </button>
        ))}
      </div>

      {/* Deliverable Content */}
      <div className="flex-1 overflow-y-auto px-6 py-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="space-y-2 pb-6 border-b border-white/10">
            <h3 className="text-2xl md:text-3xl font-display font-bold text-white">
              {current.title}
            </h3>
            <p className="text-sm md:text-base text-slate-300 leading-relaxed max-w-3xl">
              {current.summary}
            </p>
          </div>

          <div className="space-y-8">
            {current.sections.map((sec, idx) => (
              <section key={sec.heading} className="space-y-3">
                <h4 className="text-lg font-display font-semibold text-amber-300">
                  {sec.heading}
                </h4>
                <p className="text-sm text-slate-200 leading-relaxed">{sec.body}</p>

                {sec.items && sec.items.length > 0 && (
                  <ul className="space-y-2.5 pt-1">
                    {sec.items.map((item) => (
                      <li
                        key={item}
                        className="text-sm text-slate-300 leading-relaxed pl-4 relative before:content-[''] before:absolute before:left-0 before:top-2.5 before:w-1.5 before:h-1.5 before:rounded-full before:bg-amber-400/75"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                )}

                {sec.codeBlock && (
                  <div className="relative rounded-xl border border-white/12 bg-[#0c1220] overflow-hidden mt-3">
                    <div className="flex items-center justify-between px-4 py-2 border-b border-white/10 bg-white/[0.02]">
                      <span className="text-xs text-slate-400">Ready-to-use specification</span>
                      <button
                        type="button"
                        onClick={() => copyText(`${current.id}-${idx}`, sec.codeBlock!)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md text-slate-200 hover:bg-white/10"
                      >
                        {copiedKey === `${current.id}-${idx}` ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="p-4 text-xs font-mono text-slate-200 whitespace-pre-wrap leading-relaxed overflow-x-auto">
                      {sec.codeBlock}
                    </pre>
                  </div>
                )}
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
