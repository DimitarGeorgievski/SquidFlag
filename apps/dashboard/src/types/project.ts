export interface ProjectResponse {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  createdAt: string;
  archivedAt?: string | null;
}
export type ArchivedProject = {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  createdAt: string;
  archivedAt: string;
  organization: {
    name: string;
    slug: string;
    archivedAt: string | null;
  };
};
