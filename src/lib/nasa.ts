// NASA image library — public domain, no API key, called straight from the
// visitor's browser.
export interface NasaItem {
  id: string;
  title: string;
  thumb: string;
}

export const PAGE_SIZE = 12; // one grid page; also caps concurrent thumbnail decodes on mobile

export async function searchNasa(
  q: string,
  page: number,
): Promise<{ items: NasaItem[]; totalHits: number }> {
  const res = await fetch(
    "https://images-api.nasa.gov/search?media_type=image&page_size=" +
      PAGE_SIZE + "&page=" + page + "&q=" + encodeURIComponent(q),
  );
  if (!res.ok) throw new Error("http " + res.status);
  const data = await res.json();
  const coll = (data && data.collection) || {};
  const items: NasaItem[] = ((coll.items || []) as any[])
    .map((it) => ({
      id: it?.data?.[0]?.nasa_id ?? "",
      title: it?.data?.[0]?.title ?? "",
      thumb: it?.links?.[0]?.href ?? "",
    }))
    .filter((x) => x.id && x.thumb);
  return { items, totalHits: coll.metadata?.total_hits ?? 0 };
}

// Resolve a picked item to a *moderate* asset size — never ~orig, which can be
// tens of MB and crash a phone when painted across 10 wall layers.
export async function resolveNasaAsset(id: string, thumb: string): Promise<string> {
  try {
    const res = await fetch("https://images-api.nasa.gov/asset/" + encodeURIComponent(id));
    if (!res.ok) return thumb;
    const data = await res.json();
    const hrefs: string[] = ((data?.collection?.items ?? []) as any[])
      .map((i) => i.href as string)
      .filter((h) => /\.(jpe?g|png)$/i.test(h));
    const bySize = (tag: string) => hrefs.find((h) => new RegExp("~" + tag + "\\.", "i").test(h));
    return bySize("medium") ?? bySize("small") ?? bySize("large") ?? thumb;
  } catch {
    return thumb;
  }
}
