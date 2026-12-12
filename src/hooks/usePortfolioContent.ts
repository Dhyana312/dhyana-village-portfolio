import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchPortfolioContent,
  getStaticFallbackPortfolio,
} from '../services/portfolioApi';
import type { PortfolioContentPayload } from '../types/portfolio';

export function usePortfolioContent() {
  const [portfolio, setPortfolio] = useState<PortfolioContentPayload>(() =>
    getStaticFallbackPortfolio()
  );
  const [isLoadedFromApi, setIsLoadedFromApi] = useState(false);
  const lastFetchedRef = useRef(0);

  const refreshPortfolio = useCallback(async (fresh = false) => {
    try {
      const latest = await fetchPortfolioContent(fresh);
      setPortfolio(latest);
      setIsLoadedFromApi(true);
      lastFetchedRef.current = Date.now();
    } catch {
      // Keep fallback/last good portfolio data cleanly when backend is offline
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const latest = await fetchPortfolioContent(false);
        if (!cancelled) {
          setPortfolio(latest);
          setIsLoadedFromApi(true);
          lastFetchedRef.current = Date.now();
        }
      } catch {
        // Fallback already populated
      }
    })();

    const handleVisibility = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastFetchedRef.current > 15000
      ) {
        void refreshPortfolio(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [refreshPortfolio]);

  return { portfolio, isLoadedFromApi, refreshPortfolio };
}
