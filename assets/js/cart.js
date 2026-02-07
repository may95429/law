import { getCart, updateQty, removeItem, calcTotal } from "./cartStore.js";

function renderCart() {
  const tbody = document.getElementById("cart-tbody");
  const totalEl = document.getElementById("cart-total");
  const cart = getCart();

  if (!cart.length) {
    tbody.innerHTML = `
      <tr><td colspan="5" class="text-center text-muted py-4">購物車是空的</td></tr>
    `;
    totalEl.textContent = "$0";
    return;
  }

  tbody.innerHTML = cart.map(i => `
    <tr>
      <td>${i.name}</td>
      <td>$${Number(i.price).toLocaleString()}</td>
      <td>
        <div class="btn-group btn-group-sm" role="group">
          <button class="btn btn-outline-secondary btn-minus" data-id="${i.id}">-</button>
          <span class="btn btn-outline-secondary disabled">${i.qty}</span>
          <button class="btn btn-outline-secondary btn-plus" data-id="${i.id}">+</button>
        </div>
      </td>
      <td>$${(Number(i.price) * Number(i.qty)).toLocaleString()}</td>
      <td class="text-end">
        <button class="btn btn-sm btn-outline-danger btn-remove" data-id="${i.id}">刪除</button>
      </td>
    </tr>
  `).join("");

  totalEl.textContent = `$${calcTotal().toLocaleString()}`;
}

function bindCartEvents() {
  const tbody = document.getElementById("cart-tbody");

  tbody.addEventListener("click", (e) => {
    const plus = e.target.closest(".btn-plus");
    const minus = e.target.closest(".btn-minus");
    const remove = e.target.closest(".btn-remove");

    const cart = getCart();

    if (plus) {
      const item = cart.find(i => String(i.id) === String(plus.dataset.id));
      if (!item) return;
      updateQty(item.id, item.qty + 1);
      renderCart();
    }

    if (minus) {
      const item = cart.find(i => String(i.id) === String(minus.dataset.id));
      if (!item) return;
      updateQty(item.id, item.qty - 1); // <=0 會自動刪
      renderCart();
    }

    if (remove) {
      removeItem(remove.dataset.id);
      renderCart();
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  renderCart();
  bindCartEvents();
});
