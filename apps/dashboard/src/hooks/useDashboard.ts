'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getProjects,
  getEnvironments,
  getFlags,
  getFlag,
  getDeploymentStatus,
  getDeploymentHistory,
  discardDeployment,
  revertDeployment,
  publishDeployment,
  getAuditLogs,
  restoreFlag,
} from '@/lib/dashboardApi';
import { DeploymentHistoryItem, DeploymentStatusResponse, RestoreFlagParams } from '@/types/flag';
import { AxiosError } from 'axios';

export const dashboardKeys = {
  all: ['dashboard'] as const,
  projects: (organizationId: string) => [...dashboardKeys.all, 'projects', organizationId] as const,
  environments: (organizationId: string, projectId: string) =>
    [...dashboardKeys.all, 'environments', organizationId, projectId] as const,
  flags: (organizationId: string, projectId: string, environmentId: string) =>
    [...dashboardKeys.all, 'flags', organizationId, projectId, environmentId] as const,
  flagDetail: (organizationId: string, projectId: string, environmentId: string, flagKey: string) =>
    [
      ...dashboardKeys.all,
      'flag-detail',
      organizationId,
      projectId,
      environmentId,
      flagKey,
    ] as const,
  deploymentStatus: (organizationId: string, projectId: string, environmentId: string) =>
    [...dashboardKeys.all, 'deployment-status', organizationId, projectId, environmentId] as const,

  deploymentHistory: (organizationId: string, projectId: string, environmentId: string) =>
    [...dashboardKeys.all, 'deployment-history', organizationId, projectId, environmentId] as const,
  auditLogs: (organizationId: string, page: number, limit: number) =>
    [...dashboardKeys.all, 'audit-logs', organizationId, page, limit] as const,
};

export function useProjects(organizationIds: string[]) {
  return useQuery({
    queryKey: [...dashboardKeys.all, 'projects', organizationIds],
    queryFn: async () => {
      const projects = await Promise.all(
        organizationIds.map((organizationId) => getProjects(organizationId)),
      );

      return projects.flat();
    },
    enabled: organizationIds.length > 0,
  });
}

export function useEnvironments(organizationId: string, projectId: string) {
  return useQuery({
    queryKey: dashboardKeys.environments(organizationId, projectId),
    queryFn: () => getEnvironments(organizationId, projectId),
    enabled: Boolean(organizationId && projectId),
  });
}

export function useFlags(
  organizationId: string,
  projectId: string,
  environmentId: string,
  archived = false,
) {
  return useQuery({
    queryKey: [...dashboardKeys.flags(organizationId, projectId, environmentId), { archived }],
    queryFn: () => getFlags(organizationId, projectId, environmentId, undefined, archived),
    enabled: Boolean(organizationId && projectId && environmentId),
  });
}

export function useFlagDetail(
  organizationId: string,
  projectId: string,
  environmentId: string,
  flagKey: string,
) {
  return useQuery({
    queryKey: dashboardKeys.flagDetail(organizationId, projectId, environmentId, flagKey),
    queryFn: () => getFlag(organizationId, projectId, environmentId, flagKey),
    enabled: Boolean(organizationId && projectId && environmentId && flagKey),
  });
}

export function useDeploymentStatus(
  organizationId: string,
  projectId: string,
  environmentId: string,
) {
  return useQuery<DeploymentStatusResponse>({
    queryKey: dashboardKeys.deploymentStatus(organizationId, projectId, environmentId),
    queryFn: () => getDeploymentStatus(organizationId, projectId, environmentId),
    enabled: Boolean(organizationId && projectId && environmentId),
  });
}

export function useDeploymentHistory(
  organizationId: string,
  projectId: string,
  environmentId: string,
) {
  return useQuery<DeploymentHistoryItem[]>({
    queryKey: dashboardKeys.deploymentHistory(organizationId, projectId, environmentId),
    queryFn: () => getDeploymentHistory(organizationId, projectId, environmentId),
    enabled: Boolean(organizationId && projectId && environmentId),
  });
}

type DeploymentMutationParams = {
  organizationId: string;
  projectId: string;
  environmentId: string;
  flagKey: string;
};

async function invalidateDeploymentQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  params: DeploymentMutationParams,
) {
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: dashboardKeys.deploymentStatus(
        params.organizationId,
        params.projectId,
        params.environmentId,
      ),
    }),
    queryClient.invalidateQueries({
      queryKey: dashboardKeys.deploymentHistory(
        params.organizationId,
        params.projectId,
        params.environmentId,
      ),
    }),
    queryClient.invalidateQueries({
      queryKey: dashboardKeys.flags(params.organizationId, params.projectId, params.environmentId),
    }),
    queryClient.invalidateQueries({
      queryKey: dashboardKeys.flagDetail(
        params.organizationId,
        params.projectId,
        params.environmentId,
        params.flagKey,
      ),
    }),
  ]);
}

export function usePublishDeployment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: DeploymentMutationParams) =>
      publishDeployment(
        params.organizationId,
        params.projectId,
        params.environmentId,
        params.flagKey,
      ),
    onSuccess: async (_data, params) => {
      await invalidateDeploymentQueries(queryClient, params);
    },
  });
}

export function useDiscardDeployment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: DeploymentMutationParams) =>
      discardDeployment(
        params.organizationId,
        params.projectId,
        params.environmentId,
        params.flagKey,
      ),
    onSuccess: async (_data, params) => {
      await invalidateDeploymentQueries(queryClient, params);
    },
  });
}

export function useRevertDeployment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: DeploymentMutationParams & { targetVersion: number }) =>
      revertDeployment(
        params.organizationId,
        params.projectId,
        params.environmentId,
        params.flagKey,
        params.targetVersion,
      ),
    onSuccess: async (_data, params) => {
      await invalidateDeploymentQueries(queryClient, params);
    },
  });
}

export function useAuditLogs(organizationId: string, page: number, limit: number) {
  return useQuery({
    queryKey: dashboardKeys.auditLogs(organizationId, page, limit),
    queryFn: () => getAuditLogs(organizationId, page, limit),
    enabled: Boolean(organizationId),
  });
}

export function useRestoreFlag() {
  const queryClient = useQueryClient();

  return useMutation<
    { success: boolean },
    AxiosError<{ message?: string | string[] }>,
    RestoreFlagParams
  >({
    mutationFn: (params) =>
      restoreFlag(params.organizationId, params.projectId, params.environmentId, params.flagKey),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [...dashboardKeys.all, 'flags'],
      });
    },
  });
}
