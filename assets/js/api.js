/* =========================
   api.js
   👉 所有「跟 API 溝通」的事情
========================= */

const API_BASE = "http://localhost:3000";


function handleSessionExpired() {
  localStorage.removeItem("authToken");
  localStorage.removeItem("userRole");

  alert("登入已過期，請重新登入");
  window.location.href = "/pages/login.html";
}

async function handleResponse(res) {
  if (res.status === 401) {
    handleSessionExpired();
    throw new Error("Unauthorized");
  }

  if (res.status === 403) {
    alert("你沒有權限執行此操作");
    throw new Error("Forbidden");
  }

  return res.json();
}

/**
 * GET：取得資料
 * @param {string} path - API 路徑（例如 /orders）
 */
export async function apiGet(path) {
  const res = await fetch(`${API_BASE}${path}`);

  // fetch 不會自動丟錯，所以要自己判斷
  if (!res.ok) {
    throw new Error("API GET 失敗");
  }

  return handleResponse(res);
}

/**
 * POST：新增資料
 */
export async function apiPost(path, data) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });

  if (!res.ok) {
    throw new Error("API POST 失敗");
  }

  return handleResponse(res);
}

/**
 * PUT：更新資料
 */
export async function apiPut(path, data) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });

  if (!res.ok) {
    throw new Error("API PUT 失敗");
  }

  return res.json();
}

/**
 * DELETE：刪除資料
 */
export async function apiDelete(path) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "DELETE"
  });

  if (!res.ok) {
    throw new Error("API DELETE 失敗");
  }
}
