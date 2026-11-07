/**
 * @fileoverview Component: TabNav
 * Segmented control navigation for the three core Dorm Chef modules.
 */

import { UtensilsCrossed, Wallet, Bot } from 'lucide-react';

export default function TabNav({ activeTab, onSelectTab, lang, recipeCount = 115 }) {
  const isEn = lang === 'en';

  const tabs = [
    {
      id: 'menu',
      label: isEn ? `Survival Menu (${recipeCount})` : `Menu Darurat (${recipeCount})`,
      icon: UtensilsCrossed
    },
    {
      id: 'gacha',
      label: isEn ? 'Budget Gacha' : 'Gacha Saldo',
      icon: Wallet
    },
    {
      id: 'dukun',
      label: isEn ? 'Dorm Chef AI' : 'Dukun Dapur AI',
      icon: Bot
    }
  ];

  return (
    <nav
      aria-label={isEn ? 'Feature Navigation' : 'Navigasi Fitur'}
      className="flex flex-col sm:flex-row items-center justify-center bg-[#FFFDF7] p-1.5 rounded-2xl sm:rounded-full border-2 border-[#1E293B] mb-6 w-full max-w-2xl gap-1.5 sm:gap-1"
    >
      {tabs.map((tab) => {
        const IconComponent = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelectTab(tab.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`flex-1 flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2.5 rounded-xl sm:rounded-full text-sm font-black transition-colors cursor-pointer ${
              isActive
                ? 'bg-[#D2142A] text-white'
                : 'text-[#1E293B]/80 hover:bg-[#FBCF0A]/30 hover:text-[#1E293B]'
            }`}
          >
            <IconComponent size={17} />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
