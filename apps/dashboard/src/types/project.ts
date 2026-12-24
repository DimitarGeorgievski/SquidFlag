export interface ProjectResponse {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  createdAt: string;
  archivedAt?: string | null;
}
