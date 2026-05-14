import { createContext, useContext, useEffect, useState } from "react";
import { authApi, credStore, userStore } from "./api";

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => userStore.get());
  const [basic, setBasic] = useState(() => credStore.get());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // If creds exist but we don't have the user cached, fetch it
    if (basic && !user) {
      authApi
        .me()
        .then((u) => {
          setUser(u);
          userStore.set(u);
        })
        .catch(() => logout());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async ({ email, password }) => {
    setLoading(true);
    try {
      const res = await authApi.login(email, password);
      credStore.set(res.basic);
      userStore.set(res.user);
      setBasic(res.basic);
      setUser(res.user);
      return res.user;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    credStore.clear();
    setBasic(null);
    setUser(null);
  };

  const isSupervisor = user?.role === "SUPERVISOR";
  const isEmployee = user?.role === "EMPLOYEE";

  return (
    <AuthCtx.Provider
      value={{
        user,
        basic,
        loading,
        login,
        logout,
        isAuthenticated: !!basic,
        isSupervisor,
        isEmployee,
      }}
    >
      {children}
    </AuthCtx.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
