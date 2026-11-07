/**
 * @fileoverview Tab Component: DukunDapur
 * Regionally grounded AI Dorm Chef chat assistant.
 * Communicates with /api/chef (zero client-side API key exposure) and falls back
 * seamlessly to the 115+ offline regional recipe matrix.
 */

import { memo, useState, useRef, useEffect } from 'react';
import { Bot, Trash2, Send, MapPin, ShieldCheck, Sparkles } from 'lucide-react';

const DukunDapur = memo(function DukunDapur({
  messages,
  setMessages,
  currentRegion,
  lang,
  sendChefMessage,
  isLoading,
  lastSource,
  onOpenRegionModal
}) {
  const isEn = lang === 'en';
  const [input, setInput] = useState('');
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const confirmDialogRef = useRef(null);
  const chatScrollRef = useRef(null);

  useEffect(() => {
    const dialog = confirmDialogRef.current;
    if (!dialog) return;
    if (isConfirmOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isConfirmOpen && dialog.open) {
      dialog.close();
    }
  }, [isConfirmOpen]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleDialogClick = (event) => {
    const dialog = confirmDialogRef.current;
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

  const handleDeleteMsg = (index) => {
    if (index === 0) return;
    setMessages((prev) => prev.filter((_, i) => i !== index));
  };

  const confirmClearChat = () => {
    const welcomeText = isEn
      ? `Hey there! I'm Dorm Chef, grounded in ${currentRegion.shortName} (${currentRegion.costIndexLabelEn}). Tell me your remaining budget (e.g. "${currentRegion.currencySymbol}${currentRegion.defaultBudget}") or what ingredients are left in your dorm, and I'll give you realistic ready-to-buy and cook-at-home options!`
      : `Halo pejuang kos di ${currentRegion.shortName}! Sebutin sisa uangmu (misal "tinggal 10rb" atau "15 ribu") atau bahan sisa yang ada di kamar kosmu. Aku bakal kasih Opsi A (Beli Jadi di sekitar kos) dan Opsi B (Masak Sendiri pakai harga warung lokal)!`;

    setMessages([{ role: 'model', parts: [{ text: welcomeText }] }]);
    setIsConfirmOpen(false);
  };

  const handleSendText = async (promptText) => {
    const trimmed = String(promptText || '').trim();
    if (!trimmed || isLoading) return;

    const currentHistory = [...messages];
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', parts: [{ text: trimmed }] }]);

    const { reply } = await sendChefMessage(trimmed, currentHistory);
    setMessages((prev) => [...prev, { role: 'model', parts: [{ text: reply }] }]);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    handleSendText(input);
  };

  const quickPrompts = isEn
    ? [
        `I only have ${currentRegion.currencySymbol}${currentRegion.defaultBudget} left`,
        'I have 1 egg, instant noodles, and garlic',
        'One-pot rice cooker meal with sausage',
        'High-protein dorm meal under budget'
      ]
    : [
        'Uangku tinggal 10rb buat makan hari ini',
        'Punya budget 15rb di kosan enaknya makan apa?',
        'Cuma ada telur 1 butir, mie instan, sama kecap',
        'Resep rice cooker praktis tanpa wajan'
      ];

  return (
    <div className="flex flex-col h-[68vh] sm:h-[64vh] w-full max-w-2xl mx-auto bg-[#FFFDF7] rounded-2xl border-2 border-[#1E293B] overflow-hidden relative text-left">
      <dialog
        ref={confirmDialogRef}
        {...{ closedby: 'any' }}
        aria-labelledby="reset-chat-title"
        onClose={() => setIsConfirmOpen(false)}
        onClick={handleDialogClick}
        className="w-[90vw] max-w-xs rounded-2xl bg-[#FFFDF7] p-6 text-center text-[#1E293B] border-2 border-[#1E293B]"
      >
        <div className="w-12 h-12 bg-red-100 text-[#D2142A] rounded-full flex items-center justify-center mx-auto mb-3">
          <Trash2 size={24} />
        </div>
        <h3 id="reset-chat-title" className="text-lg font-black text-[#1E293B] mb-1.5">
          {isEn ? 'Reset Conversation?' : 'Reset Obrolan?'}
        </h3>
        <p className="text-xs font-bold text-[#1E293B]/75 mb-5">
          {isEn
            ? 'Clear all chat history stored in this browser?'
            : 'Hapus semua riwayat obrolan yang tersimpan di perangkat ini?'}
        </p>
        <div className="flex gap-2 justify-center">
          <form method="dialog" className="flex-1">
            <button
              type="submit"
              autofocus
              className="w-full px-4 py-2 rounded-full font-black text-xs text-[#1E293B] bg-white border-2 border-[#1E293B]/20 hover:border-[#1E293B] cursor-pointer"
            >
              {isEn ? 'Cancel' : 'Batal'}
            </button>
          </form>
          <button
            type="button"
            onClick={confirmClearChat}
            className="flex-1 px-4 py-2 rounded-full font-black text-xs text-white bg-[#D2142A] hover:bg-[#b01123] cursor-pointer"
          >
            {isEn ? 'Reset' : 'Hapus'}
          </button>
        </div>
      </dialog>

      <div className="bg-[#D2142A] px-4 py-3 text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-[#FBCF0A] text-[#1E293B] flex items-center justify-center font-black border-2 border-[#1E293B]">
            <Bot size={22} />
          </div>
          <div>
            <h3 className="font-black text-base leading-tight">
              {isEn ? 'Dorm Chef AI Assistant' : 'Dukun Dapur (Asisten Anak Kos)'}
            </h3>
            <button
              type="button"
              onClick={onOpenRegionModal}
              className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#FBCF0A] hover:underline cursor-pointer"
            >
              <MapPin size={11} />
              <span>
                {currentRegion.shortName} ·{' '}
                {isEn ? 'Realistic Price Grounding' : 'Konteks Harga Lokal Aktif'}
              </span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsConfirmOpen(true)}
          className="text-xs font-black bg-white/20 hover:bg-white/30 text-white px-3 py-1.5 rounded-full transition-colors flex items-center gap-1 cursor-pointer"
          title={isEn ? 'Reset chat history' : 'Hapus semua obrolan'}
        >
          <Trash2 size={13} />
          <span>Reset</span>
        </button>
      </div>

      <div className="bg-white px-3 py-2 flex items-center gap-1.5 overflow-x-auto shrink-0">
        <Sparkles size={14} className="text-[#D2142A] shrink-0" />
        {quickPrompts.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => handleSendText(chip)}
            disabled={isLoading}
            className="shrink-0 rounded-full bg-[#FBCF0A]/25 hover:bg-[#FBCF0A] border-2 border-[#1E293B]/20 px-3 py-1 text-[11px] font-black text-[#1E293B] transition-colors cursor-pointer"
          >
            {chip}
          </button>
        ))}
      </div>

      <div
        ref={chatScrollRef}
        className="flex-1 overflow-y-auto p-4 flex flex-col gap-3"
      >
        {messages.map((msg, i) => {
          const isUser = msg.role === 'user';
          const textToRender =
            i === 0 && msg.isDefaultWelcome
              ? isEn
                ? `Hey there! I'm Dorm Chef, grounded in ${currentRegion.shortName} (${currentRegion.costIndexLabelEn}). Tell me your remaining budget (e.g. "${currentRegion.currencySymbol}${currentRegion.defaultBudget}") or what ingredients are left in your dorm, and I'll give you Option A (Ready-to-Eat Nearby) and Option B (Cook in Your Dorm)!`
                : `Halo pejuang kos di ${currentRegion.shortName}! Sebutin sisa uangmu (misal "tinggal 10rb" atau "15 ribu") atau bahan sisa yang ada di kamar kosmu. Aku bakal kasih Opsi A (Beli Jadi di sekitar kos) dan Opsi B (Masak Sendiri pakai patokan harga warung lokal)!`
              : msg.parts?.[0]?.text;

          return (
            <div
              key={i}
              className={`group flex flex-col max-w-[88%] ${
                isUser ? 'self-end items-end' : 'self-start items-start'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1 px-1">
                {isUser && i !== 0 && (
                  <button
                    type="button"
                    onClick={() => handleDeleteMsg(i)}
                    aria-label={isEn ? 'Delete message' : 'Hapus pesan'}
                    className="opacity-0 group-hover:opacity-100 text-[#1E293B]/50 hover:text-[#D2142A] transition-opacity cursor-pointer"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
                <span className="text-[11px] text-[#1E293B]/65 font-black">
                  {isUser
                    ? isEn
                      ? 'You'
                      : 'Kamu'
                    : isEn
                      ? `Dorm Chef (${currentRegion.shortName})`
                      : `Dukun Dapur (${currentRegion.shortName})`}
                </span>
                {!isUser && i !== 0 && (
                  <button
                    type="button"
                    onClick={() => handleDeleteMsg(i)}
                    aria-label={isEn ? 'Delete message' : 'Hapus pesan'}
                    className="opacity-0 group-hover:opacity-100 text-[#1E293B]/50 hover:text-[#D2142A] transition-opacity cursor-pointer"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>

              <div
                className={`p-3.5 rounded-2xl text-xs sm:text-sm font-bold leading-relaxed break-words whitespace-pre-wrap border-2 ${
                  isUser
                    ? 'bg-[#FBCF0A] text-[#1E293B] border-[#1E293B] rounded-tr-sm'
                    : 'bg-white text-[#1E293B] border-[#1E293B]/20 rounded-tl-sm'
                }`}
              >
                {textToRender}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="self-start flex flex-col max-w-[80%] items-start">
            <span className="text-[11px] text-[#1E293B]/65 font-black mb-1 px-1">
              {isEn ? 'Dorm Chef' : 'Dukun Dapur'}
            </span>
            <div className="p-3 rounded-2xl text-xs sm:text-sm font-bold bg-white text-[#1E293B] rounded-tl-sm border-2 border-[#1E293B]/20 flex items-center gap-2">
              <Bot size={16} className="text-[#D2142A]" />
              <span>
                {isEn
                  ? `Checking ${currentRegion.shortName} prices & recipes...`
                  : `Menghitung harga warung ${currentRegion.shortName}...`}
              </span>
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-3 bg-white flex gap-2 shrink-0"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={250}
          placeholder={
            isEn
              ? `Ask a budget (${currentRegion.currencySymbol}${currentRegion.defaultBudget}) or list ingredients...`
              : 'Tulis sisa uangmu (misal: 10rb) atau bahan sisa di kosan...'
          }
          aria-label={isEn ? 'Message Dorm Chef' : 'Pesan ke Dukun Dapur'}
          className="flex-1 px-4 py-2.5 rounded-full bg-[#FFFDF7] border-2 border-[#1E293B]/25 text-xs sm:text-sm font-bold text-[#1E293B] focus:outline-none focus:border-[#00893A]"
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full font-black text-white text-xs sm:text-sm bg-[#00893A] border-2 border-[#1E293B] hover:bg-[#007030] transition-colors disabled:opacity-50 cursor-pointer"
        >
          <Send size={15} />
          <span>{isEn ? 'Send' : 'Kirim'}</span>
        </button>
      </form>

      <div className="bg-white px-4 pb-2.5 pt-0.5 flex items-center justify-between text-[11px] font-bold text-[#1E293B]/70">
        <span className="inline-flex items-center gap-1">
          <ShieldCheck size={13} className="text-[#00893A]" />
          {isEn
            ? 'Privacy Guaranteed: Stored locally on your device.'
            : 'Privasi Terjamin: Obrolan hanya disimpan di perangkat ini.'}
        </span>
        <span className="tabular-nums text-[#00893A]">
          {lastSource === 'gemini-2.5-flash'
            ? 'Gemini 2.5 Flash'
            : isEn
              ? 'Regional Matrix Active'
              : 'Mode Regional Aktif'}
        </span>
      </div>
    </div>
  );
});

export default DukunDapur;
