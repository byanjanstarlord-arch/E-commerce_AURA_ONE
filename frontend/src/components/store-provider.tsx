"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { api, type Cart } from "@/lib/api";
import type { Product } from "@/lib/catalog";

const emptyCart: Cart = { items: [], subtotal_minor: 0, currency: "INR", count: 0 };
interface Store {
  product: Product; finish: string; setFinish: (id: string) => void;
  opener: RefObject<HTMLElement | null>; cart: Cart; open: boolean; setOpen: (open: boolean) => void;
  busy: boolean; error: string; clearError: () => void;
  refresh: () => Promise<void>; add: (quantity?: number) => Promise<boolean>;
  update: (id: number, quantity: number) => Promise<void>; remove: (id: number) => Promise<void>;
}
const StoreContext = createContext<Store | null>(null);
export function StoreProvider({ product, children }: { product: Product; children: ReactNode }) {
  const [finish, setFinish] = useState(product.variants[0].id);
  const [cart, setCart] = useState<Cart>(emptyCart);
  const [open, setOpenState] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const setOpen = (value: boolean) => {
    if (value) opener.current = document.activeElement as HTMLElement;
    setOpenState(value);
  };
  const [busy, setBusy] = useState(false);
  const initialCartRequest = useRef<Promise<void> | null>(null);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => { setCart(await api<Cart>("/cart/")); }, []);
  useEffect(() => {
    let active = true;
    initialCartRequest.current = api<Cart>("/cart/").then(value => { if (active) setCart(value); }).catch(() => { /* Shopping actions expose connectivity errors. */ });
    return () => { active = false; };
  }, []);
  async function mutate(path: string, method: string, payload?: unknown) {
    if (busy) return false;
    setBusy(true); setError("");
    try {
      // Complete initial session establishment before a first-click mutation.
      await initialCartRequest.current;
      setCart(await api<Cart>(path, { method, body: payload ? JSON.stringify(payload) : undefined })); return true; }
    catch (e) { setError((e as Error).message); return false; }
    finally { setBusy(false); }
  }
  async function add(quantity = 1) {
    opener.current = document.activeElement as HTMLElement;
    const result = await mutate("/cart/items/", "POST", { variant: finish, quantity });
    setOpenState(true); return result;
  }
  return <StoreContext.Provider value={{ opener, product, finish, setFinish, cart, open, setOpen, busy, error, clearError: () => setError(""), refresh, add,
    update: async (id, quantity) => { await mutate(`/cart/items/${id}/`, "PATCH", { quantity }); },
    remove: async id => { await mutate(`/cart/items/${id}/`, "DELETE"); },
  }}>{children}</StoreContext.Provider>;
}
export function useStore() { const store = useContext(StoreContext); if (!store) throw new Error("StoreProvider required"); return store; }
