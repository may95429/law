/* =========================
   orders.js（Day 3：URL 狀態同步 + momo 分頁 + CRUD）
   目標：
   ✅ ?page=2&keyword=xxx 可分享、可重整、可返回鍵
   ✅ 刪除/編輯後維持原頁（頁碼在 URL）
========================= */

import { apiGet, apiPost, apiPut, apiDelete } from "./api.js";
import { getQueryState, setQueryState } from "./listState.js";
import { renderMomoPagination } from "./pagination.js";
import { getUserRole } from "./admin.js";


/* =========================================================
   0) 小工具
========================================================= */
const $ = (id) => document.getElementById(id);

// sessionStorage key（Day2 你已用過；Day3 變成「備援」）
const ORDERS_STATE_KEY = "orders:listState";

/* =========================================================
   1) UI 狀態：Loading / Error
========================================================= */
function showOrdersLoading(show) {
  $("orders-loading")?.classList.toggle("d-none", !show);
}

function showOrdersError(message) {
  const el = $("orders-error");
  if (!el) return;
  el.textContent = message;
  el.classList.remove("d-none");
}

function clearOrdersError() {
  $("orders-error")?.classList.add("d-none");
}

/* =========================================================
   2) Modal 內錯誤（你 Day2 已做過）
   ※ 需要 orders.html 的 detailModal 裡有：
   <div id="order-edit-error" class="alert alert-danger d-none mb-3"></div>
========================================================= */
function showEditModalError(message) {
  const el = $("order-edit-error");
  if (!el) return;
  el.textContent = message;
  el.classList.remove("d-none");
}
function clearEditModalError() {
  const el = $("order-edit-error");
  if (!el) return;
  el.textContent = "";
  el.classList.add("d-none");
}

/* =========================================================
   3) 狀態：Day3 起以 URL 為主（sessionStorage 備援）
========================================================= */
let currentPage = 1;
let currentKeyword = "";
const pageSize = 5;

function readStateFromSessionStorage() {
  try {
    const raw = sessionStorage.getItem(ORDERS_STATE_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    return {
      page: Number(obj.page) > 0 ? Number(obj.page) : 1,
      keyword: String(obj.keyword ?? "").trim()
    };
  } catch {
    return null;
  }
}

function writeStateToSessionStorage() {
  const payload = { page: currentPage, keyword: currentKeyword };
  sessionStorage.setItem(ORDERS_STATE_KEY, JSON.stringify(payload));
}

/**
 * 單一入口：設定狀態（page/keyword）→ 同步 URL → 同步 sessionStorage
 * @param {{page?:number, keyword?:string}} next
 * @param {{replace?:boolean}} options
 */
function applyState(next, { replace = false } = {}) {
  if (typeof next.page === "number") currentPage = next.page;
  if (typeof next.keyword === "string") currentKeyword = next.keyword;

  // URL 是 Day3 主真相
  setQueryState({ page: currentPage, keyword: currentKeyword }, { replace });

  // sessionStorage 當備援（例如使用者複製到沒有 query 的連結、或你未來切換策略）
  writeStateToSessionStorage();
}

/* =========================================================
   4) Render：表格
========================================================= */
function renderOrders(orders, keyword = "") {
  const tbody = $("orders-tbody");
  if (!tbody) return;

  tbody.innerHTML = "";

  if (!Array.isArray(orders) || orders.length === 0) {
    const isSearching = Boolean(keyword && keyword.trim());
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="text-center text-muted py-4">
          ${isSearching ? "沒有符合資料" : "目前尚無資料"}
        </td>
      </tr>
    `;
    return;
  }



  orders.forEach((order) => {
    const role = getUserRole();
    const deleteBtn =
      role === "admin"
        ? `<button class="btn btn-sm btn-outline-danger btn-delete" 
           data-id="${order.id}" >
            刪除
          </button>`
        : "";

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>#${order.id}</td>
      <td>${order.customer}</td>
      <td>$${Number(order.amount).toLocaleString()}</td>
      <td>${order.status}</td>
      <td>${order.date}</td>
      <td class="text-end">
        <button class="btn btn-sm btn-outline-primary btn-view me-2" data-id="${order.id}">
          查看/編輯
        </button>
        ${deleteBtn}

      </td>
    `;
    tbody.appendChild(tr);
  });
}

