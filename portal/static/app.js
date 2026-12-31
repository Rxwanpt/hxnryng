(function () {
  "use strict";

  // Nhân sự và Tuyển dụng chạy chung một tiến trình FastAPI ở cổng :8103
  const MODULES = [
    {
      service: "hotline-crm",
      port: 8101,
      path: "/",
      category: "service",
      groupLabel: "CSKH & Hotline",
      icon: "ico-phone",
      title: "CRM & Hotline Khách hàng",
      desc: "Tra cứu hồ sơ xe, lịch sử bảo dưỡng và ghi nhận cuộc gọi chăm sóc sau dịch vụ. Có sẵn thống kê phản hồi theo tuyến và địa bàn.",
      tags: ["Hồ sơ khách hàng", "Nhật ký cuộc gọi", "Phản hồi sau DV", "Phân tích tuyến"],
    },
    {
      service: "xuong-dich-vu",
      port: 8102,
      path: "/dashboard",
      category: "service",
      groupLabel: "Kỹ thuật xưởng",
      icon: "ico-wrench",
      title: "Xưởng Dịch vụ & Tay nghề",
      desc: "Quản lý bậc thợ, tổ chức thi trắc nghiệm tay nghề, chấm KPI hàng tháng và tính thưởng năng suất cho kỹ thuật viên.",
      tags: ["Thi tay nghề", "KPI xưởng", "Thưởng doanh số"],
    },
    {
      service: "nhan-su-kpi",
      port: 8103,
      path: "/",
      category: "hr",
      groupLabel: "Nhân sự",
      icon: "ico-users",
      title: "Quản trị Nhân sự & KPI",
      desc: "Theo dõi hồ sơ nhân viên, hợp đồng lao động, chấm công, duyệt đơn từ và tổng hợp bảng lương - KPI theo kỳ.",
      tags: ["Hồ sơ & HĐLĐ", "Chấm công", "Đơn từ", "Bảng lương"],
    },
    {
      service: "nhan-su-kpi",
      port: 8103,
      path: "/tuyen-dung/",
      category: "hr",
      groupLabel: "Tuyển dụng",
      icon: "ico-briefcase",
      title: "Hệ thống Tuyển dụng",
      desc: "Quản lý đợt tuyển, lưu CV ứng viên và phiếu chấm phỏng vấn theo bộ câu hỏi chuẩn.",
      tags: ["Ứng viên & CV", "Chấm phỏng vấn"],
    },
    {
      service: "quan-ly-kho",
      port: 8104,
      path: "/",
      category: "warehouse",
      groupLabel: "Kho vật tư",
      icon: "ico-box",
      title: "Quản lý Kho - Nhập / Xuất / Tồn",
      desc: "Lập phiếu nhập xuất, chuyển kho, kiểm kê định kỳ và tự tính giá vốn bình quân. Cảnh báo mã vật tư chạm ngưỡng tồn tối thiểu.",
      tags: ["Phiếu nhập/xuất", "Kiểm kê", "Báo cáo NXT"],
    },
  ];

  const statusMap = {};
  const publicUrlMap = {};
  let portalMode = "local";

  const gridEl = document.getElementById("hub-grid");
  const filtersEl = document.getElementById("hub-filters");
  const btnRefresh = document.getElementById("btn-refresh-status");
  const btnStartAll = document.getElementById("btn-start-all");

  function escHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
    ));
  }

  function showToast(msg, isError = false) {
    const stack = document.getElementById("toast-stack");
    const el = document.createElement("div");
    el.className = isError ? "toast error" : "toast";
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }

  function formatPortLabel(hostOrPort, path) {
    return path === "/tuyen-dung/" ? `${hostOrPort}/tuyen-dung` : hostOrPort;
  }

  function renderGrid() {
    gridEl.innerHTML = MODULES.map((m) => {
      const tagsHtml = m.tags.map((t) => `<span>${escHtml(t)}</span>`).join("");
      const portText = formatPortLabel(`:${m.port}`, m.path);
      return `
        <article class="module-card" data-service="${m.service}" data-port="${m.port}" data-path="${m.path}" data-category="${m.category}" tabindex="0">
          <div class="card-top">
            <div class="card-icon">
              <svg width="22" height="22"><use href="#${m.icon}"/></svg>
            </div>
            <div class="card-badges">
              <span class="cat-badge">${escHtml(m.groupLabel)}</span>
              <span class="svc-badge" data-status-badge="${m.service}">
                <span class="dot"></span>
                <span class="label">Kiểm tra...</span>
              </span>
            </div>
          </div>
          <h2 class="card-title">${escHtml(m.title)}</h2>
          <p class="card-desc">${escHtml(m.desc)}</p>
          <div class="card-tags">${tagsHtml}</div>
          <div class="card-footer">
            <span class="card-port">${escHtml(portText)}</span>
            <div class="card-actions">
              <button type="button" class="icon-btn-newtab" data-newtab="true" title="Mở trong tab mới">
                <svg width="14" height="14"><use href="#ico-ext"/></svg>
              </button>
              <span class="card-cta">
                <span class="cta-text">Truy cập</span>
                <svg class="cta-arrow" width="15" height="15"><use href="#ico-arrow"/></svg>
              </span>
            </div>
          </div>
        </article>`;
    }).join("");
  }

  function updateClock() {
    const now = new Date();
    document.getElementById("hub-date").textContent = now.toLocaleDateString("vi-VN", {
      weekday: "long",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
    document.getElementById("hub-time").textContent = now.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function buildTargetUrl(serviceId, port, path) {
    const pubBase = publicUrlMap[serviceId];
    if (pubBase) {
      const suffix = path && path !== "/" ? path : "/";
      return pubBase.replace(/\/+$/, "") + suffix;
    }
    return `${window.location.protocol}//${window.location.hostname}:${port}${path || "/"}`;
  }

  function getBadgeLabel(svc, online) {
    if (svc.remote_cloud) return online ? "Sẵn sàng" : "Đang thức dậy...";
    if (online) return "Đang chạy";
    return "Chưa bật";
  }

  function renderStatuses(data) {
    const services = data.services || {};
    if (data.mode) {
      portalMode = data.mode;
      btnStartAll.style.display = portalMode === "cloud" ? "none" : "inline-flex";
      if (portalMode === "cloud") {
        const footerPorts = document.querySelector(".hub-footer-ports");
        if (footerPorts) footerPorts.textContent = "Kết nối HTTPS | Chế độ trực tuyến";
      }
    }

    const keys = Object.keys(services);
    let onlineCount = 0;

    keys.forEach((id) => {
      const svc = services[id] || {};
      const online = Boolean(svc.online);
      const waking = Boolean(svc.waking && !online);
      statusMap[id] = online;
      if (svc.public_url) publicUrlMap[id] = svc.public_url;
      if (online) onlineCount++;

      document.querySelectorAll(`[data-status-badge="${id}"]`).forEach((badge) => {
        badge.classList.remove("online", "offline", "starting");
        badge.classList.add(online ? "online" : waking ? "starting" : "offline");
        badge.querySelector(".label").textContent = getBadgeLabel(svc, online);
      });

      if (svc.display_host) {
        document.querySelectorAll(`.module-card[data-service="${id}"]`).forEach((card) => {
          card.querySelector(".card-port").textContent = formatPortLabel(
            svc.display_host,
            card.dataset.path
          );
        });
      }
    });

    const pill = document.getElementById("overall-status-pill");
    const text = document.getElementById("overall-status-text");
    pill.classList.remove("all-online", "partial-online");

    if (keys.length > 0 && onlineCount === keys.length) {
      pill.classList.add("all-online");
      text.textContent =
        portalMode === "cloud"
          ? `${keys.length}/${keys.length} dịch vụ trực tuyến`
          : `Đang chạy đủ ${keys.length} máy chủ`;
    } else if (onlineCount > 0) {
      pill.classList.add("partial-online");
      text.textContent = `${onlineCount}/${keys.length} máy chủ đang chạy`;
    } else {
      text.textContent = portalMode === "cloud" ? "Đang kiểm tra kết nối..." : "Chưa bật máy chủ con";
    }
  }

  async function refreshStatus() {
    try {
      const res = await fetch("/api/hub/status", { cache: "no-store" });
      if (res.ok) renderStatuses(await res.json());
    } catch (_) {}
  }

  function navigateTo(url, newTab) {
    if (newTab) {
      window.open(url, "_blank", "noopener");
    } else {
      window.location.href = url;
    }
  }

  async function waitForCloudWakeup(serviceId, maxWaitMs = 36000) {
    const deadline = Date.now() + maxWaitMs;
    while (Date.now() < deadline) {
      await refreshStatus();
      if (statusMap[serviceId]) return true;
      await new Promise((r) => setTimeout(r, 2200));
    }
    return Boolean(statusMap[serviceId]);
  }

  async function openModule(card, newTab) {
    const { service, port, path = "/" } = card.dataset;
    const url = buildTargetUrl(service, port, path);

    if (statusMap[service]) {
      navigateTo(url, newTab);
      return;
    }

    // Cloud Free đang ngủ: đợi máy chủ con phản hồi 200 rồi mới chuyển trang để tránh màn 502 của Render
    if (portalMode === "cloud") {
      const ctaText = card.querySelector(".cta-text");
      card.classList.add("is-loading");
      ctaText.textContent = "Đang bật...";
      showToast("Máy chủ đang thức dậy, vui lòng đợi vài giây...");
      try {
        const ready = await waitForCloudWakeup(service);
        if (ready) {
          navigateTo(buildTargetUrl(service, port, path), newTab);
        } else {
          showToast("Phân hệ đang cập nhật hoặc khởi động lâu hơn dự kiến, thử lại sau ít giây.", true);
        }
      } finally {
        card.classList.remove("is-loading");
        ctaText.textContent = "Truy cập";
      }
      return;
    }

    // Chạy local: nếu service đang tắt thì gọi API bật lên rồi mới chuyển trang
    const ctaText = card.querySelector(".cta-text");
    card.classList.add("is-loading");
    ctaText.textContent = "Đang bật...";

    document.querySelectorAll(`[data-status-badge="${service}"]`).forEach((badge) => {
      badge.classList.remove("online", "offline");
      badge.classList.add("starting");
      badge.querySelector(".label").textContent = "Đang bật...";
    });

    try {
      const res = await fetch(`/api/hub/start/${encodeURIComponent(service)}`, { method: "POST" });
      const data = await res.json();
      await refreshStatus();
      if (data.online) {
        navigateTo(buildTargetUrl(service, port, path), newTab);
      } else {
        showToast("Không bật được service, kiểm tra log trong portal/logs.", true);
      }
    } catch (_) {
      showToast("Không gọi được API khởi động service.", true);
    } finally {
      card.classList.remove("is-loading");
      ctaText.textContent = "Truy cập";
    }
  }

  gridEl.addEventListener("click", (e) => {
    const card = e.target.closest(".module-card");
    if (!card) return;
    const isNewTab = Boolean(e.target.closest("[data-newtab]"));
    openModule(card, isNewTab);
  });

  gridEl.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const card = e.target.closest(".module-card");
    if (!card || e.target.closest("button")) return;
    e.preventDefault();
    openModule(card, false);
  });

  filtersEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-chip");
    if (!btn) return;
    filtersEl.querySelectorAll(".filter-chip").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    const cat = btn.dataset.filter;
    gridEl.querySelectorAll(".module-card").forEach((card) => {
      card.classList.toggle("hidden-card", cat !== "all" && card.dataset.category !== cat);
    });
  });

  btnRefresh.addEventListener("click", async () => {
    btnRefresh.disabled = true;
    await refreshStatus();
    btnRefresh.disabled = false;
    showToast("Đã làm mới trạng thái.");
  });

  btnStartAll.addEventListener("click", async () => {
    btnStartAll.disabled = true;
    const labelEl = btnStartAll.querySelector("span");
    const prevText = labelEl.textContent;
    labelEl.textContent = "Đang bật...";
    try {
      const res = await fetch("/api/hub/start-all", { method: "POST" });
      const data = await res.json();
      await refreshStatus();
      if (data && data.services) showToast("Đã bật toàn bộ phân hệ.");
    } catch (_) {
      showToast("Lỗi khi bật các phân hệ.", true);
    } finally {
      labelEl.textContent = prevText;
      btnStartAll.disabled = false;
    }
  });

  renderGrid();
  updateClock();
  refreshStatus();
  setInterval(updateClock, 15000);
  setInterval(refreshStatus, 8000);
})();
