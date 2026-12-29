/* our own dropdown on computers. Phones keep their built-in picker, which is better there. */
const MOUSE = matchMedia("(hover:hover) and (pointer:fine)");
let MENU = null;
function menuShut(refocus) {
  if (!MENU) return;
  const { el, sel } = MENU;
  MENU = null;
  el.remove();
  sel.removeAttribute("aria-expanded");
  if (refocus && sel.isConnected) sel.focus();
}
function menuOpen(sel) {
  menuShut();
  const el = document.createElement("div"),
    r = sel.getBoundingClientRect();
  el.className = "menu";
  el.setAttribute("role", "listbox");
  el.setAttribute("popover", "manual");
  el.setAttribute(
    "aria-label",
    sel.getAttribute("aria-label") || sel.closest("label")?.firstChild?.textContent.trim() || "Choices",
  );
  el.innerHTML = [...sel.options]
    .map(
      (o, i) =>
        `<button type="button" role="option" tabindex="-1" data-mi="${i}" aria-selected="${o.selected}"><span>${esc(o.textContent)}</span>${o.selected ? svg('<path d="M6 12.500l4 4 8-9"/>') : ""}</button>`,
    )
    .join("");
  (sel.closest("dialog") || document.body).append(el);
  el.showPopover?.();
  sel.setAttribute("aria-expanded", "true");
  MENU = { el, sel };
  el.style.minWidth = Math.min(320, Math.max(190, sel.classList.contains("f") ? r.width : 0)) + "px";
  const w = el.offsetWidth,
    below = innerHeight - r.bottom - 14,
    up = below < Math.min(el.scrollHeight, 240) && r.top > below;
  el.style.maxHeight = Math.min(360, (up ? r.top : innerHeight - r.bottom) - 14) + "px";
  el.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + "px";
  el.style.top = (up ? r.top - el.offsetHeight - 4 : r.bottom + 4) + "px";
  (el.querySelector("[aria-selected=true]") || el.firstChild)?.focus();
}
function menuPick(i) {
  const { sel } = MENU,
    ch = sel.selectedIndex !== i;
  sel.selectedIndex = i;
  menuShut(true);
  if (ch) sel.dispatchEvent(new Event("change", { bubbles: true }));
}
document.addEventListener("mousedown", (e) => {
  if (MENU && !MENU.el.contains(e.target)) {
    const s = MENU.sel;
    menuShut();
    if (e.target === s) {
      e.preventDefault();
      return;
    }
  }
  const s = e.target.closest?.("select");
  if (s && MOUSE.matches && !e.button) {
    e.preventDefault();
    s.focus();
    menuOpen(s);
  }
});
document.addEventListener(
  "click",
  (e) => {
    const b = e.target.closest?.("[data-mi]");
    if (b && MENU) {
      e.preventDefault();
      e.stopImmediatePropagation();
      menuPick(+b.dataset.mi);
    }
  },
  true,
);
document.addEventListener(
  "keydown",
  (e) => {
    if (!MENU) {
      if (
        e.target.tagName === "SELECT" &&
        MOUSE.matches &&
        ["Enter", " ", "ArrowDown", "ArrowUp"].includes(e.key)
      ) {
        e.preventDefault();
        menuOpen(e.target);
      }
      return;
    }
    const B = [...MENU.el.children],
      i = B.indexOf(document.activeElement),
      to = (k) => {
        e.preventDefault();
        B[Math.max(0, Math.min(B.length - 1, k))].focus();
      };
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      menuShut(true);
    } else if (e.key === "Tab") {
      e.preventDefault();
      menuShut(true);
    } else if (e.key === "ArrowDown") to(i + 1);
    else if (e.key === "ArrowUp") to(i - 1);
    else if (e.key === "Home") to(0);
    else if (e.key === "End") to(B.length - 1);
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (i >= 0) menuPick(i);
    } else if (e.key.length === 1) {
      const k = B.findIndex((b, j) => j > i && b.textContent.toLowerCase().startsWith(e.key.toLowerCase())),
        z = k < 0 ? B.findIndex((b) => b.textContent.toLowerCase().startsWith(e.key.toLowerCase())) : k;
      if (z >= 0) to(z);
    }
  },
  true,
);
addEventListener("resize", () => menuShut());
addEventListener(
  "scroll",
  (e) => {
    if (MENU && !MENU.el.contains(e.target)) menuShut();
  },
  true,
);
// light to dark fades instead of snapping
function setLook(v) {
  if (S.look === v) return;
  const f = () => {
    S.look = v;
    draw();
  };
  document.startViewTransition && !calm.matches ? document.startViewTransition(f) : f();
}
