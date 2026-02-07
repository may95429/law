import { apiGet } from "./api.js";
import { addToCart } from "./cartStore.js";
import { isFav, toggleFav } from "./favoriteStore.js";

function formatPrice(n) {
  return `$${Number(n || 0).toLocaleString()}`;
}
function safeImg(url) {
  return url || "https://picsum.photos/seed/product/600/450";
}

async function initProducts() {
  const listEl = document.getElementById("products-list");
  const countEl = document.getElementById("products-count");

  try {
    const products = await apiGet("/products");
    countEl.textContent = `共 ${products.length} 件`;

    if (!products.length) {
      listEl.innerHTML = `<div class="text-muted">目前沒有商品</div>`;
      return;
    }

    listEl.innerHTML = products
      .map((p) => {
        const fav = isFav(p.id);
        const detailUrl = `./product.html?id=${encodeURIComponent(p.id)}`;
        return `
        <div class="col-6 col-md-4 col-lg-3">
          <div class="product-card" data-id="${p.id}">
            <a class="product-link text-decoration-none text-reset" href="${detailUrl}">
              <div class="product-media">
                <img src="${safeImg(p.image)}" alt="${p.name ?? ""}" />
                <div class="product-actions">
                  <button
                    class="action-btn btn-fav"
                    type="button"
                    aria-label="收藏"
                    title="收藏"
                    data-id="${p.id}"
                  >
                    <i class="bi ${fav ? "bi-heart-fill fav-on" : "bi-heart"}"></i>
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
              <a class="product-link text-decoration-none text-reset" href="${detailUrl}">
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

    // ✅ 事件代理（重點：收藏/購物車要阻止 <a> 跳頁）
    listEl.addEventListener("click", (e) => {
      const favBtn = e.target.closest(".btn-fav");
      const cartBtn = e.target.closest(".btn-cart");
      const card = e.target.closest(".product-card");

      // 手機：點卡片本體（但不要點到 <a>）→ 展開浮層
      if (card && !favBtn && !cartBtn) {
        if (e.target.closest("a")) return; // 點到圖/標題就去詳情
        card.classList.toggle("is-actions-open");
        return;
      }

      if (favBtn) {
        e.preventDefault();
        e.stopPropagation();

        const id = favBtn.dataset.id;
        const nowFav = toggleFav(id);

        const icon = favBtn.querySelector("i");
        if (icon) {
          icon.className = `bi ${nowFav ? "bi-heart-fill fav-on" : "bi-heart"}`;
        }
        return;
      }

      if (cartBtn) {
        e.preventDefault();
        e.stopPropagation();

        const id = cartBtn.dataset.id;
        const product = products.find((x) => String(x.id) === String(id));
        if (!product) return;

        addToCart(product, 1);
        alert("已放入購物車");
      }
    });
  } catch (err) {
    console.error(err);
    listEl.innerHTML = `<div class="alert alert-danger">無法載入商品</div>`;
  }
}

document.addEventListener("DOMContentLoaded", initProducts);
