'use client';

import { useQuery } from '@tanstack/react-query';
import { getFlagComparison } from '@/lib/dashboardApi';

export function useFlagComparison(
  organizationId: string | undefined,
  projectId: string | undefined,
) {
  return useQuery({
    queryKey: ['flags', 'comparison', organizationId, projectId],
    queryFn: () => getFlagComparison(organizationId!, projectId!),
    enabled: Boolean(organizationId && projectId),
  });
}
