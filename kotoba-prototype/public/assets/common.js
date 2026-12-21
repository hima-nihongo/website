

/* =====================================
   Hima-nihongo 共通メニュー
===================================== */

document.addEventListener("DOMContentLoaded", () => {

  const menuToggle = document.getElementById("menuToggle");
  const navLinks = document.getElementById("navLinks");

  if (!menuToggle || !navLinks) return;

  // メニューを閉じる
  function closeMenu() {
    navLinks.classList.remove("open");

    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "開啟選單");
    menuToggle.textContent = "☰";
  }

  // メニュー開閉
  menuToggle.addEventListener("click", () => {

    const isOpen = navLinks.classList.toggle("open");

    menuToggle.setAttribute("aria-expanded", String(isOpen));

    menuToggle.setAttribute(
      "aria-label",
      isOpen ? "關閉選單" : "開啟選單"
    );

    menuToggle.textContent = isOpen ? "×" : "☰";

  });

  // リンクを押したらメニューを閉じる
  navLinks.querySelectorAll("a").forEach(link => {

    link.addEventListener("click", closeMenu);

  });

  // Escapeキーでも閉じる
  document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
      closeMenu();
    }

  });

  // 現在のページをメニューで表示
  const currentPath =
    location.pathname.replace(/\/+$/, "") || "/";

  navLinks.querySelectorAll("a").forEach(link => {

    const linkPath =
      new URL(link.href).pathname.replace(/\/+$/, "") || "/";

    if (currentPath === linkPath) {

      link.setAttribute("aria-current", "page");

    } else {

      link.removeAttribute("aria-current");

    }

  });

});
