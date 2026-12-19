import { selectVisibleLiveSites } from "@/lib/live-sites";
import { getLiveSitesConfig, getProjectsWithPins } from "@/lib/projects";
import { getFrontPageConfig } from "@/lib/front-page-store";
import { isHidden } from "@/lib/front-page";

// Things a visitor can open and play with right away, in this order.
// Add a project's slug here when a new toy (for example a Fourier visualizer) goes live.
const PLAYABLE = ["brain-skills", "composerdle", "desmos-bezier-renderer", "taylor-series"];

/** Standing "Play" column down the left edge of every page. */
export default async function Rail() {
  const [projects, config, frontPage] = await Promise.all([
    getProjectsWithPins(),
    getLiveSitesConfig(),
    getFrontPageConfig(),
  ]);
  if (isHidden("rail", frontPage)) return null;
  const live = selectVisibleLiveSites(projects, config);
  const play = PLAYABLE.flatMap((slug) => live.filter((p) => p.slug === slug));
  if (play.length === 0) return null;

  return (
    <aside
      data-block="rail"
      data-rail-hidden={config.hidden.join(",")}
      className="hidden w-[260px] shrink-0 border-r border-rule py-8 lg:block"
    >
      <h2 className="mx-7 mb-2 border-b-2 border-ink pb-2.5 text-[21px] leading-none text-accent">
        Play
      </h2>

      {play.map((project) => (
        <a
          key={project.slug}
          data-rail={project.slug}
          href={project.demo}
          target="_blank"
          rel="noopener noreferrer"
          className="mx-7 block border-b border-hairline py-4 transition-colors hover:text-accent"
        >
          <span className="block text-[17px] leading-tight">{project.name}</span>
          <span className="mt-1.5 block line-clamp-3 text-[13.5px] leading-snug text-body-soft">
            {project.description}
          </span>
          {/* selectVisibleLiveSites only returns entries with a demo. */}
          <span className="mt-1.5 block truncate text-[12px] text-faint">
            {new URL(project.demo!).hostname}
          </span>
        </a>
      ))}
    </aside>
  );
}
