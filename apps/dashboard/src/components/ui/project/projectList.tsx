import type { ProjectResponse } from '@/types/project';
import { ProjectCard } from './projectCard';

type ProjectListProps = {
  projects: ProjectResponse[];
};

export function ProjectList({ projects }: ProjectListProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {projects.map((project) => (
        <ProjectCard key={project.id} project={project} />
      ))}
    </div>
  );
}
