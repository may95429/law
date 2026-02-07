import {
  addToCart,
  getCart,
  getCartSummary,
  setQty,
  removeFromCart
} from "./cart-store.js";

// === Day 2 cart 測試 ===
addToCart({ id: "p001", name: "咖啡豆", price: 320 });
addToCart({ id: "p001", name: "咖啡豆", price: 320 });
addToCart({ id: "p002", name: "濾掛", price: 180 }, 3);

console.log(getCart());
console.log(getCartSummary());

setQty("p001", 5);
removeFromCart("p002");
console.log(getCartSummary());
