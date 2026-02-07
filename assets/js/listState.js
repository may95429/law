// assets/js/listState.js
export function getQueryState(defaults = {}) {
  const url = new URL(window.location.href);
  const params = url.searchParams;

  const pageRaw = params.get("page");
  const keywordRaw = params.get("keyword");

  const page = parseInt(pageRaw || defaults.page || "1", 10);
  const keyword = (keywordRaw ?? defaults.keyword ?? "").trim();

  return {
    page: Number.isFinite(page) && page > 0 ? page : 1,
    keyword
  };
}

export function setQueryState(next, { replace = false } = {}) {
  const url = new URL(window.location.href);

  // page：預設 1 不寫進 URL（URL 比較乾淨）
  if (next.page && next.page !== 1) url.searchParams.set("page", String(next.page));
  else url.searchParams.delete("page");

  // keyword：空字串就刪掉
  if (next.keyword) url.searchParams.set("keyword", next.keyword);
  else url.searchParams.delete("keyword");

  const newUrl = url.pathname + url.search;

  if (replace) history.replaceState(null, "", newUrl);
  else history.pushState(null, "", newUrl);
}
