"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Toaster } from "sonner";
import { AuthRedirectListener } from "@/components/auth/auth-redirect-listener";

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30 * 1000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthRedirectListener />
      {children}
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: "#FFFFFF",
            color: "#18181B",
            border: "1px solid #E7E5E4",
            borderRadius: "14px",
            boxShadow: "0 8px 24px -6px rgba(24, 24, 27, 0.08)",
          },
        }}
      />
    </QueryClientProvider>
  );
}
