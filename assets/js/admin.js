/* =========================
   admin.js
   👉 整個後台的入口（作品集穩定版）
========================= */

import { initOrdersPage } from "./orders.js";
import { initCustomersPage } from "./customers.js";
import { initCasesPage } from "./cases.js";


export function getUserRole() {
  return localStorage.getItem("userRole") || "staff";
}

function requireAuth() {
  const token = localStorage.getItem("authToken");

  if (!token) {
    alert("請先登入");
    window.location.href = "/pages/login.html";
    return false;
  }

  return true;
}

function initLogout() {
  const btn = document.getElementById("logoutBtn");
  if (!btn) return;

  btn.addEventListener("click", () => {
  // 1️⃣ 清掉所有登入狀態
  localStorage.clear();

  // 2️⃣ 導回登入頁（用 replace 防返回）
  window.location.replace("/pages/login.html");
  });


  // ✅ 避免重複綁定（如果 sidebar 重新 render）
  if (btn.dataset.bound === "1") return;
  btn.dataset.bound = "1";

  btn.addEventListener("click", () => {
    localStorage.removeItem("authToken");
    window.location.href = "/pages/login.html";
  });
}

/**
 * ✅ 只初始化「當前頁面」需要的模組
 * - orders.html body: data-current-page="orders"
 * - customers.html body: data-current-page="customers"
 */
function initCurrentPage() {
  const page = document.body?.dataset?.currentPage;

  switch (page) {
    case "orders":
      initOrdersPage();
      break;
    case "customers":
      initCustomersPage();
      break;
    case "cases":
      initCasesPage();
      break;
    default:
      // 其他頁（dashboard/cases...）以後再加
      break;
  }
}

function applyRoleVisibility() {
  const role = localStorage.getItem("userRole") || "staff";

  document.querySelectorAll("[data-role]").forEach((el) => {
    if (el.dataset.role !== role) {
      el.classList.add("d-none");
    }
  });
}

function initSessionWarning() {
  // 25 分鐘後提醒（假設 token 30 分鐘）
  setTimeout(() => {
    alert("登入即將過期，請重新整理或重新登入");
  }, 1000 * 60 * 25);
}



document.addEventListener("DOMContentLoaded", () => {
  if (!requireAuth()) return;

  initCurrentPage(); // ✅ 關鍵：只跑當頁 init
  initLogout();

  // ✅ Step 4：最後再做「角色 UI 控制」
  applyRoleVisibility();
  initSessionWarning();
});



