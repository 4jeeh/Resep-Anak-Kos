/**
 * @fileoverview Tab Component: GachaSaldo
 * Interactive budget slider grounded in the active region's cost-of-living index.
 * Always outputs Dual-Solution recommendations:
 * - Option A: Ready-to-Eat Street/Campus Food nearby with realistic price breakdown
 * - Option B: Cook-in-Dorm raw warung grocery breakdown + cooking steps
 */

import { memo, useState } from 'react';
import { Dices, Store, ChefHat, MapPin, Timer, Sparkles } from 'lucide-react';
import {
  formatRegionalCurrency,
  generateGroundedDualSolution
} from '../../utils/rateLimiter.js';

const GachaSaldo = memo(function GachaSaldo({
  currentRegion,
  lang,
  rollRegionalGacha,
  isLoading,
  onStartCookingTimer,
  onOpenRegionModal
}) {
  const isEn = lang === 'en';
  const [budgetByRegion, setBudgetByRegion] = useState({});
  const [aiOverrideByKey, setAiOverrideByKey] = useState({});

  const activeBudget =
    budgetByRegion[currentRegion.id] !== undefined
      ? budgetByRegion[currentRegion.id]
      : currentRegion.defaultBudget;

  const cacheKey = `${currentRegion.id}:${lang}:${activeBudget}`;
  const dualResult =
    aiOverrideByKey[cacheKey] ||
    generateGroundedDualSolution({
      budget: activeBudget,
      regionId: currentRegion.id,
      lang
    });

  const handleSliderChange = (val) => {
    const num = Number(val);
    setBudgetByRegion((prev) => ({ ...prev, [currentRegion.id]: num }));
  };

  const handleRollGacha = async () => {
    if (isLoading) return;
    const res = await rollRegionalGacha(activeBudget);
    if (res) {
      setAiOverrideByKey((prev) => ({ ...prev, [cacheKey]: res }));
    }
  };

  const quickPresets =
    currentRegion.currency === 'IDR'
      ? [7000, 10000, 15000, 25000]
      : [3, 5, 8, 15];

  return (
    <div className="flex flex-col items-center justify-start space-y-5 w-full text-left">
      <div className="w-full bg-[#FFFDF7] rounded-2xl border-2 border-[#1E293B] p-5 text-center">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-black text-[#1E293B]/80 flex items-center gap-1">
            <MapPin size={14} className="text-[#D2142A]" />
            {isEn ? 'Regional Price Index:' : 'Standar Harga Daerah:'}{' '}
            <button
              type="button"
              onClick={onOpenRegionModal}
              className="underline text-[#D2142A] hover:text-[#1E293B] cursor-pointer font-black"
            >
              {currentRegion.shortName}
            </button>
          </span>
          <span className="text-xs font-bold text-[#00893A] tabular-nums">
            {isEn ? currentRegion.costIndexLabelEn : currentRegion.costIndexLabel}
          </span>
        </div>

        <label
          htmlFor="budget-slider"
          className="block text-[#1E293B] font-black text-base sm:text-lg mb-2"
        >
          {isEn ? 'Your Remaining Meal Budget:' : 'Atur Sisa Budget Makanmu:'}
        </label>

        <div className="text-4xl sm:text-5xl font-black text-[#00893A] tabular-nums mb-4 bg-white inline-block px-6 py-2 rounded-2xl border-2 border-[#1E293B]">
          {formatRegionalCurrency(activeBudget, currentRegion)}
        </div>

        <input
          id="budget-slider"
          type="range"
          min={currentRegion.minBudget}
          max={currentRegion.maxBudget}
          step={currentRegion.stepBudget}
          value={activeBudget}
          onChange={(e) => handleSliderChange(e.target.value)}
          className="w-full h-3 bg-white rounded-lg appearance-none cursor-pointer accent-[#D2142A] border-2 border-[#1E293B]/30"
        />

        <div className="flex justify-between text-xs font-black text-[#1E293B]/75 mt-1.5 px-1 tabular-nums">
          <span>{formatRegionalCurrency(currentRegion.minBudget, currentRegion)}</span>
          <span>{formatRegionalCurrency(currentRegion.maxBudget, currentRegion)}</span>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {quickPresets.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => handleSliderChange(preset)}
              className={`rounded-full px-3.5 py-1 text-xs font-black border-2 transition-colors cursor-pointer tabular-nums ${
                Number(activeBudget) === preset
                  ? 'bg-[#FBCF0A] border-[#1E293B] text-[#1E293B]'
                  : 'bg-white border-[#1E293B]/20 text-[#1E293B]/80 hover:border-[#1E293B]'
              }`}
            >
              {formatRegionalCurrency(preset, currentRegion)}
            </button>
          ))}
        </div>

        <div className="mt-5">
          <button
            type="button"
            onClick={handleRollGacha}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2.5 text-base sm:text-lg font-black text-white bg-[#D2142A] px-8 py-3 rounded-full border-2 border-[#1E293B] hover:bg-[#b01123] transition-colors cursor-pointer disabled:opacity-70"
          >
            <Dices size={22} className={isLoading ? 'animate-spin' : ''} />
            <span>
              {isLoading
                ? isEn
                  ? 'Calculating Local Prices...'
                  : 'Menghitung Harga Warung...'
                : isEn
                  ? 'Roll Realistic Meal Options!'
                  : 'Gacha Solusi Makan Realistis!'}
            </span>
          </button>
        </div>
      </div>

      {dualResult && (
        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-white border-2 border-[#1E293B] p-5 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FBCF0A] border-2 border-[#1E293B] px-3 py-1 text-xs font-black text-[#1E293B] mb-3">
                <Store size={14} className="text-[#D2142A]" />
                <span>{dualResult.optionA.label}</span>
              </div>
              <h3 className="text-lg sm:text-xl font-black text-[#1E293B] leading-snug">
                {dualResult.optionA.title}
              </h3>
              <p className="mt-1 text-xs font-black text-[#D2142A]">
                {dualResult.optionA.place}
              </p>
              <div className="mt-3 rounded-xl bg-[#FFFDF7] border-2 border-[#1E293B]/20 p-3.5 text-xs sm:text-sm font-bold text-[#1E293B] leading-relaxed tabular-nums">
                {dualResult.optionA.breakdown}
              </div>
            </div>
            <p className="mt-3 text-[11px] font-bold text-[#1E293B]/70">
              {isEn
                ? `Verified against ${currentRegion.shortName} student street-food prices.`
                : `Sesuai standar harga warung/kaki lima mahasiswa di ${currentRegion.shortName}.`}
            </p>
          </div>

          <div className="rounded-2xl bg-white border-2 border-[#00893A] p-5 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#00893A] px-3 py-1 text-xs font-black text-white mb-3">
                <ChefHat size={14} />
                <span>{dualResult.optionB.label}</span>
              </div>
              <h3 className="text-lg sm:text-xl font-black text-[#00893A] leading-snug">
                {dualResult.optionB.title}
              </h3>
              <div className="mt-3 rounded-xl bg-[#00893A]/10 border-2 border-[#00893A]/30 p-3.5 text-xs sm:text-sm font-bold text-[#1E293B] leading-relaxed tabular-nums">
                {dualResult.optionB.breakdown}
              </div>
              <p className="mt-2.5 text-xs font-bold text-[#1E293B]/85 leading-relaxed">
                <strong className="text-[#1E293B]">
                  {isEn ? 'Quick Prep: ' : 'Cara Masak: '}
                </strong>
                {dualResult.optionB.steps}
              </p>
            </div>

            <div className="mt-4 rounded-xl bg-[#1E293B]/5 px-3 py-2.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#00893A] flex items-center gap-1">
                <Sparkles size={13} />
                {isEn ? 'Saves leftover cash!' : 'Lebih hemat & higienis!'}
              </span>
              <button
                type="button"
                onClick={() => onStartCookingTimer(180, dualResult.optionB.title)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1E293B] px-3.5 py-1.5 text-xs font-black text-white hover:bg-[#00893A] transition-colors cursor-pointer"
              >
                <Timer size={13} />
                <span>{isEn ? '3m Timer' : 'Timer Masak'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

export default GachaSaldo;