/* =========================================================
   5) Render：分頁（momo 共用模組）
========================================================= */
function renderPagination(totalItems) {
  const ul = $("orders-pagination");
  const pageInfo = $("orders-pageinfo");
  const prevBtn = $("orders-prev-btn");
  const nextBtn = $("orders-next-btn");

  const { safePage } = renderMomoPagination({
    containerUl: ul,
    pageInfoEl: pageInfo,
    prevBtn,
    nextBtn,
    currentPage,
    totalItems,
    pageSize,
    onPageChange: (targetPage) => {
      // ✅ 點頁碼：pushState（可用返回鍵）
      applyState({ page: targetPage }, { replace: false });
      fetchOrders(currentKeyword);
    }
  });

  // 分頁模組會回傳 safePage（防止越界），同步回 currentPage
  currentPage = safePage;
  writeStateToSessionStorage();
}

/* =========================================================
   6) Fetch：GET + 前端搜尋 + slice 分頁（Day3 仍採最穩可交付）
========================================================= */
async function fetchOrders(keyword = "") {
  try {
    showOrdersLoading(true);
    clearOrdersError();

    // keyword 來源：以 currentKeyword 為準（避免外部傳入造成不一致）
    currentKeyword = (keyword ?? "").trim();

    // 1) 抓全部
    const orders = await apiGet("/orders");

    // 2) 前端搜尋過濾
    const filtered = currentKeyword
      ? orders.filter((order) => {
          const idText = String(order.id);
          const customerText = String(order.customer || "");
          const statusText = String(order.status || "");
          return (
            idText.includes(currentKeyword) ||
            customerText.includes(currentKeyword) ||
            statusText.includes(currentKeyword)
          );
        })
      : orders;

    // 3) Day2 規則：資料變少時，頁碼要自動拉回
    const totalItems = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    if (currentPage > totalPages) {
      currentPage = totalPages;
      // ✅ 重要：頁碼被拉回時，要同步 URL（replace 不新增歷史）
      applyState({ page: currentPage }, { replace: true });
    }

    // 4) slice
    const startIndex = (currentPage - 1) * pageSize;
    const pageItems = filtered.slice(startIndex, startIndex + pageSize);

    renderOrders(pageItems, currentKeyword);
    renderPagination(totalItems);

  } catch (e) {
    showOrdersError("無法載入訂單資料");
    console.error(e);
  } finally {
    showOrdersLoading(false);
  }
}

/* =========================================================
   7) 搜尋：輸入即同步 URL（replaceState）+ 回到第1頁
========================================================= */
function initOrderSearch() {
  const input = $("orderSearchInput");
  if (!input) return;

  // ✅ 初始化時把 keyword 塞回 input（URL → UI）
  input.value = currentKeyword;

  input.addEventListener("input", () => {
    const keyword = input.value.trim();

    // ✅ 搜尋條件改變：回第 1 頁
    applyState({ page: 1, keyword }, { replace: true }); // replace：避免打字堆 100 個歷史紀錄
    fetchOrders(keyword);
  });
}

/* =========================================================
   8) POST：新增訂單
   作品集策略：
   - 新增後「不強制回第一頁」：維持當前頁更像正式後台
   - 但若你希望新增後跳到第一頁：把 applyState({page:1}, ...) 打開即可
========================================================= */
function initAddOrderForm() {
  const form = $("add-order-form");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const customer = $("customerInput")?.value.trim();
    const amountRaw = $("amountInput")?.value.trim();
    if (!customer || !amountRaw) return;

    const payload = {
      customer,
      amount: Number(amountRaw),
      status: "新訂單",
      date: new Date().toISOString().slice(0, 10)
    };

    try {
      showOrdersLoading(true);
      clearOrdersError();

      const created = await apiPost("/orders", payload);

      const all = await apiGet("/orders");

      const filtered = currentKeyword
        ? all.filter((o) =>
            [o.id, o.customer, o.status]
              .some((v) => String(v ?? "").includes(currentKeyword))
          )
        : all;

      const index = filtered.findIndex(
        (o) => String(o.id) === String(created.id)
      );

      currentPage =
        index === -1 ? 1 : Math.floor(index / pageSize) + 1;

      applyState({ page: currentPage }, { replace: true });
      fetchOrders();


    } catch (err) {
      showOrdersError("新增訂單失敗");
      console.error(err);
    } finally {
      showOrdersLoading(false);
    }
  });
}

