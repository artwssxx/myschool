"use client";

import { useCallback, useEffect, useState } from "react";
import { emptyEdits, parseEdits, type JournalEdits } from "@/lib/journal";

/**
 * Локальные (демо) правки журнала и посещаемости школы: хранятся в localStorage `ms-journal:<slug>`,
 * общие для журнала и страницы посещаемости, синхронизируются между вкладками.
 */
export function useJournalEdits(slug: string) {
  const key = `ms-journal:${slug}`;
  const [edits, setEdits] = useState<JournalEdits>(emptyEdits);

  useEffect(() => {
    try {
      setEdits(parseEdits(localStorage.getItem(key)));
    } catch {
      /* хранилище недоступно — работаем в памяти */
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) setEdits(parseEdits(e.newValue));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key]);

  const update = useCallback(
    (fn: (e: JournalEdits) => JournalEdits) => {
      setEdits((prev) => {
        const next = fn(prev);
        try {
          localStorage.setItem(key, JSON.stringify(next));
        } catch {}
        return next;
      });
    },
    [key],
  );

  const reset = useCallback(() => {
    try {
      localStorage.removeItem(key);
    } catch {}
    setEdits(emptyEdits());
  }, [key]);

  return { edits, update, reset };
}
