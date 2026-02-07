import { apiGet } from "./api.js";
import { addToCart } from "./cartStore.js";
import { isFav, toggleFav } from "./favoriteStore.js";

function $(id) {
  return document.getElementById(id);
}

function formatPrice(n) {
  return `$${Number(n || 0).toLocaleString()}`;
}

function safeImg(url) {
  return url || "https://picsum.photos/seed/product/900/700";
}

function getIdFromUrl() {
  const url = new URL(window.location.href);
  // ✅ 只看 query string 的 id
  return url.searchParams.get("id");
}

function redirectToProducts() {
  // ✅ 確保相對路徑正確（同在 /pages 底下）
  window.location.replace("./products.html");
}

function setLoading(show) {
  $("product-loading")?.classList.toggle("d-none", !show);
}
function showError(msg) {
  const el = $("product-error");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("d-none");
}
function hideError() {
  $("product-error")?.classList.add("d-none");
}
function setView(show) {
  $("product-view")?.classList.toggle("d-none", !show);
}

function clampQty(v) {
  const n = parseInt(String(v || "1"), 10);
  if (!Number.isFinite(n) || n < 1) return 1;
  if (n > 99) return 99;
  return n;
}

async function initProductDetail() {
  let id = getIdFromUrl();

  // ✅ 修正點 1：沒有 id → 嘗試用「最後看過的商品」
  if (!id) {
    const last = localStorage.getItem("lastViewedProductId");
    if (last) {
      // 直接把網址補上 id（replace 不堆歷史）
      window.location.replace(`./product.html?id=${encodeURIComponent(last)}`);
      return;
    }

    // ✅ 修正點 2：真的沒有任何 id → 顯示訊息 + 自動回商品列表
    setLoading(false);
    setView(false);
    showError("缺少商品 id（請從商品列表點進來，或 2 秒後自動回列表）");
    setTimeout(redirectToProducts, 2000);
    return;
  }

  try {
    setLoading(true);
    hideError();

    // ✅ json-server：/products/:id
    const product = await apiGet(`/products/${id}`);

    // ✅ 紀錄最後看過的商品 id
    localStorage.setItem("lastViewedProductId", String(product.id));

    // render
    $("product-img").src = safeImg(product.image);
    $("product-img").alt = product.name ?? "";

    $("product-name").textContent = product.name ?? "";
    $("product-price").textContent = formatPrice(product.price);
    $("product-desc").textContent =
      product.description ?? "（可在 db.json > products 加 description 欄位）";

    // fav
    const favBtn = $("btn-fav");
    const refreshFavBtn = () => {
      const fav = isFav(product.id);
      favBtn.innerHTML = fav
        ? `<i class="bi bi-heart-fill me-1"></i>已收藏`
        : `<i class="bi bi-heart me-1"></i>收藏`;
    };
    refreshFavBtn();

    favBtn.addEventListener("click", () => {
      toggleFav(product.id);
      refreshFavBtn();
    });

    // qty
    const qtyInput = $("qty-input");
    const applyQty = (v) => {
      qtyInput.value = String(clampQty(v));
    };

    $("qty-minus").addEventListener("click", () => {
      applyQty(clampQty(qtyInput.value) - 1);
    });
    $("qty-plus").addEventListener("click", () => {
      applyQty(clampQty(qtyInput.value) + 1);
    });
    qtyInput.addEventListener("input", () => applyQty(qtyInput.value));
    qtyInput.addEventListener("blur", () => applyQty(qtyInput.value));

    // add cart
    $("btn-cart").addEventListener("click", () => {
      const qty = clampQty(qtyInput.value);
      addToCart(product, qty);
      alert("已放入購物車");
    });

    setView(true);
  } catch (err) {
    console.error(err);
    showError("載入商品失敗（請確認 json-server 有 /products 與該 id）");
    setView(false);
  } finally {
    setLoading(false);
  }
}

document.addEventListener("DOMContentLoaded", initProductDetail);
