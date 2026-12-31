"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";

const C = createContext();
export const useStore = () => useContext(C);

export function Provider({ children }) {
  const [cart, setCart] = useState({});
  const [wish, setWish] = useState([]);
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  const refreshUser = useCallback(async () => {
    try {
      const r = await fetch("/api/auth/me", { cache: "no-store" });
      const d = await r.json();
      setUser(d.user || null);
      return d.user || null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem("homeease"));
      if (s) {
        setCart(s.cart || {});
        setWish(s.wish || []);
      }
    } catch {}
    setReady(true);
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    if (ready) {
      try {
        localStorage.setItem("homeease", JSON.stringify({ cart, wish }));
      } catch {}
    }
  }, [cart, wish, ready]);

  const qty = (id, n) =>
    setCart((c) => {
      const x = { ...c };
      if (n < 1) delete x[id];
      else x[id] = Math.min(n, 20);
      return x;
    });
  const add = (id) => qty(id, (cart[id] || 0) + 1);
  const toggle = (id) => {
    setWish((w) => {
      const next = w.includes(id) ? w.filter((i) => i !== id) : [...w, id];
      if (user) {
        fetch("/api/account/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ wishlist: next }),
        }).catch(() => {});
      }
      return next;
    });
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setUser(null);
  };

  return (
    <C.Provider
      value={{
        cart,
        wish,
        ready,
        user,
        authReady,
        setUser,
        refreshUser,
        logout,
        qty,
        add,
        toggle,
        clear: () => setCart({}),
      }}
    >
      {children}
    </C.Provider>
  );
}
