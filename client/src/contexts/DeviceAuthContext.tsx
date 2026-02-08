import { createContext, useContext, useEffect, useState } from "react";
import { getDeviceId } from "@/lib/deviceAuth";
import { trpc } from "@/lib/trpc";

interface User {
  id: number;
  openId: string;
  name: string | null;
  email: string | null;
  role: "user" | "admin";
  createdAt: Date;
  updatedAt: Date;
  lastSignedIn: Date;
}

interface DeviceAuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
}

const DeviceAuthContext = createContext<DeviceAuthContextType | undefined>(undefined);

export function DeviceAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const authenticateMutation = trpc.auth.authenticateDevice.useMutation();

  useEffect(() => {
    const authenticate = async () => {
      try {
        const deviceId = getDeviceId();
        const result = await authenticateMutation.mutateAsync({ deviceId });
        if (result.success && result.user) {
          setUser(result.user);
        }
      } catch (error) {
        console.error("Device authentication failed:", error);
      } finally {
        setLoading(false);
      }
    };

    authenticate();
  }, []);

  return (
    <DeviceAuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </DeviceAuthContext.Provider>
  );
}

export function useDeviceAuth() {
  const context = useContext(DeviceAuthContext);
  if (context === undefined) {
    throw new Error("useDeviceAuth must be used within DeviceAuthProvider");
  }
  return context;
}
