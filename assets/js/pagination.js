// assets/js/pagination.js
export function renderMomoPagination({
  containerUl,
  pageInfoEl,
  prevBtn,
  nextBtn,
  currentPage,
  totalItems,
  pageSize,
  onPageChange
}) {
  if (!containerUl) return { totalPages: 1, safePage: 1 };

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);

  // 右側頁數顯示
  if (pageInfoEl) pageInfoEl.textContent = `頁數 ${safePage}/${totalPages}`;

  // 右側上一頁/下一頁
  if (prevBtn) {
    prevBtn.disabled = safePage === 1;
    prevBtn.onclick = () => safePage > 1 && onPageChange(safePage - 1);
  }
  if (nextBtn) {
    nextBtn.disabled = safePage === totalPages;
    nextBtn.onclick = () => safePage < totalPages && onPageChange(safePage + 1);
  }

  containerUl.innerHTML = "";

  // momo：每組 10 頁
  const blockSize = 10;
  const blockStart = Math.floor((safePage - 1) / blockSize) * blockSize + 1;
  const blockEnd = Math.min(totalPages, blockStart + blockSize - 1);

  const addItem = (label, target, disabled = false, active = false, title = "") => {
    const li = document.createElement("li");
    li.className = `page-item ${disabled ? "disabled" : ""} ${active ? "active" : ""}`.trim();

    const a = document.createElement("a");
    a.className = "page-link";
    a.href = "#";
    a.textContent = label;
    if (title) a.title = title;

    a.onclick = (e) => {
      e.preventDefault();
      if (disabled) return;
      onPageChange(target);
    };

    li.appendChild(a);
    containerUl.appendChild(li);
  };

  // 首頁（顯示 1）
  addItem("1", 1, safePage === 1, safePage === 1, "首頁");

  // 上10頁（<<）
  const prevBlock = Math.max(1, blockStart - blockSize);
  addItem("<<", prevBlock, blockStart === 1, false, "上10頁");

  // 頁碼（blockStart ~ blockEnd）
  for (let p = blockStart; p <= blockEnd; p++) {
    addItem(String(p), p, false, p === safePage);
  }

  // 下10頁（>>）
  const nextBlock = Math.min(totalPages, blockStart + blockSize);
  addItem(">>", nextBlock, blockEnd === totalPages, false, "下10頁");

  // 最終頁
  addItem(String(totalPages), totalPages, safePage === totalPages, safePage === totalPages, "最終頁");

  return { totalPages, safePage };
}
