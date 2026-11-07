/**
 * @fileoverview Dorm Chef (Resep Anak Kos) - Root Application Component
 *
 * Modularized architecture combining:
 * 1. Indomie Retro-Pop Palette (#D2142A, #FBCF0A, #00893A, #FFFDF7, #1E293B)
 * 2. Regional Cost-of-Living Grounding Engine (Cookie + localStorage)
 * 3. Serverless Zero-Cost AI Gateway (/api/chef) + 115+ Offline Regional Recipes
 * 4. 3-Minute Web Audio API Instant Noodle Timer & BYOK Modal
 */

import { useState, useEffect, useCallback } from 'react';
import { Sparkles, MapPin, UtensilsCrossed, Wallet, Bot, Timer } from 'lucide-react';

import Header from './components/common/Header';
import TabNav from './components/common/TabNav';
import Footer from './components/common/Footer';

import MenuDarurat from './components/tabs/MenuDarurat';
import GachaSaldo from './components/tabs/GachaSaldo';
import DukunDapur from './components/tabs/DukunDapur';

import RegionModal from './components/modals/RegionModal';
import CookingTimer from './components/modals/CookingTimer';
import ApiKeyModal from './components/modals/ApiKeyModal';

import { useRegionCookie } from './hooks/useRegionCookie';
import { useChefChat } from './hooks/useChefChat';
import { useAudioTimer } from './hooks/useAudioTimer';
import defaultRecipes from './data/defaultRecipes.json';

