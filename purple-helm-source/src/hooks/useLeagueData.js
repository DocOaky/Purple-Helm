import { useEffect, useRef, useState, useCallback } from "react";
import { loadLeagueData } from "../api/leagueData";
import { LEAGUE_ID, REFRESH_INTERVAL_MS } from "../config";

export function useLeagueData() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loadingMessage, setLoadingMessage] = useState("Loading league...");
  const [lastUpdated, setLastUpdated] = useState(null);
  const isFirstLoad = useRef(true);

  const load = useCallback(async () => {
    try {
      const result = await loadLeagueData(LEAGUE_ID, {
        onProgress: (msg) => isFirstLoad.current && setLoadingMessage(msg),
      });
      setData(result);
      setLastUpdated(new Date());
      setError(null);
    } catch (e) {
      setError(e);
    } finally {
      isFirstLoad.current = false;
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, REFRESH_INTERVAL_MS);
    return () => clearInterval(id);
  }, [load]);

  return { data, error, loadingMessage, lastUpdated, refresh: load, isLoading: !data && !error };
}
