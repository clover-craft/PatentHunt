import { useQuery } from "@tanstack/react-query";

export type UserRole = "visitor" | "inventor" | "expert" | "investor" | "admin";

export type AuthUser = {
  id: string;
  username: string;
  isAdmin?: boolean;
  role?: UserRole;
};

export function useAuth() {
  const { data: user, isLoading, error } = useQuery<AuthUser>({
    queryKey: ["/api/auth/user"],
    retry: false,
  });

  return {
    user,
    isLoading,
    isAuthenticated: !!user && !error,
    isAdmin: user?.isAdmin === true,
    role: user?.role || "visitor",
  };
}
