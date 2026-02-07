import { apiGet } from "./api.js";
import { addToCart } from "./cartStore.js";
import { getFavIds, isFav, toggleFav } from "./favoriteStore.js";

function formatPrice(n) {
  return `$${Number(n || 0).toLocaleString()}`;
}
function safeImg(url) {
  return url || "https://picsum.photos/seed/product/600/450";
}

async function initFavorites() {
  const listEl = document.getElementById("favorites-list");
  const countEl = document.getElementById("fav-count");

  try {
    const favIds = getFavIds().map(String);

    if (favIds.length === 0) {
      countEl.textContent = "共 0 件";
      listEl.innerHTML = `
        <div class="col-12">
          <div class="alert alert-info mb-0">
            你目前沒有收藏商品。
            <a href="./products.html" class="alert-link">回商品列表</a>
          </div>
        </div>
      `;
      return;
    }

    // 取全部 products 後前端過濾（json-server 最穩）
    const products = await apiGet("/products");
    const favProducts = products.filter((p) => favIds.includes(String(p.id)));

    countEl.textContent = `共 ${favProducts.length} 件`;

    if (favProducts.length === 0) {
      listEl.innerHTML = `
        <div class="col-12">
          <div class="alert alert-warning mb-0">
            找不到收藏商品（可能 products 資料被重置或 id 變了）
          </div>
        </div>
      `;
      return;
    }

    listEl.innerHTML = favProducts
      .map((p) => {
        const fav = isFav(p.id);
        return `
        <div class="col-6 col-md-4 col-lg-3">
          <div class="product-card" data-id="${p.id}">
            <a class="product-link" href="./product.html?id=${encodeURIComponent(
              p.id
            )}">
              <div class="product-media">
                <img src="${safeImg(p.image)}" alt="${p.name ?? ""}" />
                <div class="product-actions">
                  <button
                    class="action-btn btn-fav"
                    type="button"
                    aria-label="收藏"
                    title="取消收藏"
                    data-id="${p.id}"
                  >
                    <i class="bi ${
                      fav ? "bi-heart-fill fav-on" : "bi-heart"
                    }"></i>
                  </button>

                  <button
                    class="action-btn btn-cart"
                    type="button"
                    aria-label="放入購物車"
                    title="放入購物車"
                    data-id="${p.id}"
                  >
                    <i class="bi bi-cart-plus"></i>
                  </button>
                </div>
              </div>
            </a>

            <div class="product-body">
              <a class="product-link" href="./product.html?id=${encodeURIComponent(
                p.id
              )}">
                <p class="product-title">${p.name ?? ""}</p>
              </a>
              <p class="product-price mb-1">${formatPrice(p.price)}</p>
              <div class="product-sub">（售價已折）</div>
            </div>
          </div>
        </div>
      `;
      })
      .join("");

    // 事件代理：收藏 / 加入購物車（阻止 a 連結跳走）
    listEl.addEventListener("click", (e) => {
      const favBtn = e.target.closest(".btn-fav");
      const cartBtn = e.target.closest(".btn-cart");
      const card = e.target.closest(".product-card");

      // 手機：點卡片本體（但不要點到連結/按鈕）→ 展開浮層
      if (card && !favBtn && !cartBtn) {
        // 如果點到的是 <a> 內部，就交給連結去詳情
        if (e.target.closest("a")) return;
        card.classList.toggle("is-actions-open");
        return;
      }

      if (favBtn) {
        e.preventDefault();
        e.stopPropagation();

        const id = favBtn.dataset.id;
        const nowFav = toggleFav(id);

        // 取消收藏後：直接把卡片移除，畫面更直覺
        if (!nowFav) {
          const col = favBtn.closest(".col-6, .col-md-4, .col-lg-3");
          col?.remove();

          const remain = getFavIds().length;
          countEl.textContent = `共 ${remain} 件`;

          if (remain === 0) {
            listEl.innerHTML = `
              <div class="col-12">
                <div class="alert alert-info mb-0">
                  你目前沒有收藏商品。
                  <a href="./products.html" class="alert-link">回商品列表</a>
                </div>
              </div>
            `;
          }
        }
        return;
      }

      if (cartBtn) {
        e.preventDefault();
        e.stopPropagation();

        const id = cartBtn.dataset.id;
        const product = favProducts.find((x) => String(x.id) === String(id));
        if (!product) return;

        addToCart(product, 1);
        alert("已放入購物車");
      }
    });
  } catch (err) {
    console.error(err);
    listEl.innerHTML = `<div class="alert alert-danger">無法載入收藏清單</div>`;
  }
}

document.addEventListener("DOMContentLoaded", initFavorites);