/* =========================================================
   9) 查看 / 編輯（detailModal）
========================================================= */
let detailModalInstance = null;

function getDetailModal() {
  const modalEl = $("detailModal");
  if (!modalEl) return null;
  detailModalInstance = detailModalInstance || bootstrap.Modal.getOrCreateInstance(modalEl);
  return detailModalInstance;
}

function bindEditModalClearOnInputOnce() {
  // ✅ 只綁一次，避免每次點保存都重複綁事件
  const ids = ["edit-customer", "edit-amount", "edit-status"];
  ids.forEach((id) => {
    const el = $(id);
    if (!el || el.dataset.bindClear === "1") return;
    el.dataset.bindClear = "1";
    el.addEventListener("input", clearEditModalError);
    el.addEventListener("change", clearEditModalError);
  });
}

function initViewAndEdit() {
  const tbody = $("orders-tbody");
  if (!tbody) return;

  // 點查看
  tbody.addEventListener("click", async (e) => {
    const btn = e.target.closest(".btn-view");
    if (!btn) return;

    const orderId = btn.dataset.id;
    if (!orderId) return;

    try {
      showOrdersLoading(true);
      clearOrdersError();
      clearEditModalError();

      const order = await apiGet(`/orders/${orderId}`);

      $("edit-id").value = order.id;
      $("edit-customer").value = order.customer ?? "";
      $("edit-amount").value = order.amount ?? "";
      $("edit-status").value = order.status ?? "新訂單";
      $("edit-date").value = order.date ?? "";

      bindEditModalClearOnInputOnce();
      getDetailModal()?.show();

    } catch (err) {
      showOrdersError("無法載入訂單詳情");
      console.error(err);
    } finally {
      showOrdersLoading(false);
    }
  });

  // 點儲存
  const saveBtn = $("saveEditBtn");
  if (!saveBtn) return;

  saveBtn.addEventListener("click", async () => {
    // ✅ Step 5
    if (getUserRole() !== "admin") {
      alert("你沒有權限執行此操作");
      return;
    }

    clearEditModalError();
    clearOrdersError();

    const id = $("edit-id")?.value;
    if (!id) return;

    const customer = $("edit-customer")?.value.trim();
    const amountRaw = $("edit-amount")?.value.trim();
    const status = $("edit-status")?.value;
    const date = $("edit-date")?.value;

    if (!customer || !amountRaw) {
      showEditModalError("客戶姓名/金額不可為空");
      return;
    }

    const payload = {
      customer,
      amount: Number(amountRaw),
      status,
      date
    };

    try {
      showOrdersLoading(true);

      await apiPut(`/orders/${id}`, payload);

      getDetailModal()?.hide();

      // ✅ Day3：不改 URL、不改頁碼，只刷新目前頁（因此不會回第一頁）
      await fetchOrders(currentKeyword);

    } catch (err) {
      showEditModalError("更新訂單失敗");
      console.error(err);
    } finally {
      showOrdersLoading(false);
    }
  });

  // 保險：清殘留 backdrop
  const modalEl = $("detailModal");
  if (modalEl) {
    modalEl.addEventListener("hidden.bs.modal", () => {
      document.body.classList.remove("modal-open");
      document.querySelectorAll(".modal-backdrop").forEach((el) => el.remove());
      document.body.style.removeProperty("padding-right");
    });
  }
}

