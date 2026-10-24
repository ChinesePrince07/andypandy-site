import matter from "gray-matter";
import { marked, TextRenderer } from "marked";
import { extractFootnotes, type Footnote } from "./footnotes";
import { r2Delete, r2GetText, r2List, r2Put } from "./r2-storage";

export interface EssayHeading {
  id: string;
  title: string;
}

export interface RenderedFootnote extends Footnote {
  html: string;
}

export interface Post {
  slug: string;
  title: string;
  date: string;
  description: string;
  content: string;
  pinned?: boolean;
  kind?: string;
  theme?: string;
  series?: string;
  seriesPart?: number;
  dek?: string;
  words: number;
  minutes: number;
  headings?: EssayHeading[];
  footnotes?: RenderedFootnote[];
}

const BLOG_PREFIX = "blog/";

function keyFor(slug: string): string {
  return `${BLOG_PREFIX}${slug}.md`;
}

function slugFromKey(key: string): string | null {
  if (!key.startsWith(BLOG_PREFIX) || !key.endsWith(".md")) return null;
  return key.slice(BLOG_PREFIX.length, -3);
}

function stringValue(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

function dateValue(value: unknown): string {
  if (typeof value === "string") return value;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  return "";
}

function headingSlug(value: string): string {
  return (
    value
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[’']/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "section"
  );
}

function postMetadata(
  slug: string,
  data: Record<string, unknown>,
  content: string,
): Omit<Post, "content"> {
  const description = stringValue(data.description) ?? "";
  const words = content.trim() ? content.trim().split(/\s+/).length : 0;
  const seriesPart =
    typeof data.seriesPart === "number" && Number.isFinite(data.seriesPart)
      ? data.seriesPart
      : undefined;

  return {
    slug,
    title: stringValue(data.title) ?? slug,
    date: dateValue(data.date),
    description,
    pinned: data.pinned === true,
    kind: stringValue(data.kind),
    theme: stringValue(data.theme),
    series: stringValue(data.series),
    seriesPart,
    dek: stringValue(data.dek) ?? description,
    words,
    minutes: Math.ceil(words / 230),
  };
}

export async function getAllPosts(): Promise<Post[]> {
  const objects = await r2List(BLOG_PREFIX);
  const posts: Post[] = [];

  for (const obj of objects) {
    const slug = obj.Key ? slugFromKey(obj.Key) : null;
    if (!slug) continue;

    const text = await r2GetText(obj.Key!);
    if (!text) continue;

    const { data, content } = matter(text);
    posts.push({ ...postMetadata(slug, data, content), content });
  }

  return posts.sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return a.date > b.date ? -1 : 1;
  });
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  const text = await r2GetText(keyFor(slug));
  if (!text) return null;

  const { data, content } = matter(text);
  const metadata = postMetadata(slug, data, content);
  const extracted =
    metadata.kind === "essay"
      ? extractFootnotes(content)
      : { body: content, notes: [] };
  const headings: EssayHeading[] = [];
  const headingCounts = new Map<string, number>();
  const renderer = new marked.Renderer();
  renderer.image = ({ href, title, text }) => {
    const isVideo = /\.(mp4|mov|webm|ogg)(\?.*)?$/i.test(href || "");
    if (isVideo) {
      return `<video src="${href}" controls style="max-width: 50%; height: auto;"></video>`;
    }
    const alt = text ? ` alt="${text}"` : "";
    const t = title ? ` title="${title}"` : "";
    return `<img src="${href}"${alt}${t} style="max-width: 50%; height: auto;" />`;
  };
  renderer.heading = function ({ tokens, depth }) {
    const html = this.parser.parseInline(tokens);
    if (metadata.kind !== "essay" || depth !== 2) {
      return `<h${depth}>${html}</h${depth}>\n`;
    }

    const title = this.parser.parseInline(tokens, new TextRenderer());
    const baseId = headingSlug(title);
    const count = (headingCounts.get(baseId) ?? 0) + 1;
    headingCounts.set(baseId, count);
    const id = count === 1 ? baseId : `${baseId}-${count}`;
    headings.push({ id, title });
    return `<h2 id="${id}">${html}</h2>\n`;
  };
  const rendered = await marked(extracted.body, {
    gfm: true,
    breaks: false,
    renderer,
  });
  const footnotes = await Promise.all(
    extracted.notes.map(async (note) => ({
      ...note,
      html: await marked(note.content, { gfm: true, breaks: false }),
    })),
  );

  return {
    ...metadata,
    content: rendered,
    headings,
    footnotes,
  };
}

export async function savePost(slug: string, fileContent: string) {
  await r2Put(keyFor(slug), fileContent, "text/markdown; charset=utf-8");
}

export async function deletePost(slug: string) {
  await r2Delete(keyFor(slug));
}

export async function getRawPost(
  slug: string,
): Promise<{ frontmatter: Record<string, unknown>; content: string } | null> {
  const text = await r2GetText(keyFor(slug));
  if (!text) return null;
  const { data, content } = matter(text);
  return { frontmatter: data, content };
}
