import type { EnvironmentResponse } from '@/types/environment';
import { EnvironmentCard } from './environmentCard';
import { Pagination } from '@/components/ui/pagination';

type EnvironmentListItem = {
  environment: EnvironmentResponse;
  projectName: string;
  organizationName: string;
};

type EnvironmentListProps = {
  environments: EnvironmentListItem[];
  page: number;
  onPageChange: (page: number) => void;
};

export function EnvironmentList({ environments, page, onPageChange }: EnvironmentListProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {environments.slice((page - 1) * 10, page * 10).map((item) => (
          <EnvironmentCard
            key={item.environment.id}
            environment={item.environment}
            projectName={item.projectName}
            organizationName={item.organizationName}
          />
        ))}
      </div>

      <Pagination page={page} totalItems={environments.length} onPageChange={onPageChange} />
    </div>
  );
}
