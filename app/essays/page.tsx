import type { Metadata } from "next";
import Link from "next/link";
import Handwritten from "@/components/handwritten";
import { getAllPosts } from "@/lib/blog";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Essays",
};

const INTRO =
  "Longer pieces on questions I can't stop turning over. Slower than the blog; each one is finished before it goes up.";

function longDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  // Date-only frontmatter parses as UTC midnight; show it in UTC so it doesn't slip a day.
  const dateOnly = /^\d{4}-\d{2}-\d{2}(T00:00:00(\.000)?Z)?$/.test(value);
  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(dateOnly ? { timeZone: "UTC" } : {}),
  });
}

export default async function EssaysPage({
  searchParams,
}: {
  searchParams: Promise<{ theme?: string | string[] }>;
}) {
  const { theme: themeParam } = await searchParams;
  const activeTheme = Array.isArray(themeParam) ? themeParam[0] : themeParam;
  const essays = (await getAllPosts()).filter(
    (post) => post.kind === "essay",
  );
  const themes = [
    ...new Set(
      essays
        .map((essay) => essay.theme)
        .filter((theme): theme is string => Boolean(theme)),
    ),
  ].sort((a, b) => a.localeCompare(b));
  const visibleEssays = activeTheme
    ? essays.filter((essay) => essay.theme === activeTheme)
    : essays;
  const pinnedEssay = essays.find((essay) => essay.pinned);

  return (
    <div>
      <header className="border-b border-rule px-4 py-8 sm:px-11 sm:py-12">
        <Handwritten
          as="h1"
          seed="essays:index-title"
          html="Essays"
          className="headline hand"
          style={{ fontSize: "clamp(48px, 7vw, 78px)", lineHeight: 1 }}
        />
        <p className="mt-4 max-w-[660px] text-lg leading-relaxed text-body-soft">
          {INTRO}
        </p>

        {essays.length > 0 && (
          <nav
            aria-label="Filter essays by theme"
            className="mt-7 flex flex-wrap gap-2"
          >
            <Link
              href="/essays"
              aria-current={!activeTheme ? "page" : undefined}
              className={`mono inline-flex min-h-11 items-center rounded-full border px-4 py-2 text-[10px] uppercase tracking-[0.14em] transition-colors ${
                !activeTheme
                  ? "border-ink bg-ink text-paper"
                  : "border-rule text-muted hover:border-ink hover:text-ink"
              }`}
            >
              All
            </Link>
            {themes.map((theme) => {
              const active = theme === activeTheme;
              return (
                <Link
                  key={theme}
                  href={{ pathname: "/essays", query: { theme } }}
                  aria-current={active ? "page" : undefined}
                  className={`mono inline-flex min-h-11 items-center rounded-full border px-4 py-2 text-[10px] uppercase tracking-[0.14em] transition-colors ${
                    active
                      ? "border-ink bg-ink text-paper"
                      : "border-rule text-muted hover:border-ink hover:text-ink"
                  }`}
                >
                  {theme}
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      <div className="flex flex-wrap items-start gap-x-12 gap-y-12 px-4 py-10 sm:px-11 sm:py-12">
        <section
          aria-label="Essay list"
          className="min-w-0 flex-[999_1_560px]"
        >
          {essays.length === 0 ? (
            <p className="border-t border-rule py-8 italic text-muted">
              No essays yet—I’m still turning the first one over.
            </p>
          ) : visibleEssays.length === 0 ? (
            <p className="border-t border-rule py-8 italic text-muted">
              No essays have been filed under that theme yet.
            </p>
          ) : (
            <ol className="border-t border-rule">
              {visibleEssays.map((essay) => (
                <li key={essay.slug} className="border-b border-rule py-7">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                    <h2
                      className="headline min-w-0 text-[32px] leading-none"
                      style={{ letterSpacing: "-0.018em" }}
                    >
                      <Link
                        href={`/essays/${essay.slug}`}
                        className="transition-colors hover:text-accent"
                      >
                        {essay.title}
                      </Link>
                    </h2>
                    <time
                      dateTime={essay.date}
                      className="mono ml-auto shrink-0 text-right text-[10px] uppercase tracking-[0.12em] text-muted"
                    >
                      {longDate(essay.date)}
                    </time>
                  </div>
                  {(essay.dek || essay.description) && (
                    <p className="mt-3 max-w-[650px] text-[16px] leading-relaxed text-body-soft">
                      {essay.dek || essay.description}
                    </p>
                  )}
                  <p className="mono mt-3 text-[10px] uppercase tracking-[0.12em] text-muted">
                    {essay.words.toLocaleString()} words · {essay.minutes} min
                    {essay.theme ? ` · ${essay.theme}` : ""}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>

        <aside
          aria-label="Essay recommendations and subscription"
          className="min-w-0 flex-[1_1_260px] space-y-10"
        >
          {pinnedEssay && (
            <section>
              <Handwritten
                as="h2"
                seed="essays:start-here"
                html="Start here"
                className="headline hand text-[30px]"
              />
              <Link
                href={`/essays/${pinnedEssay.slug}`}
                className="mt-3 block border border-rule bg-wash p-5 transition-colors hover:border-accent"
              >
                <span className="mono text-[9px] uppercase tracking-[0.16em] text-accent">
                  Recommended
                </span>
                <span className="headline mt-2 block text-[25px] leading-tight">
                  {pinnedEssay.title}
                </span>
                {(pinnedEssay.dek || pinnedEssay.description) && (
                  <span className="mt-2 block text-sm leading-relaxed text-muted">
                    {pinnedEssay.dek || pinnedEssay.description}
                  </span>
                )}
              </Link>
            </section>
          )}

          <section>
            <Handwritten
              as="h2"
              seed="essays:follow-along"
              html="Follow along"
              className="headline hand text-[30px]"
            />
            <p className="mt-3 text-sm leading-relaxed text-muted">
              New essays and blog posts arrive in the same feed.
            </p>
            <Link
              href="/feed.xml"
              className="mono mt-3 inline-block border-b border-accent pb-px text-[10px] uppercase tracking-[0.16em] text-accent"
            >
              Follow the RSS feed &#8599;
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
