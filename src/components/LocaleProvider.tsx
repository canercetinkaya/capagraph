"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { Locale as DataLocale } from "@/data/catalog";
import {
  LOCALE_COOKIE_NAME,
  LOCALE_STORAGE_KEY,
  UI_DICTIONARIES,
  isValidUiLocale,
  resolveBrowserLocale,
  toDataLocale,
  type UiDictionary,
  type UiLocale,
} from "@/lib/i18n";

interface LocaleContextValue {
  uiLocale: UiLocale;
  dataLocale: DataLocale;
  setUiLocale: (next: UiLocale) => void;
  t: UiDictionary;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

const listeners = new Set<() => void>();

function notifyLocaleListeners() {
  for (const fn of listeners) fn();
}

function readClientLocale(): UiLocale {
  if (typeof window === "undefined") return "en";
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isValidUiLocale(saved)) return saved;
  } catch {
    // Ignore storage access restrictions
  }
  try {
    const match = document.cookie
      .split("; ")
      .find((row) => row.startsWith(`${LOCALE_COOKIE_NAME}=`));
    const cookieVal = match ? decodeURIComponent(match.split("=")[1]) : null;
    if (isValidUiLocale(cookieVal)) return cookieVal;
  } catch {
    // Ignore cookie read errors
  }
  return resolveBrowserLocale(
    window.navigator.languages,
    window.navigator.language
  );
}

function subscribeLocaleStore(callback: () => void): () => void {
  listeners.add(callback);
  if (typeof window !== "undefined") {
    const onStorage = (e: StorageEvent) => {
      if (e.key === LOCALE_STORAGE_KEY) callback();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(callback);
      window.removeEventListener("storage", onStorage);
    };
  }
  return () => {
    listeners.delete(callback);
  };
}

function getServerLocaleSnapshot(): UiLocale {
  return "en";
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const uiLocale = useSyncExternalStore(
    subscribeLocaleStore,
    readClientLocale,
    getServerLocaleSnapshot
  );

  const setUiLocale = useCallback((next: UiLocale) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Ignore storage quota errors
    }
    try {
      document.cookie = `${LOCALE_COOKIE_NAME}=${encodeURIComponent(
        next
      )}; Path=/; Max-Age=31536000; SameSite=Lax`;
    } catch {
      // Ignore cookie write errors
    }
    notifyLocaleListeners();
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = uiLocale;
    }
  }, [uiLocale]);

  const value = useMemo<LocaleContextValue>(() => {
    const dataLocale = toDataLocale(uiLocale);
    return {
      uiLocale,
      dataLocale,
      setUiLocale,
      t: UI_DICTIONARIES[uiLocale],
    };
  }, [uiLocale, setUiLocale]);

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

// A streamed Suspense boundary may hydrate after the provider has already
// loaded a saved preference. Match the server language for its first render.
const subscribeHydration = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export function useLocale(): LocaleContextValue {
  const hydrated = useSyncExternalStore(subscribeHydration, clientReady, serverReady);
  const ctx = useContext(LocaleContext);
  if (!ctx || !hydrated) {
    return {
      uiLocale: "en",
      dataLocale: "en",
      setUiLocale: ctx?.setUiLocale ?? (() => {}),
      t: UI_DICTIONARIES.en,
    };
  }
  return ctx;
}
