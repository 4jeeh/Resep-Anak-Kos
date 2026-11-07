/**
 * @fileoverview Modal: RegionModal
 * Accessible native <dialog closedby="any"> selector for Indonesian & Global
 * boarding-house / college dorm regions with local price benchmarks.
 */

import { useEffect, useRef } from 'react';
import { MapPin, Check, Globe, Utensils, X } from 'lucide-react';

export default function RegionModal({
  isOpen,
  onClose,
  allRegions,
  currentRegionId,
  onSelectRegion,
  lang
}) {
  const dialogRef = useRef(null);
  const isEn = lang === 'en';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleDialogClick = (event) => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const isInDialog =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (!isInDialog) {
      dialog.close();
    }
  };

  const idRegions = allRegions.filter((r) => r.country === 'ID');
  const globalRegions = allRegions.filter((r) => r.country === 'GLOBAL');

  return (
    <dialog
      ref={dialogRef}
      {...{ closedby: 'any' }}
      aria-labelledby="region-modal-title"
      onClose={onClose}
      onClick={handleDialogClick}
      className="w-[94vw] max-w-2xl rounded-2xl bg-[#FFFDF7] p-0 text-[#1E293B] border-2 border-[#1E293B]"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4 rounded-xl bg-[#1E293B]/5 p-4">
          <div className="text-left">
            <h2
              id="region-modal-title"
              className="text-xl sm:text-2xl font-black text-[#D2142A] tracking-tight flex items-center gap-2"
            >
              <MapPin size={22} className="text-[#D2142A] shrink-0" />
              {isEn ? 'Select Your Dorm Region' : 'Pilih Daerah Kos Kamu'}
            </h2>
            <p className="mt-1 text-sm font-bold text-[#1E293B]/80">
              {isEn
                ? 'Grounds AI recipes and budget calculations to real local warung & street food prices.'
                : 'Menyesuaikan rekomendasi AI & kalkulasi harga bahan warung sesuai biaya hidup nyata di kotamu.'}
            </p>
          </div>
          <form method="dialog">
            <button
              type="submit"
              aria-label={isEn ? 'Close region selector' : 'Tutup pilihan daerah'}
              className="rounded-xl p-2 text-[#1E293B]/70 hover:bg-[#1E293B]/10 hover:text-[#1E293B] transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>
          </form>
        </div>

        <div className="mt-5 max-h-[62vh] overflow-y-auto pr-1 space-y-5 text-left">
          <div>
            <h3 className="text-sm font-black text-[#00893A] mb-3 flex items-center gap-2">
              <Utensils size={16} />
              {isEn ? 'Indonesia: Boarding House Cities (IDR)' : 'Indonesia: Kota Anak Kos (Rupiah)'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {idRegions.map((reg) => {
                const isSelected = reg.id === currentRegionId;
                return (
                  <button
                    key={reg.id}
                    type="button"
                    onClick={() => {
                      onSelectRegion(reg.id);
                      onClose();
                    }}
                    className={`flex flex-col justify-between rounded-xl p-3.5 text-left border-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#FBCF0A]/25 border-[#D2142A]'
                        : 'bg-white border-[#1E293B]/15 hover:border-[#00893A]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-black text-base text-[#1E293B]">
                          {reg.shortName}
                        </span>
                        {isSelected && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#D2142A] px-2.5 py-0.5 text-xs font-black text-white">
                            <Check size={12} /> {isEn ? 'Active' : 'Aktif'}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs font-bold text-[#00893A] tabular-nums">
                        {isEn ? reg.costIndexLabelEn : reg.costIndexLabel}
                      </p>
                      <p className="mt-1.5 text-xs font-semibold text-[#1E293B]/75 leading-relaxed">
                        {isEn ? reg.descriptionEn : reg.description}
                      </p>
                    </div>
                    <div className="mt-3 rounded-lg bg-[#1E293B]/5 px-2.5 py-1.5 flex flex-wrap gap-2 text-[11px] font-bold text-[#1E293B]/80 tabular-nums">
                      <span>
                        {isEn ? 'Noodle:' : 'Mie:'} Rp {reg.benchmarks.noodlePack.toLocaleString('id-ID')}
                      </span>
                      <span>·</span>
                      <span>
                        {isEn ? 'Egg:' : 'Telur:'} Rp {reg.benchmarks.eggSingle.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-black text-[#00893A] mb-3 flex items-center gap-2">
              <Globe size={16} />
              {isEn ? 'International: College Dorms (USD / GBP)' : 'Internasional: Dorm Mahasiswa Global'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {globalRegions.map((reg) => {
                const isSelected = reg.id === currentRegionId;
                return (
                  <button
                    key={reg.id}
                    type="button"
                    onClick={() => {
                      onSelectRegion(reg.id);
                      onClose();
                    }}
                    className={`flex flex-col justify-between rounded-xl p-3.5 text-left border-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#FBCF0A]/25 border-[#D2142A]'
                        : 'bg-white border-[#1E293B]/15 hover:border-[#00893A]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-black text-sm text-[#1E293B]">
                          {reg.shortName}
                        </span>
                        {isSelected && <Check size={16} className="text-[#D2142A] shrink-0" />}
                      </div>
                      <p className="mt-1 text-xs font-bold text-[#00893A] tabular-nums">
                        {isEn ? reg.costIndexLabelEn : reg.costIndexLabel}
                      </p>
                      <p className="mt-1.5 text-xs font-semibold text-[#1E293B]/75 leading-relaxed">
                        {isEn ? reg.descriptionEn : reg.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between rounded-xl bg-[#1E293B]/5 px-4 py-3">
          <p className="text-xs font-bold text-[#1E293B]/70">
            {isEn
              ? 'Saved in browser cookie (user_region) & localStorage.'
              : 'Tersimpan otomatis di cookie (user_region) & localStorage.'}
          </p>
          <form method="dialog">
            <button
              type="submit"
              className="rounded-full bg-[#1E293B] px-5 py-2 text-xs font-black text-white hover:bg-[#D2142A] transition-colors cursor-pointer"
            >
              {isEn ? 'Done' : 'Selesai'}
            </button>
          </form>
        </div>
      </div>
    </dialog>
  );
}
