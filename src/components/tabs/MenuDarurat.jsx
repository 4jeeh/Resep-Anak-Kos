/**
 * @fileoverview Tab Component: MenuDarurat
 * Survival recipe directory (115+ recipes) with instant ingredient search,
 * regional filtering, custom recipe submission (with AI/offline safety moderation),
 * Ghost Login ownership deletion, and one-click Cooking Timer integration.
 */

import { memo, useState, useMemo } from 'react';
import {
  AlertCircle,
  Search,
  Trash2,
  UtensilsCrossed,
  Timer,
  MapPin,
  Clock,
  Plus,
  X,
  ChevronDown
} from 'lucide-react';
import defaultRecipes from '../../data/defaultRecipes.json';

const MenuDarurat = memo(function MenuDarurat({
  currentRegion,
  lang,
  moderateRecipe,
  onStartCookingTimer
}) {
  const isEn = lang === 'en';
  const [expandedId, setExpandedId] = useState(defaultRecipes[0]?.id || '1');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState('all');

  const [customRecipes, setCustomRecipes] = useState(() => {
    try {
      const saved = localStorage.getItem('custom_recipes');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed)
        ? parsed.filter((item) => item && typeof item === 'object' && typeof item.id === 'string')
        : [];
    } catch {
      return [];
    }
  });

  const [myRecipes, setMyRecipes] = useState(() => {
    try {
      const saved = localStorage.getItem('my_recipes');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
    } catch {
      return [];
    }
  });

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [toastError, setToastError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCost, setNewCost] = useState('8000');
  const [newCookTime, setNewCookTime] = useState('5');
  const [newSteps, setNewSteps] = useState('');

  const allRecipes = useMemo(
    () => [...customRecipes, ...defaultRecipes],
    [customRecipes]
  );

  const filteredRecipes = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return allRecipes.filter((recipe) => {
      if (filterMode === 'region' && recipe.region && recipe.region !== currentRegion.id) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        recipe.title,
        recipe.titleEn,
        recipe.desc,
        recipe.descEn,
        recipe.regionLabel,
        recipe.equipment,
        ...(recipe.keywords || []),
        ...(recipe.ingredients || []),
        ...(recipe.ingredientsEn || [])
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [allRecipes, filterMode, currentRegion.id, searchQuery]);

  const handleAddRecipe = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setToastError(null);

    const isSafe = await moderateRecipe({
      title: newTitle,
      desc: newDesc,
      steps: newSteps
    });
    setIsSubmitting(false);

    if (!isSafe) {
      setToastError(
        isEn
          ? 'Blocked: Recipe contains unsafe, illegal, or prohibited promotional content.'
          : 'Gagal: Resep mengandung unsur SARA, kekerasan, atau promosi ilegal!'
      );
      setTimeout(() => setToastError(null), 4000);
      return;
    }

    const uniqueId = `custom-${Date.now()}`;
    const formattedSteps = newSteps
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const parsedCost = Math.max(1000, parseInt(newCost, 10) || 8000);
    const parsedTime = Math.max(1, parseInt(newCookTime, 10) || 5);

    const newRecipe = {
      id: uniqueId,
      title: newTitle.trim(),
      titleEn: newTitle.trim(),
      region: currentRegion.id,
      regionLabel: currentRegion.shortName,
      costIdr: parsedCost,
      costUsd: Number((parsedCost / 15500).toFixed(2)),
      cookTimeMinutes: parsedTime,
      equipment: 'Teflon / Panci Kos',
      color: 'text-[#D2142A]',
      desc: newDesc.trim(),
      descEn: newDesc.trim(),
      ingredients: [isEn ? 'Dorm pantry ingredients' : 'Bahan sesuai langkah di bawah'],
      ingredientsEn: ['Dorm pantry ingredients'],
      steps: formattedSteps,
      stepsEn: formattedSteps
    };

    const updatedCustom = [newRecipe, ...customRecipes];
    localStorage.setItem('custom_recipes', JSON.stringify(updatedCustom));
    setCustomRecipes(updatedCustom);

    const updatedMy = [...myRecipes, uniqueId];
    localStorage.setItem('my_recipes', JSON.stringify(updatedMy));
    setMyRecipes(updatedMy);

    setExpandedId(uniqueId);
    setIsFormOpen(false);
    setNewTitle('');
    setNewDesc('');
    setNewSteps('');
  };

  const handleDelete = (e, id) => {
    e.stopPropagation();
    const updatedCustom = customRecipes.filter((r) => r.id !== id);
    localStorage.setItem('custom_recipes', JSON.stringify(updatedCustom));
    setCustomRecipes(updatedCustom);

    const updatedMy = myRecipes.filter((rId) => rId !== id);
    localStorage.setItem('my_recipes', JSON.stringify(updatedMy));
    setMyRecipes(updatedMy);
  };

  const formatRecipePrice = (recipe) => {
    if (currentRegion.currency === 'IDR') {
      return `Rp ${(recipe.costIdr || 8000).toLocaleString('id-ID')}`;
    }
    return `${currentRegion.currencySymbol || '$'}${(recipe.costUsd || 1.5).toFixed(2)}`;
  };

  return (
    <div className="w-full relative text-left">
      {toastError && (
        <div
          role="alert"
          className="mb-4 w-full rounded-2xl bg-[#FFFDF7] border-2 border-[#D2142A] p-4 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <AlertCircle size={22} className="text-[#D2142A] shrink-0" />
            <p className="font-bold text-[#1E293B] text-sm">{toastError}</p>
          </div>
          <button
            type="button"
            onClick={() => setToastError(null)}
            aria-label={isEn ? 'Dismiss alert' : 'Tutup peringatan'}
            className="text-[#1E293B]/60 hover:text-[#1E293B] p-1 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="font-black text-[#D2142A] text-xl sm:text-2xl tracking-tight">
            {isEn ? 'Dorm Survival Recipe Directory' : 'Direktori Resep Darurat Anak Kos'}
          </h2>
          <p className="text-xs font-bold text-[#1E293B]/75">
            {isEn
              ? `Showing ${filteredRecipes.length} realistic dorm recipes · Click any card to view steps or start timer`
              : `Menampilkan ${filteredRecipes.length} resep realistis · Klik kartu untuk langkah & timer masak`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsFormOpen(!isFormOpen)}
          className="self-start md:self-auto inline-flex items-center gap-1.5 text-xs sm:text-sm font-black text-[#1E293B] bg-[#FBCF0A] px-4 py-2.5 rounded-full border-2 border-[#1E293B] hover:bg-[#f2c400] transition-colors cursor-pointer"
        >
          {isFormOpen ? <X size={16} /> : <Plus size={16} />}
          <span>{isFormOpen ? (isEn ? 'Cancel' : 'Batal') : isEn ? 'Add Recipe' : 'Tulis Resep'}</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5 mb-5">
        <div className="relative flex-1">
          <Search
            size={17}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#1E293B]/50"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isEn
                ? 'Search ingredients (e.g. egg, ramen, tofu, rice cooker)...'
                : 'Cari bahan di kos (misal: telur, tempe, mie, sarden, rice cooker)...'
            }
            aria-label={isEn ? 'Search recipes' : 'Cari resep'}
            className="w-full rounded-xl bg-white border-2 border-[#1E293B]/20 pl-10 pr-4 py-2.5 text-sm font-bold text-[#1E293B] focus:border-[#D2142A] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`rounded-xl px-3.5 py-2.5 text-xs font-black border-2 transition-colors cursor-pointer ${
              filterMode === 'all'
                ? 'bg-[#1E293B] text-white border-[#1E293B]'
                : 'bg-white text-[#1E293B] border-[#1E293B]/20 hover:border-[#1E293B]'
            }`}
          >
            {isEn ? `All (${allRecipes.length})` : `Semua (${allRecipes.length})`}
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('region')}
            className={`inline-flex items-center gap-1 rounded-xl px-3.5 py-2.5 text-xs font-black border-2 transition-colors cursor-pointer ${
              filterMode === 'region'
                ? 'bg-[#00893A] text-white border-[#1E293B]'
                : 'bg-white text-[#1E293B] border-[#1E293B]/20 hover:border-[#00893A]'
            }`}
          >
            <MapPin size={13} />
            <span>{currentRegion.shortName}</span>
          </button>
        </div>
      </div>

      {isFormOpen && (
        <form
          onSubmit={handleAddRecipe}
          className="mb-6 bg-[#FFFDF7] p-5 rounded-2xl border-2 border-[#1E293B] flex flex-col gap-3"
        >
          <h3 className="font-black text-base text-[#D2142A]">
            {isEn ? 'Share Your Dorm Survival Recipe' : 'Bagikan Resep Andalan Kosmu'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              maxLength={80}
              placeholder={isEn ? 'Recipe Title (e.g. Garlic Egg Rice)' : 'Nama Resep (Contoh: Nasi Telur Bawang)'}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="sm:col-span-2 w-full px-3.5 py-2 text-sm font-bold rounded-xl bg-white border-2 border-[#1E293B]/20 focus:outline-none focus:border-[#D2142A]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min="1000"
                max="500000"
                step="500"
                required
                placeholder="Rp 8000"
                value={newCost}
                onChange={(e) => setNewCost(e.target.value)}
                aria-label={isEn ? 'Estimated cost in IDR' : 'Estimasi biaya Rupiah'}
                className="w-full px-3 py-2 text-sm font-bold rounded-xl bg-white border-2 border-[#1E293B]/20 focus:outline-none focus:border-[#D2142A] tabular-nums"
              />
              <input
                type="number"
                min="1"
                max="60"
                required
                placeholder="5 min"
                value={newCookTime}
                onChange={(e) => setNewCookTime(e.target.value)}
                aria-label={isEn ? 'Cook time in minutes' : 'Waktu masak (menit)'}
                className="w-full px-3 py-2 text-sm font-bold rounded-xl bg-white border-2 border-[#1E293B]/20 focus:outline-none focus:border-[#D2142A] tabular-nums"
              />
            </div>
          </div>
          <input
            required
            maxLength={160}
            placeholder={isEn ? 'Short description' : 'Deskripsi singkat (misal: Modal 1 telur kenyang sampai sore)'}
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            className="w-full px-3.5 py-2 text-sm font-bold rounded-xl bg-white border-2 border-[#1E293B]/20 focus:outline-none focus:border-[#D2142A]"
          />
          <textarea
            required
            maxLength={600}
            placeholder={
              isEn
                ? 'Cooking steps (one step per line)'
                : 'Langkah memasak (pisahkan tiap langkah dengan baris baru / Enter)'
            }
            rows="3"
            value={newSteps}
            onChange={(e) => setNewSteps(e.target.value)}
            className="w-full px-3.5 py-2 text-sm font-bold rounded-xl bg-white border-2 border-[#1E293B]/20 focus:outline-none focus:border-[#D2142A] resize-none"
          />
          <button
            disabled={isSubmitting}
            type="submit"
            className={`self-end font-black text-white px-6 py-2.5 rounded-full border-2 border-[#1E293B] transition-colors cursor-pointer ${
              isSubmitting ? 'bg-gray-400 cursor-not-allowed' : 'bg-[#D2142A] hover:bg-[#b01123]'
            }`}
          >
            {isSubmitting
              ? isEn
                ? 'Checking Safety...'
                : 'Memeriksa Keamanan...'
              : isEn
                ? 'Save Recipe'
                : 'Simpan Resep'}
          </button>
        </form>
      )}

      {filteredRecipes.length === 0 ? (
        <div className="rounded-2xl bg-white border-2 border-[#1E293B]/20 p-8 text-center">
          <p className="font-black text-base text-[#1E293B]">
            {isEn
              ? 'No matching recipes found for that ingredient.'
              : 'Belum ada resep dengan kata kunci tersebut.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setFilterMode('all');
            }}
            className="mt-3 rounded-full bg-[#FBCF0A] border-2 border-[#1E293B] px-4 py-1.5 text-xs font-black text-[#1E293B] cursor-pointer"
          >
            {isEn ? 'Reset Search' : 'Tampilkan Semua Resep'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full overflow-y-auto max-h-[62vh] pr-1 items-start">
          {filteredRecipes.map((recipe) => {
            const isExpanded = expandedId === recipe.id;
            const displayTitle = isEn && recipe.titleEn ? recipe.titleEn : recipe.title;
            const displayDesc = isEn && recipe.descEn ? recipe.descEn : recipe.desc;
            const displayIngredients =
              isEn && recipe.ingredientsEn ? recipe.ingredientsEn : recipe.ingredients || [];
            const displaySteps = isEn && recipe.stepsEn ? recipe.stepsEn : recipe.steps || [];
            const cookMinutes = recipe.cookTimeMinutes || 3;

            return (
              <article
                key={recipe.id}
                className={`relative bg-white p-4 sm:p-5 rounded-2xl border-2 transition-colors ${
                  isExpanded
                    ? 'border-[#D2142A] bg-[#FFFDF7]'
                    : 'border-[#1E293B]/20 hover:border-[#1E293B]'
                }`}
              >
                {myRecipes.includes(recipe.id) && (
                  <button
                    type="button"
                    onClick={(e) => handleDelete(e, recipe.id)}
                    className="absolute top-3.5 right-11 bg-red-100 text-[#D2142A] p-2 rounded-full hover:bg-red-200 transition-colors z-10 cursor-pointer"
                    title={isEn ? 'Delete your recipe' : 'Hapus resep buatanmu'}
                    aria-label={isEn ? 'Delete your recipe' : 'Hapus resep buatanmu'}
                  >
                    <Trash2 size={15} />
                  </button>
                )}

                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setExpandedId(isExpanded ? null : recipe.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setExpandedId(isExpanded ? null : recipe.id);
                    }
                  }}
                  className="cursor-pointer"
                >
                  <div className="flex flex-wrap items-center gap-1.5 mb-2 text-[11px] font-black tabular-nums">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FBCF0A]/35 px-2.5 py-0.5 text-[#1E293B]">
                      <MapPin size={11} className="text-[#D2142A]" />
                      {recipe.regionLabel || currentRegion.shortName}
                    </span>
                    <span className="inline-flex items-center rounded-full bg-[#00893A]/15 px-2.5 py-0.5 text-[#00893A]">
                      ~{formatRecipePrice(recipe)}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#1E293B]/10 px-2.5 py-0.5 text-[#1E293B]">
                      <Clock size={11} />
                      {cookMinutes}m
                    </span>
                    {recipe.equipment && (
                      <span className="inline-flex items-center rounded-full bg-[#1E293B]/10 px-2.5 py-0.5 text-[#1E293B]/80">
                        {recipe.equipment}
                      </span>
                    )}
                  </div>

                  <div className="flex justify-between items-start gap-2">
                    <div className="flex items-start gap-2">
                      <UtensilsCrossed
                        size={19}
                        className={`${recipe.color || 'text-[#D2142A]'} shrink-0 mt-1`}
                      />
                      <h3 className={`text-lg font-black ${recipe.color || 'text-[#D2142A]'} leading-snug`}>
                        {displayTitle}
                      </h3>
                    </div>
                    <ChevronDown
                      size={18}
                      className={`text-[#1E293B]/60 shrink-0 mt-1 transition-transform duration-200 ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </div>

                  <p className="text-[#1E293B]/85 text-xs sm:text-sm font-bold mt-1.5 leading-relaxed">
                    {displayDesc}
                  </p>
                </div>

                {isExpanded && (
                  <div className="mt-4 rounded-xl bg-[#1E293B]/5 p-3.5 space-y-3">
                    {displayIngredients.length > 0 && (
                      <div>
                        <h4 className="text-xs font-black text-[#00893A] mb-1">
                          {isEn ? 'Ingredients:' : 'Bahan-bahan:'}
                        </h4>
                        <ul className="list-disc list-inside text-xs font-bold text-[#1E293B]/90 space-y-0.5">
                          {displayIngredients.map((ing, idx) => (
                            <li key={idx}>{ing}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div>
                      <h4 className="text-xs font-black text-[#D2142A] mb-1.5">
                        {isEn ? 'Cooking Steps:' : 'Langkah Memasak:'}
                      </h4>
                      <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm text-[#1E293B] font-bold bg-white p-3.5 rounded-xl border-2 border-[#1E293B]/15">
                        {displaySteps.map((step, idx) => (
                          <li key={idx} className="leading-relaxed">
                            {step}
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div className="flex items-center justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => onStartCookingTimer(cookMinutes * 60, displayTitle)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#00893A] border-2 border-[#1E293B] px-4 py-1.5 text-xs font-black text-white hover:bg-[#007030] transition-colors cursor-pointer tabular-nums"
                      >
                        <Timer size={14} />
                        <span>
                          {isEn
                            ? `Start Cooking (${cookMinutes}m Timer)`
                            : `Mulai Masak (Timer ${cookMinutes} Menit)`}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
});

export default MenuDarurat;
