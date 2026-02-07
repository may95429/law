/* ============================================================================
  cart-store.js
  Day 2：購物車資料層（localStorage / cart store）
============================================================================ */
/* ============================================================================
  Cart Schema（v1）

  {
    version: number,
    updatedAt: string (ISO),
    items: [
      {
        id: string,
        name: string,
        price: number,
        qty: number,
        image?: string
      }
    ]
  }

============================================================================ */


const CART_KEY = "cart";     // localStorage key
const CART_VERSION = 1;

function nowISO() {
  return new Date().toISOString();
}

function createEmptyCart() {
  return {
    version: CART_VERSION,
    updatedAt: nowISO(),
    items: [],
  };
}

function safeParse(json) {
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/** 讀取 cart（永遠回傳合法結構） */
export function getCart() {
  const raw = localStorage.getItem(CART_KEY);
  const data = raw ? safeParse(raw) : null;

  // 沒資料 → 空 cart
  if (!data || typeof data !== "object") return createEmptyCart();

  // 版本不符 → 先做最簡單的 fallback（之後可做 migration）
  if (data.version !== CART_VERSION) return createEmptyCart();

  // items 不合法 → 修正
  if (!Array.isArray(data.items)) data.items = [];

  return data;
}

/** 寫入 cart（內部用） */
function setCart(nextCart) {
  const cart = {
    version: CART_VERSION,
    updatedAt: nowISO(),
    items: Array.isArray(nextCart.items) ? nextCart.items : [],
  };
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  return cart;
}

/** 清空購物車 */
export function clearCart() {
  return setCart(createEmptyCart());
}

/** 找 item index */
function findIndex(items, id) {
  return items.findIndex((it) => String(it.id) === String(id));
}

/**
 * 加入商品（若已存在就 qty + 1）
 * @param {{id:string, name:string, price:number, image?:string}} product
 * @param {number} qty
 */
export function addToCart(product, qty = 1) {
  if (!product || product.id == null) return getCart();

  const addQty = Math.max(1, parseInt(qty, 10) || 1);
  const cart = getCart();
  const items = [...cart.items];

  const idx = findIndex(items, product.id);

  if (idx >= 0) {
    items[idx] = {
      ...items[idx],
      qty: Math.max(1, (parseInt(items[idx].qty, 10) || 1) + addQty),
    };
  } else {
    items.push({
      id: String(product.id),
      name: String(product.name ?? ""),
      price: Number(product.price ?? 0),
      qty: addQty,
      image: product.image ? String(product.image) : "",
    });
  }

  return setCart({ items });
}

/** 設定數量（<=0 代表移除） */
export function setQty(id, qty) {
  const nextQty = parseInt(qty, 10);

  const cart = getCart();
  const items = [...cart.items];
  const idx = findIndex(items, id);
  if (idx < 0) return cart;

  if (!Number.isFinite(nextQty) || nextQty <= 0) {
    items.splice(idx, 1);
  } else {
    items[idx] = { ...items[idx], qty: nextQty };
  }

  return setCart({ items });
}

/** qty + delta（delta 可以是 -1 / +1） */
export function changeQty(id, delta) {
  const cart = getCart();
  const items = [...cart.items];
  const idx = findIndex(items, id);
  if (idx < 0) return cart;

  const nextQty = (parseInt(items[idx].qty, 10) || 1) + (parseInt(delta, 10) || 0);
  return setQty(id, nextQty);
}

/** 移除商品 */
export function removeFromCart(id) {
  return setQty(id, 0);
}

/** 小計/總計 */
export function getCartSummary() {
  const cart = getCart();
  const totalQty = cart.items.reduce((sum, it) => sum + (parseInt(it.qty, 10) || 0), 0);
  const totalAmount = cart.items.reduce(
    (sum, it) => sum + (Number(it.price) || 0) * (parseInt(it.qty, 10) || 0),
    0
  );

  return {
    totalQty,
    totalAmount,
    itemCount: cart.items.length,
    updatedAt: cart.updatedAt,
  };
}

/**（可選）訂閱：讓 UI 好更新（簡易事件）*/
export function emitCartChanged() {
  window.dispatchEvent(new CustomEvent("cart:changed", { detail: getCart() }));
}
