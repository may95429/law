const form = document.getElementById("loginForm");
const submitBtn = form.querySelector('button[type="submit"]');

const alertEl = document.getElementById("loginAlert");
const toastEl = document.getElementById("loginToast");
const toastBodyEl = document.getElementById("loginToastBody");

// ✅ Toast instance（Bootstrap JS 必須已載入）
let toastInstance = null;
if (toastEl && window.bootstrap?.Toast) {
  toastInstance = bootstrap.Toast.getOrCreateInstance(toastEl, { delay: 3000 });
}

function showError(message) {
  // 1) Toast（主顯示）
  if (toastInstance && toastBodyEl) {
    toastBodyEl.textContent = message;
    toastInstance.show();
  }

  // 2) Alert（備援顯示，確保一定看得到）
  if (alertEl) {
    alertEl.textContent = message;
    alertEl.classList.remove("d-none");
  }
}

function clearError() {
  if (alertEl) {
    alertEl.textContent = "";
    alertEl.classList.add("d-none");
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearError();

  const email = document.getElementById("emailInput").value.trim();
  const password = document.getElementById("passwordInput").value.trim();

  submitBtn.disabled = true;

  try {
    const url =
      `http://localhost:3000/users?email=${encodeURIComponent(email)}` +
      `&password=${encodeURIComponent(password)}`;

    const res = await fetch(url);
    if (!res.ok) throw new Error("登入服務異常，請確認 API 是否正常（json-server）");

    const users = await res.json();
    if (!users || users.length === 0) {
      showError("帳號或密碼錯誤");
      return;
    }

    localStorage.setItem("authToken", "demo-token");
    localStorage.setItem("userRole", "admin");
    
    window.location.href = "/pages/orders.html";
  } catch (err) {
    showError(err?.message || "登入失敗，請稍後再試");
    console.error(err);
  } finally {
    submitBtn.disabled = false;
  }
});

const emailInput = document.getElementById("emailInput");
const passwordInput = document.getElementById("passwordInput");

// ✅ 使用者重新輸入時：錯誤訊息立刻消失
function bindClearOnTyping() {
  const handler = () => {
    clearError();

    // 如果 Toast 正在顯示，也一併關掉（更乾淨）
    if (toastInstance) toastInstance.hide();
  };

  emailInput?.addEventListener("input", handler);
  passwordInput?.addEventListener("input", handler);
}

bindClearOnTyping();
