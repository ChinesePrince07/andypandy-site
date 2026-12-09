import type { Metadata } from "next";
import Link from "next/link";
import { getProjectsWithPins } from "@/lib/projects";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Projects",
};

export default async function ProjectsPage() {
  const projects = await getProjectsWithPins();

  return (
    <div>
      <section className="border-b border-rule px-4 py-5 sm:px-11 sm:py-6">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div className="min-w-0">
            <h1
              data-parallax="0.04"
              className="headline"
              style={{ fontSize: "clamp(34px, 4.4vw, 56px)" }}
            >
              Projects
            </h1>
          </div>
          <a
            href="https://github.com/ChinesePrince07"
            target="_blank"
            rel="noopener noreferrer"
            className="mono shrink-0 border-b border-accent pb-px text-[10px] uppercase tracking-[0.16em] text-accent"
          >
            github.com/ChinesePrince07
          </a>
        </div>
        <p
          className="mt-2 max-w-[680px] text-[14px] italic text-muted sm:text-[15px]"
        >
          I catalogue my web, hardware, embedded, and iOS projects here, with source code on GitHub.
        </p>
      </section>

      {/* ------------------------------ the archive ------------------------- */}
      <section className="px-4 pb-3 pt-6 sm:px-11">
        <div
          className="mono flex items-baseline justify-between gap-4 text-[10px] uppercase tracking-[0.2em]"
        >
          <h2 className="headline text-[19px] normal-case tracking-normal text-accent">Project archive</h2>
          <span className="text-faint">{projects.length} entries</span>
        </div>
        <div className="rule-bar mt-3" />
      </section>

      {projects.map((project) => (
        <Link
          key={project.slug}
          href={`/projects/${project.slug}`}
          aria-labelledby={`project-${project.slug}`}
          className="group grid items-start gap-x-4 border-b border-hairline px-4 py-5 transition-colors hover:bg-wash sm:grid-cols-[1fr_200px] sm:px-11"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <h3
                id={`project-${project.slug}`}
                className="headline text-[23px] leading-tight transition-colors group-hover:text-accent"
              >
                {project.name}
              </h3>
              {project.pinned && (
                <span className="mono shrink-0 text-[8.5px] uppercase tracking-[0.14em] text-accent">
                  Pinned
                </span>
              )}
              {/* The rail carries the live URLs; here a marker is enough. */}
              {project.demo && (
                <span className="mono shrink-0 text-[8.5px] uppercase tracking-[0.14em] text-faint">
                  Live
                </span>
              )}
              {project.appStore && (
                <span className="mono shrink-0 text-[8.5px] uppercase tracking-[0.14em] text-faint">
                  App Store
                </span>
              )}
            </div>

            <p className="mt-1 max-w-[620px] text-[14.5px] leading-snug text-body-soft">
              {project.description}
            </p>
            <div className="mono mt-1.5 text-[9px] uppercase tracking-[0.12em] text-faint sm:hidden">
              {project.tags.join(", ")}
            </div>
          </div>

          <div className="mono hidden pt-1.5 text-[9px] uppercase tracking-[0.12em] text-faint sm:block">
            {project.tags.join(", ")}
          </div>
        </Link>
      ))}
    </div>
  );
}