/* =========================================================
   10) 刪除（deleteModal）
========================================================= */
let pendingDeleteId = null;
let deleteModalInstance = null;

function getDeleteModal() {
  const modalEl = $("deleteModal");
  if (!modalEl) return null;
  deleteModalInstance = deleteModalInstance || bootstrap.Modal.getOrCreateInstance(modalEl);
  return deleteModalInstance;
}

function initDeleteFlow() {
  const tbody = $("orders-tbody");
  if (!tbody) return;

  // 點刪除：開 modal
  tbody.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-delete");
    if (!btn) return;

    // ✅ Step 5：真正的權限守門
    if (getUserRole() !== "admin") {
      alert("你沒有權限執行此操作");
      return;
    }

    pendingDeleteId = btn.dataset.id || null;
    if (!pendingDeleteId) return;

    getDeleteModal()?.show();
  });

  // 確認刪除
  const confirmBtn = $("confirmDeleteOrder");
  if (!confirmBtn) return;

  confirmBtn.addEventListener("click", async () => {
    if (!pendingDeleteId) return;

    try {
      showOrdersLoading(true);
      clearOrdersError();

      await apiDelete(`/orders/${pendingDeleteId}`);

      getDeleteModal()?.hide();
      pendingDeleteId = null;

      // ✅ Day3：不動頁碼，只刷新（若刪到本頁沒資料，fetchOrders 會自動拉回最後頁並同步 URL）
      await fetchOrders(currentKeyword);

    } catch (err) {
      showOrdersError("刪除訂單失敗");
      console.error(err);
    } finally {
      showOrdersLoading(false);
    }
  });

  // 保險：清理 backdrop + pending id
  const modalEl = $("deleteModal");
  if (modalEl) {
    modalEl.addEventListener("hidden.bs.modal", () => {
      pendingDeleteId = null;
      document.body.classList.remove("modal-open");
      document.querySelectorAll(".modal-backdrop").forEach((el) => el.remove());
      document.body.style.removeProperty("padding-right");
    });
  }
}

/* =========================================================
   11) Day3：返回鍵支援（popstate）
   - 使用者按「上一頁/下一頁」瀏覽器按鈕時，URL 會變，但 JS 狀態也要跟著回復
========================================================= */
function initPopStateListener() {
  // 避免重複綁定
  if (window.__ordersPopstateBound) return;
  window.__ordersPopstateBound = true;

  window.addEventListener("popstate", () => {
    const q = getQueryState({ page: 1, keyword: "" });
    currentPage = q.page;
    currentKeyword = q.keyword;

    // URL → UI（把 keyword 塞回 input）
    const input = $("orderSearchInput");
    if (input) input.value = currentKeyword;

    writeStateToSessionStorage();
    fetchOrders(currentKeyword);
  });
}

/* =========================================================
   12) Init：入口（給 admin.js 呼叫）
========================================================= */
export function initOrdersPage() {
  if (!$("orders-tbody")) return;

  // ✅ 初始化狀態：優先 URL；如果 URL 沒帶任何 query，才用 sessionStorage 備援
  const urlState = getQueryState({ page: 1, keyword: "" });
  const urlHasQuery = new URL(window.location.href).search.length > 0;
  const backup = readStateFromSessionStorage();

  if (urlHasQuery) {
    currentPage = urlState.page;
    currentKeyword = urlState.keyword;
  } else if (backup) {
    // 備援：讓使用者回到同頁（但我們會立刻同步到 URL，讓連結可分享）
    currentPage = backup.page;
    currentKeyword = backup.keyword;
    applyState({ page: currentPage, keyword: currentKeyword }, { replace: true });
  } else {
    currentPage = 1;
    currentKeyword = "";
    applyState({ page: 1, keyword: "" }, { replace: true });
  }

  initOrderSearch();
  initAddOrderForm();
  initViewAndEdit();
  initDeleteFlow();
  initPopStateListener();

  // ✅ 首次載入（以 currentKeyword/currentPage 為準）
  fetchOrders(currentKeyword);
}
