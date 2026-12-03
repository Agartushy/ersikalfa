import { Bookmark, Eye, Heart, MessageSquare } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { ProjectItem } from '../types';

interface ProjectCardProps {
  project: ProjectItem;
  onLikeToggle?: (projectId: string) => void;
  onBookmarkToggle?: (projectId: string) => void;
}

export function ProjectCard({
  project,
  onLikeToggle,
  onBookmarkToggle,
}: ProjectCardProps) {
  const { navigate } = useAuth();

  return (
    <article className="group rounded-xl glass-panel overflow-hidden flex flex-col transition-all duration-150 hover:border-pink-400/35">
      <button
        type="button"
        onClick={() => navigate('project', { projectId: project.id })}
        className="relative aspect-[16/9] w-full bg-[#070510] overflow-hidden text-left cursor-pointer"
      >
        <img
          src={project.cover_url || '/gallery/One%20Piece.jpg'}
          alt={project.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070510]/90 via-[#070510]/20 to-transparent" />
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-[11px] text-violet-200">
          <span className="truncate font-medium text-cyan-300">
            {project.category}
          </span>
          {project.visibility === 'private' && (
            <span className="font-mono text-[10px] text-amber-300">Private</span>
          )}
        </div>
      </button>

      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
        <div>
          <button
            type="button"
            onClick={() => navigate('project', { projectId: project.id })}
            className="text-left block w-full cursor-pointer"
          >
            <h3 className="font-display text-sm font-semibold text-white group-hover:text-pink-300 transition-colors line-clamp-1">
              {project.title}
            </h3>
          </button>
          <p className="text-xs text-violet-200/70 mt-1 line-clamp-2 leading-relaxed">
            {project.description || 'Interactive HTML/CSS/JS community build.'}
          </p>
        </div>

        <div className="pt-2.5 border-t border-violet-400/15 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() =>
              navigate('profile', { username: project.author.username })
            }
            className="flex items-center gap-2 min-w-0 cursor-pointer hover:opacity-90"
          >
            <img
              src={
                project.author.avatar_url ||
                '/gallery/Monkey%20D_%20Luffy%20_%20One%20Piece.jpg'
              }
              alt={project.author.display_name}
              referrerPolicy="no-referrer"
              className="w-5 h-5 rounded-full object-cover shrink-0"
            />
            <span className="text-[11px] text-violet-200/85 truncate">
              {project.author.display_name}
            </span>
          </button>

          <div className="flex items-center gap-2.5 text-[11px] text-violet-300/75 font-mono-tabular shrink-0">
            <button
              type="button"
              onClick={() => onLikeToggle?.(project.id)}
              className={`inline-flex items-center gap-1 transition-colors cursor-pointer ${
                project.viewer_liked ? 'text-pink-400' : 'hover:text-white'
              }`}
              aria-label={`Like ${project.title}`}
            >
              <Heart
                className={`w-3 h-3 ${
                  project.viewer_liked ? 'fill-current' : ''
                }`}
              />
              <span>{project.likes_count}</span>
            </button>

            <span className="inline-flex items-center gap-1">
              <MessageSquare className="w-3 h-3" />
              <span>{project.comments_count}</span>
            </span>

            <span className="inline-flex items-center gap-1">
              <Eye className="w-3 h-3" />
              <span>{project.views_count}</span>
            </span>

            {onBookmarkToggle && (
              <button
                type="button"
                onClick={() => onBookmarkToggle(project.id)}
                className={`inline-flex items-center transition-colors cursor-pointer ${
                  project.viewer_bookmarked
                    ? 'text-cyan-300'
                    : 'hover:text-white'
                }`}
                aria-label={`Bookmark ${project.title}`}
              >
                <Bookmark
                  className={`w-3 h-3 ${
                    project.viewer_bookmarked ? 'fill-current' : ''
                  }`}
                />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
