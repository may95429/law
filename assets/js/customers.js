/* =============================================================================
  customers.js（Day 3：URL 狀態同步 + momo 分頁 + CRUD）
============================================================================= */

import { apiGet, apiPost, apiPut, apiDelete } from "./api.js";
import { getQueryState, setQueryState } from "./listState.js";
import { renderMomoPagination } from "./pagination.js";

/* ---------------------------------------------------------------------------
  0) 工具
--------------------------------------------------------------------------- */
const $ = (id) => document.getElementById(id);

/* ---------------------------------------------------------------------------
  1) UI 狀態
--------------------------------------------------------------------------- */
function showCustomersLoading(show) {
  $("customers-loading")?.classList.toggle("d-none", !show);
}

function showCustomersError(message) {
  const el = $("customers-error");
  if (!el) return;
  el.textContent = message;
  el.classList.remove("d-none");
}

function clearCustomersError() {
  $("customers-error")?.classList.add("d-none");
}

/* modal 內錯誤 */
function showCustomerModalError(message) {
  const el = $("customer-edit-error");
  if (!el) return;
  el.textContent = message;
  el.classList.remove("d-none");
}

function clearCustomerModalError() {
  const el = $("customer-edit-error");
  if (!el) return;
  el.textContent = "";
  el.classList.add("d-none");
}

