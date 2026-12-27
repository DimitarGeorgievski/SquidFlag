export interface EnvironmentResponse {
  id: string;
  key: string;
  name: string;
  organizationId: string;
  projectId: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}
export type ArchivedEnvironment = EnvironmentResponse & {
  archivedAt: string;
  project: {
    name: string;
    archivedAt: string | null;
    organization: {
      name: string;
      archivedAt: string | null;
    };
  };
};
