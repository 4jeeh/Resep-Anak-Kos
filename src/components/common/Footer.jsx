/**
 * @fileoverview Component: Footer
 * Displays privacy guarantee, regional cost-index grounding status, and GitHub link.
 */

import { ShieldCheck } from 'lucide-react';

export default function Footer({ lang, currentRegion }) {
  const isEn = lang === 'en';

  return (
    <footer className="w-full max-w-4xl mx-auto px-4 py-4 z-20 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-bold text-[#1E293B]">
      <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFDF7] border-2 border-[#1E293B]/20 px-3.5 py-1.5">
        <ShieldCheck size={14} className="text-[#00893A] shrink-0" />
        <span>
          {isEn
            ? `Serverless Protected · Grounded in ${currentRegion.shortName}`
            : `Serverless Aman · Harga Riil ${currentRegion.shortName}`}
        </span>
      </div>

      <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFDF7] border-2 border-[#1E293B]/20 px-3.5 py-1.5">
        <span>{isEn ? 'Crafted by' : 'Dibuat oleh'}</span>
        <a
          href="https://github.com/4jeeh/Resep-Anak-Kos"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-black text-[#D2142A] hover:underline"
        >
          <span>Jiddan Ibnu Ali (Jeh)</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            fill="currentColor"
            viewBox="0 0 16 16"
            aria-hidden="true"
          >
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.012 8.012 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
          </svg>
        </a>
      </div>
    </footer>
  );
}
