import { useQuery } from "@tanstack/react-query";
import { useAuth } from "./useAuth";
import type { WhatsappClientConfig } from "@shared/schema";

// Use the secure client config type from shared schema (no sensitive credentials)
export type WhatsAppConfig = WhatsappClientConfig;

export interface WhatsAppStatus {
  isConnected: boolean;
  config?: WhatsAppConfig;
  displayPhoneNumber?: string;
  isLoading: boolean;
  error?: Error;
}

/**
 * Hook to check WhatsApp Business connection status for the current user
 */
export function useWhatsAppStatus(): WhatsAppStatus {
  const { isAuthenticated } = useAuth();

  const { data: config, isLoading, error } = useQuery<WhatsAppConfig>({
    queryKey: ['/api/whatsapp/config'],
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    refetchOnWindowFocus: false,
    retry: false, // Don't retry if user hasn't set up WhatsApp yet
  });

  // Use the secure isConnected field from the API response
  const isConnected = Boolean(config?.isConnected);

  return {
    isConnected,
    config,
    displayPhoneNumber: config?.displayPhoneNumber,
    isLoading,
    error: error as Error,
  };
}