/* ---------------------------------------------------------------------------
  2) Render：表格
--------------------------------------------------------------------------- */
function renderCustomers(customers, keyword = "") {
  const tbody = $("customers-tbody");
  if (!tbody) return;

  tbody.innerHTML = "";

  if (!customers.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="text-center text-muted py-4">
          ${keyword ? "沒有符合資料" : "目前尚無資料"}
        </td>
      </tr>
    `;
    return;
  }

  customers.forEach((c) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${c.name ?? ""}</td>
      <td>${c.email ?? ""}</td>
      <td>${c.phone ?? ""}</td>
      <td>${c.date ?? ""}</td>
      <td class="text-end">
        <button class="btn btn-sm btn-outline-primary btn-view" data-id="${c.id}">
          查看/編輯
        </button>
        <button class="btn btn-sm btn-outline-danger btn-delete" data-id="${c.id}">
          刪除
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

/* ---------------------------------------------------------------------------
  3) 狀態（Day3：完全交給 URL）
--------------------------------------------------------------------------- */
const pageSize = 5;

let currentPage = 1;
let currentKeyword = "";

/* ---------------------------------------------------------------------------
  4) Fetch + 分頁
--------------------------------------------------------------------------- */
async function fetchCustomers() {
  try {
    showCustomersLoading(true);
    clearCustomersError();

    const customers = await apiGet("/customers");

    // 搜尋
    const filtered = currentKeyword
      ? customers.filter((c) =>
          [c.name, c.email, c.phone].some((v) =>
            String(v ?? "").includes(currentKeyword)
          )
        )
      : customers;

    const totalItems = filtered.length;

    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    const start = (currentPage - 1) * pageSize;
    const pageItems = filtered.slice(start, start + pageSize);

    renderCustomers(pageItems, currentKeyword);

    const { safePage } = renderMomoPagination({
      containerUl: $("customers-pagination"),
      pageInfoEl: $("customers-pageinfo"),
      prevBtn: $("customers-prev-btn"),
      nextBtn: $("customers-next-btn"),
      currentPage,
      totalItems,
      pageSize,
      onPageChange: (page) => {
        currentPage = page;
        setQueryState({ page: currentPage, keyword: currentKeyword });
        fetchCustomers();
      }
    });

    currentPage = safePage;

    // 每次 render 後同步 URL（replace）
    setQueryState(
      { page: currentPage, keyword: currentKeyword },
      { replace: true }
    );
  } catch (e) {
    showCustomersError("無法載入客戶資料");
    console.error(e);
  } finally {
    showCustomersLoading(false);
  }
}

/* ---------------------------------------------------------------------------
  5) 搜尋（keyword 變 → page = 1）
--------------------------------------------------------------------------- */
function initCustomerSearch() {
  const input = $("customerSearchInput");
  if (!input) return;

  input.value = currentKeyword;

  input.addEventListener("input", () => {
    currentKeyword = input.value.trim();
    currentPage = 1;

    setQueryState({ page: currentPage, keyword: currentKeyword });
    fetchCustomers();
  });
}

/* ---------------------------------------------------------------------------
  6) 新增
--------------------------------------------------------------------------- */
function initAddCustomerForm() {
  const form = $("add-customer-form");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const payload = {
      name: $("customerNameInput").value.trim(),
      email: $("customerEmailInput").value.trim(),
      phone: $("customerPhoneInput").value.trim(),
      date: new Date().toISOString().slice(0, 10)
    };

    if (!payload.name || !payload.email || !payload.phone) {
      showCustomersError("請完整輸入客戶資料");
      return;
    }

    try {
      showCustomersLoading(true);
      clearCustomersError();

      // ✅ 1️⃣ //新增資料（重點來了）
      const created = await apiPost("/customers", payload);

      // ✅ 2️⃣ 重新抓全部資料（為了算頁碼）
      const all = await apiGet("/customers");

      // ✅ 3️⃣ 用「跟 fetchCustomers 一樣的搜尋條件」
      const filtered = currentKeyword
        ? all.filter((c) =>
            [c.name, c.email, c.phone].some((v) =>
              String(v ?? "").includes(currentKeyword)
            )
          )
        : all;

      // ✅ 4️⃣ 找出「新增那筆」在第幾筆
      const index = filtered.findIndex(
        (c) => String(c.id) === String(created.id)
      );

      // ✅ 5️⃣ 算出它在第幾頁
      const targetPage =
        index === -1 ? 1 : Math.floor(index / pageSize) + 1;

      // ✅ 6️⃣ 設定頁碼 + URL
      currentPage = targetPage;
      setQueryState({ page: currentPage, keyword: currentKeyword });

      // ✅ 7️⃣ 刷新列表（一定看得到那筆）
      fetchCustomers();

      form.reset();
    } catch (e) {
      showCustomersError("新增客戶失敗");
    } finally {
      showCustomersLoading(false);
    }
  });
}

/* ---------------------------------------------------------------------------
  7) 查看 / 編輯（Modal）
--------------------------------------------------------------------------- */
let customerModal = null;
function getCustomerModal() {
  const el = $("customerModal");
  if (!el) return null;
  customerModal =
    customerModal || bootstrap.Modal.getOrCreateInstance(el);
  return customerModal;
}

function initCustomerModalActions() {
  const tbody = $("customers-tbody");
  if (!tbody) return;

  tbody.addEventListener("click", async (e) => {
    const btn = e.target.closest(".btn-view");
    if (!btn) return;

    try {
      showCustomersLoading(true);
      clearCustomerModalError();

      const customer = await apiGet(`/customers/${btn.dataset.id}`);

      $("editCustomerId").value = customer.id;
      $("editCustomerName").value = customer.name ?? "";
      $("editCustomerEmail").value = customer.email ?? "";
      $("editCustomerPhone").value = customer.phone ?? "";
      $("editCustomerDate").value = customer.date ?? "";

      getCustomerModal()?.show();
    } catch {
      showCustomersError("無法載入客戶資料");
    } finally {
      showCustomersLoading(false);
    }
  });

  $("saveCustomerBtn")?.addEventListener("click", async () => {
  if (getUserRole() !== "admin") {
    alert("你沒有權限執行此操作");
    return;
  }

    clearCustomerModalError();

    const id = $("editCustomerId").value;
    const name = $("editCustomerName").value.trim();
    const email = $("editCustomerEmail").value.trim();
    const phone = $("editCustomerPhone").value.trim();
    const date = $("editCustomerDate").value;

    if (!name || !email || !phone) {
      showCustomerModalError("姓名 / Email / 電話不可為空");
      return;
    }

    try {
      showCustomersLoading(true);

      await apiPut(`/customers/${id}`, {
        id,
        name,
        email,
        phone,
        date // ✅ 一定送回
      });

      getCustomerModal()?.hide();
      fetchCustomers();
    } catch {
      showCustomerModalError("更新客戶失敗");
    } finally {
      showCustomersLoading(false);
    }
  });
}

/* ---------------------------------------------------------------------------
  8) 刪除
--------------------------------------------------------------------------- */
let deleteModal = null;
let pendingDeleteId = null;

function getDeleteModal() {
  const el = $("deleteModal");
  if (!el) return null;
  deleteModal =
    deleteModal || bootstrap.Modal.getOrCreateInstance(el);
  return deleteModal;
}

function initDeleteCustomer() {
  const tbody = $("customers-tbody");
  if (!tbody) return;

  tbody.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-delete");
    if (!btn) return;

    if (getUserRole() !== "admin") {
      alert("你沒有權限執行此操作");
      return;
    }


    pendingDeleteId = btn.dataset.id;
    getDeleteModal()?.show();
  });

  $("confirmDeleteCustomer")?.addEventListener("click", async () => {
    if (!pendingDeleteId) return;

    try {
      showCustomersLoading(true);
      await apiDelete(`/customers/${pendingDeleteId}`);
      fetchCustomers();
      getDeleteModal()?.hide();
      pendingDeleteId = null;
    } catch {
      showCustomersError("刪除客戶失敗");
    } finally {
      showCustomersLoading(false);
    }
  });
}

/* ---------------------------------------------------------------------------
  9) popstate：支援瀏覽器上一頁 / 下一頁
--------------------------------------------------------------------------- */
function initPopStateSync() {
  window.addEventListener("popstate", () => {
    const state = getQueryState({ page: 1, keyword: "" });
    currentPage = state.page;
    currentKeyword = state.keyword;

    const input = $("customerSearchInput");
    if (input) input.value = currentKeyword;

    fetchCustomers();
  });
}

/* ---------------------------------------------------------------------------
  10) Init
--------------------------------------------------------------------------- */
export function initCustomersPage() {
  if (!$("customers-tbody")) return;

  const state = getQueryState({ page: 1, keyword: "" });
  currentPage = state.page;
  currentKeyword = state.keyword;

  initCustomerSearch();
  initAddCustomerForm();
  initCustomerModalActions();
  initDeleteCustomer();
  initPopStateSync();

  fetchCustomers();
}
