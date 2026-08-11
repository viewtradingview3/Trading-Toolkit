import { collection, deleteDoc, doc, onSnapshot, setDoc } from "firebase/firestore";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { db } from "../firebase";
import { Trade } from "../types";
import { normalizeTrade } from "../utils/trades";

export type StorageMode = "cloud" | "local" | "checking";

function parseTrades(value: string | null): Trade[] {
  try {
    const data = value ? JSON.parse(value) : [];
    return Array.isArray(data) ? data.map(normalizeTrade) : [];
  } catch {
    return [];
  }
}

export function useTradeStore() {
  const { user } = useAuth();
  const [trades, setTrades] = useState<Trade[]>([]);
  const [storageMode, setStorageMode] = useState<StorageMode>("checking");
  const [loading, setLoading] = useState(true);

  const localKey = useMemo(() => user ? `trading-toolkit:${user.uid}:trades` : "trading-toolkit:guest:trades", [user]);

  const saveLocal = useCallback((next: Trade[]) => {
    setTrades(next);
    localStorage.setItem(localKey, JSON.stringify(next));
  }, [localKey]);

  useEffect(() => {
    if (!user) {
      setTrades([]);
      setStorageMode("local");
      setLoading(false);
      return;
    }

    setLoading(true);
    setStorageMode("checking");
    const ref = collection(db, "users", user.uid, "trades");

    const unsubscribe = onSnapshot(ref, async (snapshot) => {
      const cloud = snapshot.docs.map((d) => normalizeTrade({ ...d.data(), id: d.id }));
      const local = parseTrades(localStorage.getItem(localKey));
      const legacy = parseTrades(localStorage.getItem("trades"));
      const migration = local.length ? local : legacy;

      if (cloud.length === 0 && migration.length > 0) {
        try {
          await Promise.all(migration.map((trade) => setDoc(doc(db, "users", user.uid, "trades", trade.id), trade)));
          localStorage.setItem(localKey, JSON.stringify(migration));
          localStorage.removeItem("trades");
          setTrades(migration.sort((a, b) => b.createdAt - a.createdAt));
        } catch {
          setTrades(migration.sort((a, b) => b.createdAt - a.createdAt));
        }
      } else {
        setTrades(cloud.sort((a, b) => b.createdAt - a.createdAt));
        localStorage.setItem(localKey, JSON.stringify(cloud));
      }
      setStorageMode("cloud");
      setLoading(false);
    }, () => {
      const local = parseTrades(localStorage.getItem(localKey));
      const legacy = local.length ? [] : parseTrades(localStorage.getItem("trades"));
      const next = local.length ? local : legacy;
      if (legacy.length) {
        localStorage.setItem(localKey, JSON.stringify(legacy));
        localStorage.removeItem("trades");
      }
      setTrades(next.sort((a, b) => b.createdAt - a.createdAt));
      setStorageMode("local");
      setLoading(false);
    });

    return unsubscribe;
  }, [user, localKey]);

  const upsert = useCallback(async (trade: Trade) => {
    const normalized = normalizeTrade(trade);
    const next = [normalized, ...trades.filter((t) => t.id !== normalized.id)].sort((a, b) => b.createdAt - a.createdAt);
    localStorage.setItem(localKey, JSON.stringify(next));
    setTrades(next);

    if (user && storageMode === "cloud") {
      try {
        await setDoc(doc(db, "users", user.uid, "trades", normalized.id), normalized);
      } catch {
        setStorageMode("local");
      }
    }
  }, [trades, localKey, user, storageMode]);

  const remove = useCallback(async (id: string) => {
    const next = trades.filter((t) => t.id !== id);
    saveLocal(next);
    if (user && storageMode === "cloud") {
      try {
        await deleteDoc(doc(db, "users", user.uid, "trades", id));
      } catch {
        setStorageMode("local");
      }
    }
  }, [trades, saveLocal, user, storageMode]);

  const replaceAll = useCallback(async (nextTrades: Trade[]) => {
    const normalized = nextTrades.map(normalizeTrade);
    saveLocal(normalized);
    if (user && storageMode === "cloud") {
      try {
        await Promise.all(normalized.map((t) => setDoc(doc(db, "users", user.uid, "trades", t.id), t)));
      } catch {
        setStorageMode("local");
      }
    }
  }, [saveLocal, user, storageMode]);

  return { trades, loading, storageMode, upsert, remove, replaceAll };
}
