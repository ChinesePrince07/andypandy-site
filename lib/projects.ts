import { unstable_cache } from "next/cache";
import {
  normalizeLiveSitesConfig,
  type LiveSitesConfig,
} from "./live-sites";
import { r2GetText } from "./r2-storage";

export interface Project {
  name: string;
  slug: string;
  description: string;
  tags: string[];
  emoji: string;
  demo?: string;
  appStore?: string;
  repo?: string; // ponytail: no repo = no Source link, no README
  pinned?: boolean;
  liveSiteOrder?: number;
  liveSiteHidden?: boolean;
}

export const projects: Project[] = [
  {
    name: "Brain Skills",
    slug: "brain-skills",
    repo: "ChinesePrince07/brain-skills",
    description:
      "Mental tricks you can train. First skill: name the weekday of any date in your head, with Conway's Doomsday rule, step-by-step lessons and timed practice.",
    tags: ["JavaScript", "Math"],
    emoji: "🧠",
    demo: "https://brain.andypandy.org",
  },
  {
    name: "Composerdle",
    slug: "composerdle",
    repo: "ChinesePrince07/composerdle",
    description:
      "A daily classical-composer guessing game with fact clues and public-domain recordings with redacted scores. Shipped to the App Store as a native SwiftUI client over the same live API.",
    tags: ["JavaScript", "Swift", "iOS", "Web", "Music"],
    emoji: "🎼",
    demo: "https://composerdle.andypandy.org",
    appStore: "https://apps.apple.com/us/app/composerdle/id6794768172",
  },
  {
    name: "AI Usage Monitor",
    slug: "ai-usage-monitor",
    repo: "ChinesePrince07/ai-usage-monitor",
    description:
      "An ESP32 desk dashboard that tracks Claude, Codex, and Gemini CLI usage alongside live host statistics.",
    tags: ["C", "ESP32", "Hardware"],
    emoji: "📟",
  },
  {
    name: "Cbum Transformation",
    slug: "cbum-transformation",
    repo: "ChinesePrince07/Andy-Cbum-Transformation",
    description:
      "A local-first iOS training system for programming workouts, logging sets, and measuring readiness against personal health baselines.",
    tags: ["TypeScript", "React Native", "iOS"],
    emoji: "💪",
  },
  {
    name: "FitCheck",
    slug: "fitcheck",
    repo: "ChinesePrince07/fitcheck",
    description:
      "An AI virtual try-on app for previewing clothing on your own photo before you buy.",
    tags: ["JavaScript", "AI", "Web"],
    emoji: "👔",
    demo: "https://fitcheck.andypandy.org",
  },
  {
    name: "Andy's Swiss Knife",
    slug: "andy-swiss-knife",
    repo: "ChinesePrince07/Andy-Swiss-Knife",
    description:
      "A personal iOS Swiss-army app for todos, classes, dining, pomodoro, school events, and Canvas assignments.",
    tags: ["Swift", "iOS"],
    emoji: "🔪",
  },
  {
    name: "Servo Light Switch",
    slug: "servo-light-switch",
    repo: "ChinesePrince07/servo-light-switch",
    description:
      "A voice-controlled dorm light switch built with a XIAO ESP32C3, MG90S servo, and Apple HomeKit via HomeSpan.",
    tags: ["C++", "ESP32", "HomeKit"],
    emoji: "💡",
  },
  {
    name: "TI-84 GPT Hack",
    slug: "ti-84-gpt-hack",
    repo: "ChinesePrince07/TI-84-GPT-HACK",
    description:
      "A mod that gives a TI-84 Wi-Fi and ChatGPT. Reconstructed from Chromalock's original project after its repository was taken down.",
    tags: ["C", "ESP32", "Hardware"],
    emoji: "🧮",
  },
  {
    name: "Desmos Bezier Renderer",
    slug: "desmos-bezier-renderer",
    repo: "ChinesePrince07/DesmosBezierRenderer-mac",
    description:
      "Transforms images into Desmos art using Canny edge detection and Potrace to create parametric Bézier curves. Optimized for macOS.",
    tags: ["HTML", "Math", "macOS"],
    emoji: "📐",
    demo: "https://desmos.andypandy.org",
  },
  {
    name: "Suffield Drive",
    slug: "suffield-drive",
    repo: "ChinesePrince07/andypandy-suffield-drive",
    description:
      "A drive for Suffield students to access and share school resources.",
    tags: ["TypeScript", "Web"],
    emoji: "☁️",
    demo: "https://study.andypandy.org",
  },
  {
    name: "Taylor Series Visualizer",
    slug: "taylor-series",
    repo: "ChinesePrince07/taylorseries-CALCBC",
    description:
      "An interactive visualization of Taylor series approximations for Calc BC.",
    tags: ["HTML", "Math"],
    emoji: "📊",
    demo: "https://taylorseries-calcbc.vercel.app",
  },
  {
    name: "Chatbot UI",
    slug: "chatbot-ui",
    repo: "ChinesePrince07/chatbot-ui",
    description: "A chat interface for interacting with AI models.",
    tags: ["TypeScript", "AI"],
    emoji: "💬",
    demo: "https://chatbot-ui-phi-one-74.vercel.app",
  },
];

