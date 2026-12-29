import fs from "node:fs";
import path from "node:path";
import snapshot from "./guides-snapshot.json";

export type UserGuideAudience = "customer" | "partner";

export interface RawGuideEntry {
  slug: string;
  repo: string;
  fileName: string;
  audience: UserGuideAudience;
  markdown: string;
}

export interface UserGuide {
  slug: string;
  repo: string;
  fileName: string;
  audience: UserGuideAudience;
  title: string;
  target: string;
  screenUrl: string;
  permission: string;
  lastVerified: string;
  relatedIssue: string;
  summary: string;
  bodyMarkdown: string;
}

interface GuideSource {
  repo: string;
  audience: UserGuideAudience;
  local?: boolean;
}

// 공개 저장소 5곳만 허용한다. 직원용 설명서(admin.front)는 고객용 사이트에서 절대 노출하지 않는다.
export const GUIDE_SOURCES: GuideSource[] = [
  { repo: "store.front", audience: "customer", local: true },
  { repo: "customer.front", audience: "customer" },
  { repo: "product.front", audience: "customer" },
  { repo: "posselect-shell", audience: "customer" },
  { repo: "partner.front", audience: "partner" },
];

const LOCAL_GUIDE_DIR = path.join(process.cwd(), "docs", "user-guide");
const CONTENTS_REVALIDATE_SECONDS = 3600;
const RAW_REVALIDATE_SECONDS = 300;
const FETCH_TIMEOUT_MS = 3000;

interface GitHubContentItem {
  name?: unknown;
  type?: unknown;
}

export function makeGuideSlug(repo: string, fileName: string): string {
  const base = fileName.replace(/\.md$/i, "");
  return repo === "partner.front" ? `partner-${base}` : base;
}

function cleanCellValue(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("<") && trimmed.endsWith(">")) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function parseMetaTable(lines: string[], startIndex: number): {
  meta: Record<string, string>;
  endIndex: number;
} {
  const meta: Record<string, string> = {};
  let index = startIndex;

  while (index < lines.length) {
    const trimmed = lines[index].trim();
    if (!trimmed.startsWith("|")) break;

    const cells = trimmed
      .slice(1, trimmed.endsWith("|") ? -1 : trimmed.length)
      .split("|")
      .map((cell) => cell.trim());

    if (cells.length >= 2) {
      const key = cells[0];
      const isSeparator = key.length > 0 && /^[-:\s]+$/.test(key);
      if (!isSeparator && key !== "항목") {
        meta[key] = cleanCellValue(cells.slice(1).join(" | "));
      }
    }
    index += 1;
  }

  return { meta, endIndex: index };
}

function extractSummary(bodyLines: string[]): string {
  const start = bodyLines.findIndex((line) => line.trim().startsWith("## 1."));
  if (start === -1) return "";

  const collected: string[] = [];
  for (let i = start + 1; i < bodyLines.length; i += 1) {
    const trimmed = bodyLines[i].trim();
    if (trimmed.startsWith("## ") || trimmed.startsWith("### ")) break;
    if (trimmed.length === 0) {
      if (collected.length > 0) break;
      continue;
    }
    if (trimmed.startsWith(">") || trimmed.startsWith("|")) continue;
    collected.push(trimmed.replaceAll("**", "").replaceAll("`", ""));
    if (collected.length >= 3) break;
  }

  return collected.join(" ").trim();
}

export function parseGuideMarkdown(
  entry: Omit<RawGuideEntry, "markdown">,
  markdown: string
): UserGuide {
  const lines = markdown.split(/\r?\n/);
  const h1Index = lines.findIndex((line) => line.startsWith("# "));
  const title = h1Index >= 0 ? lines[h1Index].slice(2).trim() : entry.slug;

  let cursor = h1Index >= 0 ? h1Index + 1 : 0;
  while (cursor < lines.length && lines[cursor].trim() === "") {
    cursor += 1;
  }

  let meta: Record<string, string> = {};
  if (cursor < lines.length && lines[cursor].trim().startsWith("|")) {
    const parsed = parseMetaTable(lines, cursor);
    meta = parsed.meta;
    cursor = parsed.endIndex;
  }

  const bodyLines = lines.slice(cursor);
  while (bodyLines.length > 0 && bodyLines[0].trim() === "") {
    bodyLines.shift();
  }

  return {
    ...entry,
    title,
    target: meta["대상"] ?? "",
    screenUrl: meta["화면 주소"] ?? "",
    permission: meta["필요한 권한"] ?? "",
    lastVerified: meta["최종 확인"] ?? "",
    relatedIssue: meta["관련 이슈"] ?? "",
    summary: extractSummary(bodyLines),
    bodyMarkdown: bodyLines.join("\n").trim(),
  };
}