export default function App() {
  const [view, setView] = useState('landing');
  const [activeTab, setActiveTab] = useState('menu');
  const [isIdle, setIsIdle] = useState(false);

  const [isRegionModalOpen, setIsRegionModalOpen] = useState(false);
  const [isTimerModalOpen, setIsTimerModalOpen] = useState(false);
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);

  const {
    regionId,
    setRegionId,
    currentRegion,
    allRegions,
    lang,
    toggleLang,
    byokKey,
    setByokKey
  } = useRegionCookie();

  const {
    isLoading,
    lastSource,
    sendChefMessage,
    rollRegionalGacha,
    moderateRecipe
  } = useChefChat({
    regionId,
    lang,
    byokKey
  });

  const timerState = useAudioTimer(180);
  const isEn = lang === 'en';

  const [chatMessages, setChatMessages] = useState(() => {
    try {
      const saved = localStorage.getItem('dukun_chat');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore
    }
    return [
      {
        role: 'model',
        isDefaultWelcome: true,
        parts: [
          {
            text: `Halo pejuang kos di ${currentRegion.shortName}! Sebutin sisa uangmu (misal "tinggal 10rb" atau "15 ribu") atau bahan sisa yang ada di kamar kosmu. Aku bakal kasih Opsi A (Beli Jadi di sekitar kos) dan Opsi B (Masak Sendiri pakai patokan harga warung lokal)!`
          }
        ]
      }
    ];
  });

  useEffect(() => {
    try {
      localStorage.setItem('dukun_chat', JSON.stringify(chatMessages));
    } catch {
      // Ignore
    }
  }, [chatMessages]);

  useEffect(() => {
    let timeout;
    const resetIdleTimer = () => {
      setIsIdle(false);
      clearTimeout(timeout);
      timeout = setTimeout(() => setIsIdle(true), 3000);
    };

    window.addEventListener('mousemove', resetIdleTimer, { passive: true });
    window.addEventListener('keydown', resetIdleTimer, { passive: true });
    window.addEventListener('click', resetIdleTimer, { passive: true });

    resetIdleTimer();

    return () => {
      clearTimeout(timeout);
      window.removeEventListener('mousemove', resetIdleTimer);
      window.removeEventListener('keydown', resetIdleTimer);
      window.removeEventListener('click', resetIdleTimer);
    };
  }, []);

  const handleStartCookingTimer = useCallback(
    (seconds = 180, recipeTitle = '') => {
      timerState.startTimer(seconds, recipeTitle);
      setIsTimerModalOpen(true);
    },
    [timerState]
  );

  const openFeatureTab = (tabId) => {
    setActiveTab(tabId);
    setView('featureMenu');
  };

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#FFFDF7] flex flex-col justify-between isolate">
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed -top-[32%] -left-[10%] w-[140%] h-[68%] bg-[#FBCF0A] rounded-[100%] -rotate-6 -z-20 transition-transform duration-[4000ms] ease-in-out ${
          isIdle ? 'translate-y-3 scale-[1.02]' : 'translate-y-0 scale-100'
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed -top-[36%] -left-[15%] w-[122%] h-[62%] bg-[#D2142A] rounded-[100%] -rotate-3 -z-10 transition-transform duration-[5000ms] ease-in-out ${
          isIdle ? 'translate-y-6 translate-x-2 scale-[1.03]' : 'translate-y-0 translate-x-0 scale-100'
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed -bottom-[42%] -right-[15%] w-[150%] h-[68%] bg-[#00893A] rounded-[100%] rotate-12 -z-20 transition-transform duration-[6000ms] ease-in-out ${
          isIdle ? '-translate-y-5 -translate-x-3 scale-[1.04]' : 'translate-y-0 translate-x-0 scale-100'
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed -bottom-[36%] -right-[5%] w-[112%] h-[48%] bg-[#FBCF0A] rounded-[100%] -rotate-6 -z-10 transition-transform duration-[4500ms] ease-in-out ${
          isIdle ? '-translate-y-3 scale-[1.02]' : 'translate-y-0 scale-100'
        }`}
      />

      <Header
        currentRegion={currentRegion}
        lang={lang}
        onToggleLang={toggleLang}
        onOpenRegionModal={() => setIsRegionModalOpen(true)}
        onOpenTimerModal={() => setIsTimerModalOpen(true)}
        onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
        timerState={timerState}
        byokActive={Boolean(byokKey)}
        view={view}
        onGoHome={() => setView('landing')}
      />

      <main className="relative z-10 flex flex-col items-center justify-center p-4 sm:p-7 md:p-10 bg-[#FFFDF7] rounded-[2rem] border-4 border-[#1E293B] w-[95%] sm:w-11/12 max-w-4xl mx-auto my-2 text-center min-h-[68vh]">
        {view === 'landing' ? (
          <div className="flex flex-col items-center justify-center w-full py-4">
            <div className="flex items-center justify-center mb-4 relative w-28 h-28 sm:w-32 sm:h-32">
              <svg
                viewBox="0 0 100 100"
                className="w-full h-full relative z-10"
                xmlns="http://www.w3.org/2000/svg"
                role="img"
                aria-label={isEn ? 'Dorm Chef Noodle Bowl' : 'Mangkuk Mie Resep Anak Kos'}
              >
                <path
                  d="M 20 50 Q 30 25 50 35 T 80 50"
                  fill="none"
                  stroke="#FBCF0A"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <path
                  d="M 30 50 Q 40 15 60 25 T 90 50"
                  fill="none"
                  stroke="#FBCF0A"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <rect
                  x="75"
                  y="15"
                  width="4.5"
                  height="40"
                  rx="2"
                  transform="rotate(25 75 15)"
                  fill="#00893A"
                />
                <rect
                  x="85"
                  y="20"
                  width="4.5"
                  height="40"
                  rx="2"
                  transform="rotate(25 85 20)"
                  fill="#00893A"
                />
                <path d="M 10 55 A 40 40 0 0 0 90 55 Z" fill="#D2142A" />
                <line
                  x1="14"
                  y1="55"
                  x2="86"
                  y2="55"
                  stroke="#FFFDF7"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <h1 className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tight uppercase leading-[0.95]">
              <span className="block text-[#D2142A]">
                {isEn ? 'DORM CHEF' : 'RESEP'}
              </span>
              <span className="block text-[#00893A] mt-1">
                {isEn ? 'ANAK KOS' : 'ANAK KOS'}
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-sm sm:text-base font-bold text-[#1E293B] leading-relaxed">
              {isEn
                ? `Realistic student survival meals & street-food grounding for ${currentRegion.shortName} (${currentRegion.costIndexLabelEn}). Dual-solution advice: buy ready-to-eat or cook in your dorm.`
                : `Panduan makan & resep bertahan hidup mahasiswa sesuai harga nyata di ${currentRegion.shortName} (${currentRegion.costIndexLabel}). Lengkap dengan Opsi Beli Jadi & Masak Sendiri!`}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setView('featureMenu')}
                className="inline-flex items-center justify-center gap-2.5 text-base sm:text-xl font-black text-[#1E293B] bg-[#FBCF0A] px-7 sm:px-9 py-3.5 rounded-full border-2 border-[#1E293B] hover:bg-[#f2c400] transition-colors cursor-pointer"
              >
                <Sparkles size={22} className="text-[#D2142A] shrink-0" />
                <span>
                  {isEn ? 'Survive with Flavor: Start Now' : 'Bertahan Hidup dengan Rasa'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsRegionModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 text-sm sm:text-base font-black text-[#1E293B] bg-white px-5 py-3.5 rounded-full border-2 border-[#1E293B] hover:bg-[#00893A] hover:text-white transition-colors cursor-pointer"
              >
                <MapPin size={18} className="text-[#D2142A] shrink-0" />
                <span>
                  {isEn
                    ? `Region: ${currentRegion.shortName}`
                    : `Daerah Kos: ${currentRegion.shortName}`}
                </span>
              </button>
            </div>

            <div className="mt-8 w-full grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
              <button
                type="button"
                onClick={() => openFeatureTab('menu')}
                className="rounded-2xl bg-white border-2 border-[#1E293B]/20 hover:border-[#D2142A] p-4 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 font-black text-sm text-[#D2142A]">
                  <UtensilsCrossed size={17} />
                  <span>
                    {isEn
                      ? `${defaultRecipes.length}+ Survival Recipes`
                      : `${defaultRecipes.length}+ Menu Darurat`}
                  </span>
                </div>
                <p className="mt-1 text-xs font-bold text-[#1E293B]/80">
                  {isEn
                    ? 'Search by ingredient, filter by city, and run the 3m noodle timer.'
                    : 'Cari bahan sisa, filter sesuai kota kos, lengkap dengan stopwatch masak.'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => openFeatureTab('gacha')}
                className="rounded-2xl bg-white border-2 border-[#1E293B]/20 hover:border-[#00893A] p-4 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 font-black text-sm text-[#00893A]">
                  <Wallet size={17} />
                  <span>{isEn ? 'Dual-Option Budget Gacha' : 'Gacha Saldo 2 Solusi'}</span>
                </div>
                <p className="mt-1 text-xs font-bold text-[#1E293B]/80">
                  {isEn
                    ? 'Compare street food vs. raw grocery breakdown for your exact cash.'
                    : 'Bandingkan Opsi Beli Jadi vs. Belanja Eceran Warung sesuai isi dompet.'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => openFeatureTab('dukun')}
                className="rounded-2xl bg-white border-2 border-[#1E293B]/20 hover:border-[#1E293B] p-4 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 font-black text-sm text-[#1E293B]">
                  <Bot size={17} />
                  <span>{isEn ? 'Regional Dorm Chef AI' : 'Dukun Dapur Regional AI'}</span>
                </div>
                <p className="mt-1 text-xs font-bold text-[#1E293B]/80">
                  {isEn
                    ? 'Serverless Gemini 2.5 Flash grounded in local prices with offline fallback.'
                    : 'AI Serverless paham harga warung lokal, anti-bocor API key & anti-error.'}
                </p>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-start w-full">
            <TabNav
              activeTab={activeTab}
              onSelectTab={setActiveTab}
              lang={lang}
              recipeCount={defaultRecipes.length}
            />

            <div className="w-full flex-grow flex flex-col items-center justify-start">
              {activeTab === 'menu' && (
                <MenuDarurat
                  currentRegion={currentRegion}
                  lang={lang}
                  moderateRecipe={moderateRecipe}
                  onStartCookingTimer={handleStartCookingTimer}
                />
              )}
              {activeTab === 'gacha' && (
                <GachaSaldo
                  currentRegion={currentRegion}
                  lang={lang}
                  rollRegionalGacha={rollRegionalGacha}
                  isLoading={isLoading}
                  onStartCookingTimer={handleStartCookingTimer}
                  onOpenRegionModal={() => setIsRegionModalOpen(true)}
                />
              )}
              {activeTab === 'dukun' && (
                <DukunDapur
                  messages={chatMessages}
                  setMessages={setChatMessages}
                  currentRegion={currentRegion}
                  lang={lang}
                  sendChefMessage={sendChefMessage}
                  isLoading={isLoading}
                  lastSource={lastSource}
                  onOpenRegionModal={() => setIsRegionModalOpen(true)}
                />
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setView('landing')}
                className="text-xs sm:text-sm font-black text-[#1E293B] bg-white px-6 py-2 rounded-full border-2 border-[#1E293B] hover:bg-[#FBCF0A]/30 transition-colors cursor-pointer"
              >
                {isEn ? 'Back to Home' : 'Kembali ke Beranda'}
              </button>
              <button
                type="button"
                onClick={() => setIsTimerModalOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black text-white bg-[#00893A] px-5 py-2 rounded-full border-2 border-[#1E293B] hover:bg-[#007030] transition-colors cursor-pointer"
              >
                <Timer size={15} />
                <span>
                  {isEn ? 'Open 3-Min Noodle Timer' : 'Buka Stopwatch Masak 3 Menit'}
                </span>
              </button>
            </div>
          </div>
        )}
      </main>

      <Footer lang={lang} currentRegion={currentRegion} />

      <RegionModal
        isOpen={isRegionModalOpen}
        key={`region-${regionId}`}
        onClose={() => setIsRegionModalOpen(false)}
        allRegions={allRegions}
        currentRegionId={regionId}
        onSelectRegion={setRegionId}
        lang={lang}
      />

      <CookingTimer
        isOpen={isTimerModalOpen}
        onClose={() => setIsTimerModalOpen(false)}
        timerState={timerState}
        lang={lang}
      />

      <ApiKeyModal
        isOpen={isApiKeyModalOpen}
        key={`apikey-${byokKey}`}
        onClose={() => setIsApiKeyModalOpen(false)}
        byokKey={byokKey}
        onSaveKey={setByokKey}
        lang={lang}
      />
    </div>
  );
}