export const PINNED_KEY = "content/pinned-projects.json";
export const DELETED_KEY = "content/deleted-projects.json";
export const LIVE_SITES_KEY = "content/live-projects.json";

const loadPinnedSlugs = unstable_cache(
  async (): Promise<string[]> => {
    try {
      const text = await r2GetText(PINNED_KEY);
      if (!text) return [];
      return JSON.parse(text) as string[];
    } catch {
      return [];
    }
  },
  ["pinned-projects-slugs"],
  { tags: ["pinned-projects"], revalidate: 60 },
);

export async function getPinnedSlugs(): Promise<string[]> {
  return loadPinnedSlugs();
}

const loadDeletedSlugs = unstable_cache(
  async (): Promise<string[]> => {
    try {
      const text = await r2GetText(DELETED_KEY);
      if (!text) return [];
      return JSON.parse(text) as string[];
    } catch {
      return [];
    }
  },
  ["deleted-projects-slugs"],
  { tags: ["deleted-projects"], revalidate: 60 },
);

export async function getDeletedSlugs(): Promise<string[]> {
  return loadDeletedSlugs();
}

const loadLiveSitesConfig = unstable_cache(
  async (): Promise<LiveSitesConfig> => {
    try {
      const text = await r2GetText(LIVE_SITES_KEY);
      const saved = text
        ? (JSON.parse(text) as Partial<LiveSitesConfig>)
        : null;
      return normalizeLiveSitesConfig(projects, saved);
    } catch {
      return normalizeLiveSitesConfig(projects, null);
    }
  },
  ["live-projects-config"],
  { tags: ["live-projects"], revalidate: 60 },
);

export async function getLiveSitesConfig(): Promise<LiveSitesConfig> {
  return loadLiveSitesConfig();
}

// Public projects follow GitHub creation date (newest first), with soft-deleted projects hidden.
export async function getProjectsWithPins(): Promise<Project[]> {
  const [pinned, deleted, liveSites] = await Promise.all([
    getPinnedSlugs(),
    getDeletedSlugs(),
    getLiveSitesConfig(),
  ]);
  const liveSiteOrder = new Map(
    liveSites.order.map((slug, index) => [slug, index]),
  );
  const hiddenLiveSites = new Set(liveSites.hidden);
  const withPins = projects
    .filter((p) => !deleted.includes(p.slug))
    .map((p) => ({
      ...p,
      pinned: pinned.includes(p.slug),
      liveSiteOrder: liveSiteOrder.get(p.slug),
      liveSiteHidden: hiddenLiveSites.has(p.slug),
    }));
  // Pinned first, otherwise source order. Stable, so unpinned projects keep
  // their existing sequence rather than shuffling when something is pinned.
  return [
    ...withPins.filter((p) => p.pinned),
    ...withPins.filter((p) => !p.pinned),
  ];
}

// Admin view: every project with pinned + deleted flags (deleted shown last).
export async function getProjectsForAdmin(): Promise<
  (Project & { deleted: boolean })[]
> {
  const [pinned, deleted, liveSites] = await Promise.all([
    getPinnedSlugs(),
    getDeletedSlugs(),
    getLiveSitesConfig(),
  ]);
  const liveSiteOrder = new Map(
    liveSites.order.map((slug, index) => [slug, index]),
  );
  const hiddenLiveSites = new Set(liveSites.hidden);
  const all = projects.map((p) => ({
    ...p,
    pinned: pinned.includes(p.slug),
    deleted: deleted.includes(p.slug),
    liveSiteOrder: liveSiteOrder.get(p.slug),
    liveSiteHidden: hiddenLiveSites.has(p.slug),
  }));
  return [
    ...all.filter((p) => p.pinned && !p.deleted),
    ...all.filter((p) => !p.pinned && !p.deleted),
    ...all.filter((p) => p.deleted),
  ];
}