function getSnapshotByRepo(): Map<string, RawGuideEntry[]> {
  const map = new Map<string, RawGuideEntry[]>();
  const rawGuides = (snapshot as { guides?: RawGuideEntry[] }).guides ?? [];
  for (const item of rawGuides) {
    if (item.audience !== "customer" && item.audience !== "partner") continue;
    const list = map.get(item.repo) ?? [];
    list.push(item);
    map.set(item.repo, list);
  }
  return map;
}

function readLocalRepoGuides(source: GuideSource): RawGuideEntry[] {
  if (!fs.existsSync(LOCAL_GUIDE_DIR)) return [];
  return fs
    .readdirSync(LOCAL_GUIDE_DIR)
    .filter((name) => name.endsWith(".md"))
    .sort()
    .map((fileName) => ({
      slug: makeGuideSlug(source.repo, fileName),
      repo: source.repo,
      fileName,
      audience: source.audience,
      markdown: fs.readFileSync(path.join(LOCAL_GUIDE_DIR, fileName), "utf8"),
    }));
}

async function fetchRemoteRepoGuides(source: GuideSource): Promise<RawGuideEntry[]> {
  const apiUrl = `https://api.github.com/repos/lee-dohyun/${source.repo}/contents/docs/user-guide`;
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "posselect-store-front",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const listRes = await fetch(apiUrl, {
    headers,
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    next: { revalidate: CONTENTS_REVALIDATE_SECONDS },
  });
  if (!listRes.ok) {
    throw new Error(`GitHub Contents API ${source.repo}: HTTP ${listRes.status}`);
  }

  const items = (await listRes.json()) as unknown;
  if (!Array.isArray(items)) {
    throw new Error(`GitHub Contents API ${source.repo}: unexpected payload`);
  }

  const fileNames = items
    .filter((item): item is GitHubContentItem => typeof item === "object" && item !== null)
    .filter(
      (item): item is { name: string; type: "file" } =>
        item.type === "file" && typeof item.name === "string" && item.name.endsWith(".md")
    )
    .map((item) => item.name)
    .sort();

  const fetched = await Promise.all(
    fileNames.map(async (fileName) => {
      const rawUrl = `https://raw.githubusercontent.com/lee-dohyun/${source.repo}/main/docs/user-guide/${encodeURIComponent(fileName)}`;
      const rawRes = await fetch(rawUrl, {
        headers: { "User-Agent": "posselect-store-front" },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        next: { revalidate: RAW_REVALIDATE_SECONDS },
      });
      if (!rawRes.ok) {
        throw new Error(`raw fetch ${source.repo}/${fileName}: HTTP ${rawRes.status}`);
      }
      const markdown = await rawRes.text();
      return {
        slug: makeGuideSlug(source.repo, fileName),
        repo: source.repo,
        fileName,
        audience: source.audience,
        markdown,
      } satisfies RawGuideEntry;
    })
  );

  return fetched;
}

export async function getPublicGuides(): Promise<UserGuide[]> {
  const snapshotByRepo = getSnapshotByRepo();

  const perRepo = await Promise.all(
    GUIDE_SOURCES.map(async (source) => {
      if (source.local) {
        const local = readLocalRepoGuides(source);
        return local.length > 0 ? local : (snapshotByRepo.get(source.repo) ?? []);
      }
      try {
        const remote = await fetchRemoteRepoGuides(source);
        return remote.length > 0 ? remote : (snapshotByRepo.get(source.repo) ?? []);
      } catch {
        return snapshotByRepo.get(source.repo) ?? [];
      }
    })
  );

  const seen = new Set<string>();
  const guides: UserGuide[] = [];
  for (const entries of perRepo) {
    for (const entry of entries) {
      if (seen.has(entry.slug)) continue;
      seen.add(entry.slug);
      guides.push(
        parseGuideMarkdown(
          {
            slug: entry.slug,
            repo: entry.repo,
            fileName: entry.fileName,
            audience: entry.audience,
          },
          entry.markdown
        )
      );
    }
  }

  return guides.sort((a, b) => {
    if (a.audience !== b.audience) return a.audience.localeCompare(b.audience);
    return a.title.localeCompare(b.title, "ko");
  });
}

export async function getPublicGuideBySlug(slug: string): Promise<UserGuide | null> {
  const guides = await getPublicGuides();
  return guides.find((guide) => guide.slug === slug) ?? null;
}

export function isVerifiedGuide(lastVerified: string): boolean {
  return /\d{4}-\d{2}-\d{2}/.test(lastVerified) && !lastVerified.startsWith("(미확인)") && !lastVerified.startsWith("**(미확인)");
}
