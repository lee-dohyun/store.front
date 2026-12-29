import fs from "node:fs";
import path from "node:path";
import { validateGuideContent } from "./check-user-guides.mjs";

const ROOT = process.cwd();
const LOCAL_GUIDE_DIR = path.join(ROOT, "docs", "user-guide");
const SNAPSHOT_PATH = path.join(ROOT, "lib", "guides-snapshot.json");

// 공개 저장소 5곳만 수집한다. 직원용 설명서(admin.front)는 절대 포함하지 않는다.
const PUBLIC_SOURCES = [
  { repo: "store.front", audience: "customer", local: true },
  { repo: "customer.front", audience: "customer", local: false },
  { repo: "product.front", audience: "customer", local: false },
  { repo: "posselect-shell", audience: "customer", local: false },
  { repo: "partner.front", audience: "partner", local: false },
];

const FETCH_TIMEOUT_MS = 5000;

function makeSlug(repo, fileName) {
  const base = fileName.replace(/\.md$/i, "");
  return repo === "partner.front" ? `partner-${base}` : base;
}

function githubHeaders() {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "posselect-store-front-guide-sync",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

function readExistingSnapshot() {
  if (!fs.existsSync(SNAPSHOT_PATH)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, "utf8"));
    return Array.isArray(parsed.guides) ? parsed.guides : [];
  } catch {
    return [];
  }
}

async function fetchRemoteGuides(source) {
  const apiUrl = `https://api.github.com/repos/lee-dohyun/${source.repo}/contents/docs/user-guide`;
  const listRes = await fetch(apiUrl, {
    headers: githubHeaders(),
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!listRes.ok) {
    throw new Error(`GitHub Contents API ${source.repo}: HTTP ${listRes.status}`);
  }
  const items = await listRes.json();
  if (!Array.isArray(items)) {
    throw new Error(`GitHub Contents API ${source.repo}: 응답 형식이 배열이 아닙니다.`);
  }
  const mdFiles = items
    .filter((item) => item.type === "file" && typeof item.name === "string" && item.name.endsWith(".md"))
    .sort((a, b) => a.name.localeCompare(b.name));

  const entries = [];
  for (const item of mdFiles) {
    const rawUrl = `https://raw.githubusercontent.com/lee-dohyun/${source.repo}/main/docs/user-guide/${encodeURIComponent(item.name)}`;
    const rawRes = await fetch(rawUrl, {
      headers: { "User-Agent": "posselect-store-front-guide-sync" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!rawRes.ok) {
      throw new Error(`raw.githubusercontent.com ${source.repo}/${item.name}: HTTP ${rawRes.status}`);
    }
    const markdown = await rawRes.text();
    const errors = validateGuideContent(`${source.repo}/${item.name}`, markdown);
    if (errors.length > 0) {
      throw new Error(`가이드 검증 실패: ${errors.join("; ")}`);
    }
    entries.push({
      slug: makeSlug(source.repo, item.name),
      repo: source.repo,
      fileName: item.name,
      audience: source.audience,
      markdown,
    });
  }
  return entries;
}

function readLocalGuides(source) {
  if (!fs.existsSync(LOCAL_GUIDE_DIR)) {
    throw new Error(`로컬 설명서 디렉터리가 없습니다: ${LOCAL_GUIDE_DIR}`);
  }
  const files = fs
    .readdirSync(LOCAL_GUIDE_DIR)
    .filter((name) => name.endsWith(".md"))
    .sort();

  const entries = [];
  for (const fileName of files) {
    const markdown = fs.readFileSync(path.join(LOCAL_GUIDE_DIR, fileName), "utf8");
    const errors = validateGuideContent(`${source.repo}/${fileName}`, markdown);
    if (errors.length > 0) {
      throw new Error(`로컬 가이드 검증 실패: ${errors.join("; ")}`);
    }
    entries.push({
      slug: makeSlug(source.repo, fileName),
      repo: source.repo,
      fileName,
      audience: source.audience,
      markdown,
    });
  }
  return entries;
}

async function main() {
  const previous = readExistingSnapshot();
  const prevByRepo = new Map();
  for (const entry of previous) {
    if (!prevByRepo.has(entry.repo)) prevByRepo.set(entry.repo, []);
    prevByRepo.get(entry.repo).push(entry);
  }

  const collected = [];
  const usedRepos = [];

  for (const source of PUBLIC_SOURCES) {
    if (source.local) {
      const localEntries = readLocalGuides(source);
      collected.push(...localEntries);
      usedRepos.push(`${source.repo}:${localEntries.length}(local)`);
      continue;
    }

    try {
      const remoteEntries = await fetchRemoteGuides(source);
      collected.push(...remoteEntries);
      usedRepos.push(`${source.repo}:${remoteEntries.length}(remote)`);
    } catch (err) {
      const fallback = prevByRepo.get(source.repo) ?? [];
      console.warn(
        `[sync-guides] ${source.repo} 원격 수집 실패 — 기존 스냅샷 ${fallback.length}건 유지: ${err instanceof Error ? err.message : String(err)}`
      );
      collected.push(...fallback);
      usedRepos.push(`${source.repo}:${fallback.length}(snapshot)`);
    }
  }

  const seenSlugs = new Set();
  for (const entry of collected) {
    if (seenSlugs.has(entry.slug)) {
      throw new Error(`중복 슬러그가 발견되었습니다: ${entry.slug} (${entry.repo}/${entry.fileName})`);
    }
    seenSlugs.add(entry.slug);
  }

  collected.sort((a, b) => {
    if (a.audience !== b.audience) return a.audience.localeCompare(b.audience);
    return a.slug.localeCompare(b.slug);
  });

  const payload = {
    guides: collected,
  };

  fs.mkdirSync(path.dirname(SNAPSHOT_PATH), { recursive: true });
  fs.writeFileSync(SNAPSHOT_PATH, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  console.log(`[sync-guides] 완료: 총 ${collected.length}건 (${usedRepos.join(", ")})`);
}

main().catch((err) => {
  console.error(`[sync-guides] 실패: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
