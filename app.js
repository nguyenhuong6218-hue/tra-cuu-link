(() => {
  "use strict";

  const CHUA_CO_LINK = "Chưa có link";

  // Nhãn quyền khớp với trường "quyen" trong links.json
  const QUYEN_CLASS = {
    "Chỉ tôi xem": "q-toi",
    "Chỉ người phụ trách": "q-phutrach",
    "Cả team": "q-team",
  };

  const state = {
    duLieu: [],
    khuVuc: "tat_ca", // "tat_ca" | "cua_toi" | "phan_cong"
    tuKhoa: "",
  };

  const $ = (id) => document.getElementById(id);

  function tao(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // "2026-12-20" -> "20/12/2026"
  function dinhDangNgay(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    return m ? `${m[3]}/${m[2]}/${m[1]}` : "Chưa rõ";
  }

  function coLink(item) {
    return typeof item.url === "string" && item.url.trim() !== "";
  }

  function khopTuKhoa(item) {
    if (!state.tuKhoa) return true;
    const t = state.tuKhoa.toLowerCase();
    return [item.ten, item.mo_ta].some((s) =>
      String(s || "").toLowerCase().includes(t)
    );
  }

  async function saoChep(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_) {
      // Dự phòng cho trình duyệt hoặc ngữ cảnh không hỗ trợ Clipboard API
      const ta = tao("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (_) {
        ok = false;
      }
      ta.remove();
      return ok;
    }
  }

  let toastTimer = null;
  function hienThongBao(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2000);
  }

  function taoThe(item) {
    const card = tao("article", "link-card");

    const head = tao("div", "card-head");
    head.appendChild(
      tao(
        "span",
        `badge ${QUYEN_CLASS[item.quyen] || "q-mac-dinh"}`,
        item.quyen || "Chưa rõ quyền"
      )
    );
    card.appendChild(head);

    card.appendChild(tao("h4", "card-title", item.ten || "(Chưa có tên)"));
    if (item.mo_ta) card.appendChild(tao("p", "card-desc", item.mo_ta));
    card.appendChild(
      tao("p", "card-date", `Cập nhật: ${dinhDangNgay(item.ngay_cap_nhat)}`)
    );

    const actions = tao("div", "card-actions");
    if (coLink(item)) {
      const url = item.url.trim();

      const open = tao("a", "btn btn-open", "Mở");
      open.href = url;
      open.target = "_blank";
      open.rel = "noopener noreferrer";
      open.setAttribute("aria-label", `Mở ${item.ten || "link"}`);

      const copy = tao("button", "btn btn-copy", "Sao chép link");
      copy.type = "button";
      copy.addEventListener("click", async () => {
        const ok = await saoChep(url);
        hienThongBao(ok ? "Đã sao chép link" : "Không sao chép được, hãy thử lại");
      });

      actions.append(open, copy);
    } else {
      actions.appendChild(tao("span", "no-link", CHUA_CO_LINK));
    }
    card.appendChild(actions);

    return card;
  }

  function nhomTheoNhom(items) {
    const map = new Map();
    for (const it of items) {
      const key = it.nhom || "Khác";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(it);
    }
    return map;
  }

  // Khu vực A: mỗi nhóm (Tiến độ, Nipcare, Fasthealz...) là một mục có lưới thẻ
  function veKhuA(items) {
    const box = $("listA");
    box.replaceChildren();
    for (const [nhom, list] of nhomTheoNhom(items)) {
      const sec = tao("section", "group");
      sec.appendChild(tao("h3", "group-title", nhom));
      const grid = tao("div", "grid-cards");
      list.forEach((it) => grid.appendChild(taoThe(it)));
      sec.appendChild(grid);
      box.appendChild(sec);
    }
  }

  // Khu vực B: mỗi người là một thẻ lớn, bên trong là link của người đó
  function veKhuB(items) {
    const box = $("listB");
    box.replaceChildren();
    for (const [nhom, list] of nhomTheoNhom(items)) {
      const card = tao("article", "person-card");
      card.appendChild(tao("h3", "person-name", nhom));
      list.forEach((it) => card.appendChild(taoThe(it)));
      box.appendChild(card);
    }
  }

  function capNhatGiaoDien() {
    const khop = state.duLieu.filter(khopTuKhoa);
    const cuaToi = khop.filter((i) => i.khu_vuc === "cua_toi");
    const phanCong = khop.filter((i) => i.khu_vuc === "phan_cong");

    $("areaA").hidden = !(state.khuVuc === "tat_ca" || state.khuVuc === "cua_toi");
    $("areaB").hidden = !(state.khuVuc === "tat_ca" || state.khuVuc === "phan_cong");

    veKhuA(cuaToi);
    veKhuB(phanCong);

    $("status").textContent =
      khop.length === 0 ? "Không có mục nào khớp với tìm kiếm." : "";
  }

  function ganSuKien() {
    $("searchInput").addEventListener("input", (e) => {
      state.tuKhoa = e.target.value.trim();
      capNhatGiaoDien();
    });

    document.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.khuVuc = btn.dataset.filter;
        document.querySelectorAll(".filter-btn").forEach((b) => {
          const on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", String(on));
        });
        capNhatGiaoDien();
      });
    });
  }

  async function taiDuLieu() {
    try {
      const res = await fetch("links.json", { cache: "no-cache" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error("links.json phải là một danh sách");
      state.duLieu = data;
      capNhatGiaoDien();
    } catch (err) {
      console.error(err);
      $("status").textContent =
        "Không tải được links.json. Hãy mở trang qua Netlify hoặc GitHub Pages, " +
        "hoặc chạy máy chủ tạm (xem hướng dẫn).";
    }
  }

  ganSuKien();
  taiDuLieu();
})();
