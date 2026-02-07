const FAV_KEY = "shop:favorites";

function readFavs() {
  try {
    const raw = localStorage.getItem(FAV_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function writeFavs(arr) {
  localStorage.setItem(FAV_KEY, JSON.stringify(arr));
}

export function isFav(id) {
  const favs = readFavs();
  return favs.some((x) => String(x) === String(id));
}

/**
 * 切換收藏狀態
 * @returns {boolean} nowFav 目前是否收藏
 */
export function toggleFav(id) {
  const favs = readFavs();
  const key = String(id);

  const idx = favs.findIndex((x) => String(x) === key);
  if (idx >= 0) {
    favs.splice(idx, 1);
    writeFavs(favs);
    return false;
  }

  favs.push(key);
  writeFavs(favs);
  return true;
}

export function getFavIds() {
  return readFavs();
}
