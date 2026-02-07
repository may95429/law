/* =============================================================================
  cases.js（Day 3：URL 狀態同步 + momo 分頁 + CRUD）
  對齊：Orders Day3 / Customers Day3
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
function showCasesLoading(show) {
  $("cases-loading")?.classList.toggle("d-none", !show);
}

function showCasesError(message) {
  const el = $("cases-error");
  if (!el) return;
  el.textContent = message;
  el.classList.remove("d-none");
}

function clearCasesError() {
  $("cases-error")?.classList.add("d-none");
}

/* modal 內錯誤 */
function showCaseModalError(message) {
  const el = $("case-edit-error");
  if (!el) return;
  el.textContent = message;
  el.classList.remove("d-none");
}

function clearCaseModalError() {
  const el = $("case-edit-error");
  if (!el) return;
  el.textContent = "";
  el.classList.add("d-none");
}

/* ---------------------------------------------------------------------------
  2) Render：表格
--------------------------------------------------------------------------- */
function renderCases(items, keyword = "") {
  const tbody = $("cases-tbody");
  if (!tbody) return;

  tbody.innerHTML = "";

  if (!Array.isArray(items) || items.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="text-center text-muted py-4">
          ${keyword ? "沒有符合資料" : "目前尚無資料"}
        </td>
      </tr>
    `;
    return;
  }

  items.forEach((c) => {
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>${c.title ?? ""}</td>
      <td>${c.client ?? ""}</td>
      <td>${c.status ?? ""}</td>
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
  3) Day3 狀態：唯一來源是 URL（listState.js）
--------------------------------------------------------------------------- */
const DEFAULTS = { page: 1, keyword: "" };
const pageSize = 5;

let currentPage = 1;
let currentKeyword = "";

/* ---------------------------------------------------------------------------
  4) Fetch（GET + 搜尋 + 分頁）
--------------------------------------------------------------------------- */
async function fetchCases() {
  try {
    showCasesLoading(true);
    clearCasesError();

    const cases = await apiGet("/cases");

    const filtered = currentKeyword
      ? cases.filter((c) =>
          [c.title, c.client, c.status].some((v) =>
            String(v ?? "").includes(currentKeyword)
          )
        )
      : cases;

    const totalItems = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    const start = (currentPage - 1) * pageSize;
    const pageItems = filtered.slice(start, start + pageSize);

    renderCases(pageItems, currentKeyword);

    const { safePage } = renderMomoPagination({
      containerUl: $("cases-pagination"),
      pageInfoEl: $("cases-pageinfo"),
      prevBtn: $("cases-prev-btn"),
      nextBtn: $("cases-next-btn"),
      currentPage,
      totalItems,
      pageSize,
      onPageChange: (p) => {
        currentPage = p;
        setQueryState({ page: currentPage, keyword: currentKeyword });
        fetchCases();
      }
    });

    currentPage = safePage;

    // render 後同步 URL（replace：避免一直堆歷史紀錄）
    setQueryState(
      { page: currentPage, keyword: currentKeyword },
      { replace: true }
    );
  } catch (e) {
    showCasesError("無法載入案件資料");
    console.error(e);
  } finally {
    showCasesLoading(false);
  }
}

/* ---------------------------------------------------------------------------
  5) 搜尋：keyword 變 → page = 1
--------------------------------------------------------------------------- */
function initCaseSearch() {
  const input = $("caseSearchInput");
  if (!input) return;

  input.value = currentKeyword;

  input.addEventListener("input", () => {
    currentKeyword = input.value.trim();
    currentPage = 1;
    setQueryState({ page: currentPage, keyword: currentKeyword });
    fetchCases();
  });
}

/* ---------------------------------------------------------------------------
  6) 新增
--------------------------------------------------------------------------- */
function initAddCaseForm() {
  const form = $("add-case-form");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const title = $("caseTitleInput")?.value.trim();
    const client = $("caseClientInput")?.value.trim();
    const status = $("caseStatusInput")?.value;

    if (!title || !client || !status) {
      showCasesError("請完整輸入案件資料");
      return;
    }

    const payload = {
      title,
      client,
      status,
      date: new Date().toISOString().slice(0, 10)
    };

    try {
      showCasesLoading(true);
      clearCasesError();

      // ✅ 策略 C：新增後跳到新增那筆所在頁
      const created = await apiPost("/cases", payload);

      const all = await apiGet("/cases");

      const filtered = currentKeyword
        ? all.filter((c) =>
            [c.title, c.client, c.status].some((v) =>
              String(v ?? "").includes(currentKeyword)
            )
          )
        : all;

      const index = filtered.findIndex(
        (c) => String(c.id) === String(created.id)
      );

      const targetPage = index === -1 ? 1 : Math.floor(index / pageSize) + 1;

      currentPage = targetPage;
      setQueryState({ page: currentPage, keyword: currentKeyword });
      fetchCases();

      form.reset();
    } catch (err) {
      showCasesError("新增案件失敗");
      console.error(err);
    } finally {
      showCasesLoading(false);
    }
  });
}

/* ---------------------------------------------------------------------------
  7) 查看 / 編輯（Modal）
--------------------------------------------------------------------------- */
let caseModal = null;
function getCaseModal() {
  const el = $("caseModal");
  if (!el) return null;
  caseModal = caseModal || bootstrap.Modal.getOrCreateInstance(el);
  return caseModal;
}

function initCaseModalActions() {
  const tbody = $("cases-tbody");
  if (!tbody) return;

  // 點「查看/編輯」
  tbody.addEventListener("click", async (e) => {
    const btn = e.target.closest(".btn-view");
    if (!btn) return;

    try {
      showCasesLoading(true);
      clearCaseModalError();

      const data = await apiGet(`/cases/${btn.dataset.id}`);

      $("editCaseId").value = data.id;
      $("editCaseTitle").value = data.title ?? "";
      $("editCaseClient").value = data.client ?? "";
      $("editCaseStatus").value = data.status ?? "洽談中";
      $("editCaseDate").value = data.date ?? "";

      getCaseModal()?.show();
    } catch (err) {
      showCasesError("無法載入案件資料");
      console.error(err);
    } finally {
      showCasesLoading(false);
    }
  });

  // 儲存修改
  $("saveCaseBtn")?.addEventListener("click", async () => {
    if (getUserRole() !== "admin") {
      alert("你沒有權限執行此操作");
      return;
    }

    clearCaseModalError();

    const id = $("editCaseId")?.value;
    if (!id) return;

    const title = $("editCaseTitle")?.value.trim();
    const client = $("editCaseClient")?.value.trim();
    const status = $("editCaseStatus")?.value;
    const date = $("editCaseDate")?.value || "";

    if (!title || !client) {
      showCaseModalError("案件標題 / 客戶不可為空");
      return;
    }

    try {
      showCasesLoading(true);

      await apiPut(`/cases/${id}`, {
        id,
        title,
        client,
        status,
        date // ✅ 一定送回，避免 PUT 覆蓋清空
      });

      getCaseModal()?.hide();

      // ✅ 重要：留在原頁
      fetchCases();
    } catch (err) {
      showCaseModalError("更新案件失敗");
      console.error(err);
    } finally {
      showCasesLoading(false);
    }
  });

  // 使用者重新輸入就清掉錯誤
  ["editCaseTitle", "editCaseClient", "editCaseStatus"].forEach((id) => {
    $(id)?.addEventListener("input", clearCaseModalError);
  });

  // 保險：modal 關閉清理 backdrop（避免反白卡住）
  const modalEl = $("caseModal");
  if (modalEl) {
    modalEl.addEventListener("hidden.bs.modal", () => {
      document.body.classList.remove("modal-open");
      document.querySelectorAll(".modal-backdrop").forEach((el) => el.remove());
      document.body.style.removeProperty("padding-right");
    });
  }
}

/* ---------------------------------------------------------------------------
  8) 刪除（Modal）
--------------------------------------------------------------------------- */
let deleteModal = null;
let pendingDeleteId = null;

function getDeleteModal() {
  const el = $("deleteModal");
  if (!el) return null;
  deleteModal = deleteModal || bootstrap.Modal.getOrCreateInstance(el);
  return deleteModal;
}

function initDeleteCase() {
  const tbody = $("cases-tbody");
  if (!tbody) return;

  tbody.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-delete");
    if (!btn) return;

    if (getUserRole() !== "admin") {
      alert("你沒有權限執行此操作");
      return;
    } 

    pendingDeleteId = btn.dataset.id || null;
    if (!pendingDeleteId) return;

    getDeleteModal()?.show();
  });

  $("confirmDeleteCase")?.addEventListener("click", async () => {
    if (!pendingDeleteId) return;

    try {
      showCasesLoading(true);

      await apiDelete(`/cases/${pendingDeleteId}`);

      getDeleteModal()?.hide();
      pendingDeleteId = null;

      // ✅ 重要：刪除後留在原頁（若總頁數變少，fetchCases 會自動把頁碼拉回安全值）
      fetchCases();
    } catch (err) {
      showCasesError("刪除案件失敗");
      console.error(err);
    } finally {
      showCasesLoading(false);
    }
  });

  // 保險：關閉時清掉 id + 清理 backdrop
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

/* ---------------------------------------------------------------------------
  9) popstate：支援瀏覽器返回/前進
--------------------------------------------------------------------------- */
function initPopStateSync() {
  window.addEventListener("popstate", () => {
    const state = getQueryState(DEFAULTS);
    currentPage = state.page;
    currentKeyword = state.keyword;

    const input = $("caseSearchInput");
    if (input) input.value = currentKeyword;

    fetchCases();
  });
}

/* ---------------------------------------------------------------------------
  10) Init（入口）
--------------------------------------------------------------------------- */
export function initCasesPage() {
  if (!$("cases-tbody")) return;

  const state = getQueryState(DEFAULTS);
  currentPage = state.page;
  currentKeyword = state.keyword;

  initCaseSearch();
  initAddCaseForm();
  initCaseModalActions();
  initDeleteCase();
  initPopStateSync();

  fetchCases();
}
