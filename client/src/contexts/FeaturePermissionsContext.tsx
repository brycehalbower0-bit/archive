import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { FeaturePermissionType } from "@shared/schema";
import { api } from "@shared/routes";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/contexts/AuthContext";

export interface FeaturePermission {
  id: number;
  userId: number;
  feature: FeaturePermissionType;
  granted: boolean;
  grantedBy: number;
  grantedAt: string;
  createdAt: string;
  updatedAt: string;
}

interface FeaturePermissionsContextValue {
  permissions: FeaturePermission[] | null;
  isLoading: boolean;
  hasPermission: (feature: FeaturePermissionType) => boolean;
}


const defaultFeaturePermissionsContext: FeaturePermissionsContextValue = {
  permissions: null,
  isLoading: false,
  hasPermission: (feature: FeaturePermissionType) => feature !== "feature:themeInspector",
};

const FeaturePermissionsContext = createContext<FeaturePermissionsContextValue>(defaultFeaturePermissionsContext);

export function FeaturePermissionsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [permissions, setPermissions] = useState<FeaturePermission[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!user) {
        setPermissions(null);
        return;
      }

      // Admins implicitly have all permissions; no need to fetch.
      if (user.role === "admin") {
        setPermissions([]);
        return;
      }

      setIsLoading(true);
      try {
        const res = await apiRequest(api.permissions.me.method, api.permissions.me.path);
        if (!res.ok) {
          throw new Error("Failed to load permissions");
        }
        const data = (await res.json()) as FeaturePermission[];
        setPermissions(data);
      } catch {
        // On error, fall back to no explicit permissions.
        setPermissions([]);
      } finally {
        setIsLoading(false);
      }
    };

    void load();
  }, [user]);

  const hasPermission = (feature: FeaturePermissionType): boolean => {
    if (!user) return false;
    if (user.role === "admin") return true;

    const perms = permissions || [];
    const record = perms.find((p) => p.feature === feature);

    if (feature.startsWith("tool:")) {
      // Tools are default-allowed if no explicit record.
      if (!record) return true;
      return record.granted;
    }

    // Most features are default-allowed for users unless explicitly revoked.
    // Keep theme inspector restricted by default.
    if (!record) {
      return feature !== "feature:themeInspector";
    }

    return record.granted;
  };

  return (
    <FeaturePermissionsContext.Provider
      value={{
        permissions,
        isLoading,
        hasPermission,
      }}
    >
      {children}
    </FeaturePermissionsContext.Provider>
  );
}

export function useFeaturePermissions(): FeaturePermissionsContextValue {
  return useContext(FeaturePermissionsContext);
}

