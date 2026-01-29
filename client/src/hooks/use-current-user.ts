import { useQuery } from "@tanstack/react-query";
import type { User } from "@shared/schema";

export function useCurrentUser() {
  const { data: user, isLoading, error } = useQuery<User>({
    queryKey: ["/api/me"],
    retry: false,
  });

  return {
    user,
    isLoading,
    error,
    isAdmin: user?.role === "admin",
    isManager: user?.role === "manager" || user?.role === "admin",
    role: user?.role,
  };
}
