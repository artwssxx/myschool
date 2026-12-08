// Ссылки YouTube → встраивание через youtube-nocookie (без cookies до нажатия «Смотреть»).

const ID = /^[A-Za-z0-9_-]{11}$/;

/** id ролика из ссылки watch?v=, youtu.be/, /embed/, /shorts/, /live/ или из самого id. */
export function youtubeId(url: string): string | null {
  const s = url.trim();
  if (ID.test(s)) return s;
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.replace(/^(www|m|music)\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (u.pathname === "/watch") id = u.searchParams.get("v");
    else {
      const m = /^\/(embed|shorts|live|v)\/([^/?#]+)/.exec(u.pathname);
      if (m) id = m[2];
    }
  }
  return id && ID.test(id) ? id : null;
}

/** Начало ролика в секундах из t=1m30s / t=90 / start=90. */
export function youtubeStart(url: string): number {
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return 0;
  }
  const t = u.searchParams.get("t") ?? u.searchParams.get("start");
  if (!t) return 0;
  if (/^\d+$/.test(t)) return Number(t);
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(t);
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : 0;
}

export function youtubeEmbed(id: string, start = 0, autoplay = false): string {
  const p = new URLSearchParams({ rel: "0", modestbranding: "1", playsinline: "1" });
  if (start > 0) p.set("start", String(start));
  if (autoplay) p.set("autoplay", "1");
  return `https://www.youtube-nocookie.com/embed/${id}?${p.toString()}`;
}
