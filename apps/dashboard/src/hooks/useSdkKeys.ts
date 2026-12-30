'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getSdkKeys, createSdkKey, rotateSdkKey, revokeSdkKey } from '@/lib/dashboardApi';

export const sdkKeyQueryKeys = {
  all: ['sdk-keys'] as const,
  list: (organizationId: string) => ['sdk-keys', organizationId] as const,
};

export function useSdkKeys(organizationId: string) {
  return useQuery({
    queryKey: sdkKeyQueryKeys.list(organizationId),
    queryFn: () => getSdkKeys(organizationId),
    enabled: Boolean(organizationId),
  });
}

export function useCreateSdkKey(organizationId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: { projectId?: string; environmentId?: string; expiresAt?: string }) =>
      createSdkKey(organizationId, dto),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: sdkKeyQueryKeys.list(organizationId),
      });
    },
  });
}

export function useRotateSdkKey(organizationId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (keyId: string) => rotateSdkKey(organizationId, keyId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: sdkKeyQueryKeys.list(organizationId),
      });
    },
  });
}

export function useRevokeSdkKey(organizationId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (keyId: string) => revokeSdkKey(organizationId, keyId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: sdkKeyQueryKeys.list(organizationId),
      });
    },
  });
}
