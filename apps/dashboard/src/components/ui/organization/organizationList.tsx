import { OrganizationCard } from './organizationCard';

export type Organization = {
  id: string;
  name: string;
  slug: string;
  role: string;
};

type OrganizationListProps = {
  organizations: Organization[];
};

export function OrganizationList({ organizations }: OrganizationListProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {organizations.map((organization) => (
        <OrganizationCard
          key={organization.id}
          id={organization.id}
          name={organization.name}
          slug={organization.slug}
          role={organization.role}
        />
      ))}
    </div>
  );
}
