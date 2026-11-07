/**
 * @fileoverview Hook: useRegionCookie
 * Manages regional cost-of-living context (`user_region`), language (`user_lang`),
 * and optional BYOK Gemini key (`dorm_chef_byok`) across cookies and localStorage.
 */

import { useState, useEffect, useCallback } from 'react';
import regionalData from '../data/regionalData.json';

const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

/**
 * Reads a cookie by name from document.cookie.
 * @param {string} name
 * @returns {string|null}
 */
function readCookie(name) {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : null;
}

/**
 * Writes a cookie with SameSite=Lax and 1-year persistence.
 * @param {string} name
 * @param {string} value
 */
function writeCookie(name, value) {
  if (typeof document === 'undefined') return;
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax`;
}

export function useRegionCookie() {
  const [regionId, setRegionIdState] = useState(() => {
    const fromCookie = readCookie('user_region');
    if (fromCookie && regionalData.regions.some((r) => r.id === fromCookie)) {
      return fromCookie;
    }
    try {
      const fromStorage = localStorage.getItem('user_region');
      if (fromStorage && regionalData.regions.some((r) => r.id === fromStorage)) {
        return fromStorage;
      }
    } catch {
      // Ignore storage access errors
    }
    return 'jogja_solo';
  });

  const [lang, setLangState] = useState(() => {
    const fromCookie = readCookie('user_lang');
    if (fromCookie === 'id' || fromCookie === 'en') return fromCookie;
    try {
      const fromStorage = localStorage.getItem('user_lang');
      if (fromStorage === 'id' || fromStorage === 'en') return fromStorage;
    } catch {
      // Ignore
    }
    return 'id';
  });

  const [byokKey, setByokKeyState] = useState(() => {
    try {
      return localStorage.getItem('dorm_chef_byok') || '';
    } catch {
      return '';
    }
  });

  const setRegionId = useCallback((newRegionId) => {
    const valid = regionalData.regions.find((r) => r.id === newRegionId);
    const targetId = valid ? valid.id : 'jogja_solo';
    setRegionIdState(targetId);
    writeCookie('user_region', targetId);
    try {
      localStorage.setItem('user_region', targetId);
    } catch {
      // Ignore
    }
  }, []);

  const setLang = useCallback((newLang) => {
    const targetLang = newLang === 'en' ? 'en' : 'id';
    setLangState(targetLang);
    writeCookie('user_lang', targetLang);
    try {
      localStorage.setItem('user_lang', targetLang);
    } catch {
      // Ignore
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'id' ? 'en' : 'id');
  }, [lang, setLang]);

  const setByokKey = useCallback((newKey) => {
    const clean = String(newKey || '').trim();
    setByokKeyState(clean);
    try {
      if (clean) {
        localStorage.setItem('dorm_chef_byok', clean);
      } else {
        localStorage.removeItem('dorm_chef_byok');
      }
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    writeCookie('user_region', regionId);
    writeCookie('user_lang', lang);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [regionId, lang]);

  const currentRegion =
    regionalData.regions.find((r) => r.id === regionId) || regionalData.regions[0];

  return {
    regionId,
    setRegionId,
    currentRegion,
    allRegions: regionalData.regions,
    lang,
    setLang,
    toggleLang,
    byokKey,
    setByokKey
  };
}
