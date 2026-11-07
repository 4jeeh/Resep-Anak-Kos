/**
 * @fileoverview Hook: useChefChat
 * Communicates with the serverless /api/chef gateway (no API key in browser bundle)
 * and provides automatic zero-downtime fallback to the local regional recipe matrix.
 */

import { useState, useCallback } from 'react';
import {
  generateGroundedDualSolution,
  generateOfflineChatReply,
  moderateContentOffline
} from '../utils/rateLimiter.js';

export function useChefChat({ regionId, lang, byokKey }) {
  const [isLoading, setIsLoading] = useState(false);
  const [lastSource, setLastSource] = useState('ready');

  /**
   * Sends a chat message to /api/chef with automatic offline regional fallback.
   */
  const sendChefMessage = useCallback(
    async (promptText, history = []) => {
      setIsLoading(true);
      try {
        const res = await fetch('/api/chef', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'chat',
            prompt: promptText,
            region: regionId,
            lang,
            history,
            customApiKey: byokKey || ''
          })
        });

        if (res.ok) {
          const data = await res.json();
          if (data?.reply) {
            setLastSource(data.source || 'serverless');
            return {
              reply: data.reply,
              source: data.source || 'serverless',
              rateLimited: Boolean(data.rateLimited)
            };
          }
        }
      } catch {
        // Network error — fall through to offline matrix
      } finally {
        setIsLoading(false);
      }

      const fallbackReply = generateOfflineChatReply({
        prompt: promptText,
        regionId,
        lang
      });
      setLastSource('offline-matrix');
      return {
        reply: fallbackReply,
        source: 'offline-matrix',
        rateLimited: false
      };
    },
    [regionId, lang, byokKey]
  );

  /**
   * Requests a Dual-Solution Gacha Budget breakdown from /api/chef or offline matrix.
   */
  const rollRegionalGacha = useCallback(
    async (budgetAmount) => {
      setIsLoading(true);
      try {
        const res = await fetch('/api/chef', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'gacha',
            budget: budgetAmount,
            region: regionId,
            lang,
            customApiKey: byokKey || ''
          })
        });

        if (res.ok) {
          const data = await res.json();
          if (data?.optionA && data?.optionB) {
            setLastSource(data.source || 'serverless');
            return data;
          }
        }
      } catch {
        // Fall through to deterministic regional matrix
      } finally {
        setIsLoading(false);
      }

      const fallbackDual = generateGroundedDualSolution({
        budget: budgetAmount,
        regionId,
        lang
      });
      setLastSource('offline-matrix');
      return {
        ok: true,
        source: 'offline-matrix',
        ...fallbackDual
      };
    },
    [regionId, lang, byokKey]
  );

  /**
   * Moderates user-submitted custom recipe via /api/chef or keyword guard.
   */
  const moderateRecipe = useCallback(
    async ({ title, desc, steps }) => {
      const localSafe = moderateContentOffline(title, desc, steps);
      if (!localSafe) return false;

      try {
        const res = await fetch('/api/chef', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'moderate',
            recipePayload: { title, desc, steps },
            customApiKey: byokKey || ''
          })
        });
        if (res.ok) {
          const data = await res.json();
          return Boolean(data.safe);
        }
      } catch {
        // Fallback to localSafe
      }
      return localSafe;
    },
    [byokKey]
  );

  return {
    isLoading,
    lastSource,
    sendChefMessage,
    rollRegionalGacha,
    moderateRecipe
  };
}
