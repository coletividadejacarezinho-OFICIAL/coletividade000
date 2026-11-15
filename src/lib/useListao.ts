import { useEffect, useMemo, useState } from "react";

import { buildListao } from "./listao";
import { toISODate } from "./roleta";
import { useStore } from "./store";

/** Today's Listão ranking from the saved draws and shops. */
export function useListao() {
  const { data } = useStore();
  const [today, setToday] = useState(() => toISODate(new Date()));
  // keep "today" right if the app stays open past midnight
  useEffect(() => {
    const id = window.setInterval(() => setToday(toISODate(new Date())), 60_000);
    return () => window.clearInterval(id);
  }, []);
  const entries = useMemo(
    () => buildListao(data.draws, data.merchants, today),
    [data.draws, data.merchants, today],
  );
  return { entries, today };
}
