// assets/js/cartStore.js
const CART_KEY = "cart:v1";

function readCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    return [];
  }
}

function writeCart(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
}

export function getCart() {
  return readCart();
}

export function addToCart(product, qty = 1) {
  const cart = readCart();
  const idx = cart.findIndex((i) => String(i.id) === String(product.id));

  if (idx === -1) {
    cart.push({ id: product.id, name: product.name, price: product.price, qty });
  } else {
    cart[idx].qty += qty;
  }

  writeCart(cart);
}

export function updateQty(productId, nextQty) {
  const cart = readCart();
  const idx = cart.findIndex((i) => String(i.id) === String(productId));
  if (idx === -1) return;

  if (nextQty <= 0) {
    cart.splice(idx, 1);
  } else {
    cart[idx].qty = nextQty;
  }
  writeCart(cart);
}

export function removeItem(productId) {
  const cart = readCart().filter((i) => String(i.id) !== String(productId));
  writeCart(cart);
}

export function clearCart() {
  localStorage.removeItem(CART_KEY);
}

export function calcTotal() {
  const cart = readCart();
  return cart.reduce((sum, i) => sum + Number(i.price) * Number(i.qty), 0);
}
