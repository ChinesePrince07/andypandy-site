import Link from "next/link";
import { notFound } from "next/navigation";
import Comments from "@/components/comments";
import Handwritten from "@/components/handwritten";
import ReadingProgress from "@/components/reading-progress";
import { isAdmin } from "@/lib/admin-auth";
import { getAllPosts, getPostBySlug } from "@/lib/blog";

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post || post.kind !== "essay") return {};
  return { title: post.title, description: post.dek || post.description };
}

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

export default async function EssayPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [post, allPosts, admin] = await Promise.all([
    getPostBySlug(slug),
    getAllPosts(),
    isAdmin(),
  ]);
  if (!post || post.kind !== "essay") notFound();

  const headings = post.headings ?? [];
  const footnotes = post.footnotes ?? [];
  const seriesEssays = post.series
    ? allPosts.filter(
        (candidate) =>
          candidate.kind === "essay" && candidate.series === post.series,
      )
    : [];
  const previous =
    post.series && post.seriesPart !== undefined
      ? seriesEssays.find(
          (candidate) => candidate.seriesPart === post.seriesPart! - 1,
        )
      : undefined;
  const next =
    post.series && post.seriesPart !== undefined
      ? seriesEssays.find(
          (candidate) => candidate.seriesPart === post.seriesPart! + 1,
        )
      : undefined;
  const seriesTotal = seriesEssays.reduce(
    (total, candidate) => Math.max(total, candidate.seriesPart ?? 0),
    Math.max(post.seriesPart ?? 0, seriesEssays.length, 1),
  );
  const topLabel = post.series
    ? `ON ${post.series.toUpperCase()} · PART ${post.seriesPart ?? 1} OF ${seriesTotal}`
    : `ESSAY${post.theme ? ` · ${post.theme.toUpperCase()}` : ""}`;

  return (
    <article>
      <ReadingProgress />
      <header className="border-b border-rule px-4 py-8 sm:px-11 sm:py-12">
        <div className="mono flex items-center justify-between gap-4 text-[10px] uppercase tracking-[0.16em]">
          <Link
            href="/essays"
            className="text-muted transition-colors hover:text-accent"
          >
            &larr; Essays
          </Link>
          {admin && (
            <Link
              href={`/admin/edit/${slug}`}
              className="text-muted transition-colors hover:text-accent"
            >
              Edit
            </Link>
          )}
        </div>

        <p className="mono mt-8 text-[10px] uppercase tracking-[0.18em] text-accent">
          {topLabel}
        </p>
        <h1
          className="headline mt-3 max-w-[980px]"
          style={{ fontSize: "clamp(44px, 6.4vw, 72px)", lineHeight: 0.98 }}
        >
          {post.title}
        </h1>
        {(post.dek || post.description) && (
          <p className="mt-5 max-w-[760px] text-xl leading-relaxed text-body-soft sm:text-2xl">
            {post.dek || post.description}
          </p>
        )}
        <p className="mono mt-6 text-[10px] uppercase leading-relaxed tracking-[0.12em] text-muted">
          By Andy Zhang · <time dateTime={post.date}>{longDate(post.date)}</time>
          {" · "}
          {post.words.toLocaleString()} words · {post.minutes} min · {footnotes.length}{" "}
          {footnotes.length === 1 ? "note" : "notes"}
        </p>
      </header>

      <div className="px-4 py-10 sm:px-11 sm:py-12">
        <div className="grid min-w-0 items-start gap-y-8 md:grid-cols-[160px_minmax(0,700px)] md:gap-x-10 xl:gap-x-12">
          {headings.length > 0 ? (
            <nav
              aria-label="Essay contents"
              className="border-t border-rule pt-4 md:sticky md:top-10"
            >
              <h2 className="mono text-[10px] uppercase tracking-[0.18em] text-muted">
                Contents
              </h2>
              <ol className="mt-3 space-y-2">
                {headings.map((heading) => (
                  <li key={heading.id}>
                    <a
                      href={`#${heading.id}`}
                      className="block text-sm leading-snug text-muted transition-colors hover:text-accent"
                    >
                      {heading.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          ) : (
            <div aria-hidden="true" />
          )}

          <div className="min-w-0 max-w-[700px]">
            <div
              className="prose essay-prose max-w-[700px]"
              dangerouslySetInnerHTML={{ __html: post.content }}
            />

            {footnotes.length > 0 && (
              <section
                aria-labelledby="essay-notes-heading"
                className="mt-14 border-t border-rule pt-8"
              >
                <Handwritten
                  as="h2"
                  seed={`${slug}:notes`}
                  html="Notes"
                  id="essay-notes-heading"
                  className="headline hand text-[34px]"
                />
                <ol className="mt-5 list-decimal space-y-5 pl-6 text-body marker:text-accent">
                  {footnotes.map((note) => (
                    <li key={note.id} id={note.id} className="scroll-mt-12 pl-1">
                      <div
                        className="prose essay-note inline text-[15px]"
                        dangerouslySetInnerHTML={{ __html: note.html }}
                      />{" "}
                      <span className="inline-flex gap-1">
                        {note.backReferenceIds.map((referenceId, index) => (
                          <a
                            key={referenceId}
                            href={`#${referenceId}`}
                            aria-label={`Back to footnote ${note.label} reference ${index + 1}`}
                            className="mono text-accent"
                          >
                            ↩
                          </a>
                        ))}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {post.series && (previous || next) && (
              <nav
                aria-label={`${post.series} essay series`}
                className="mt-14 grid gap-3 border-t border-rule pt-8 sm:grid-cols-2"
              >
                {previous ? (
                  <Link
                    href={`/essays/${previous.slug}`}
                    className="border border-rule p-4 transition-colors hover:border-accent"
                  >
                    <span className="mono text-[9px] uppercase tracking-[0.16em] text-muted">
                      &larr; Previous
                    </span>
                    <span className="headline mt-2 block text-[23px] leading-tight">
                      {previous.title}
                    </span>
                  </Link>
                ) : (
                  <span />
                )}
                {next && (
                  <Link
                    href={`/essays/${next.slug}`}
                    className="border border-rule p-4 text-right transition-colors hover:border-accent"
                  >
                    <span className="mono text-[9px] uppercase tracking-[0.16em] text-muted">
                      Next &rarr;
                    </span>
                    <span className="headline mt-2 block text-[23px] leading-tight">
                      {next.title}
                    </span>
                  </Link>
                )}
              </nav>
            )}

            <Comments slug={slug} isAdmin={admin} />
          </div>
        </div>
      </div>
    </article>
  );
}
