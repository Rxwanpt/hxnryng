(function () {
  "use strict";

  const MODULES = [
    {
      id: "crm",
      service: "hotline-crm",
      path: "/",
      category: "service",
      groupLabel: "CSKH & Hotline",
      metaLabel: "Mật khẩu bộ phận",
      icon: "ico-phone",
      title: "CRM & Hotline Khách hàng",
      desc: "Tra cứu hồ sơ xe, lịch sử bảo dưỡng và ghi nhận cuộc gọi chăm sóc sau dịch vụ. Có sẵn thống kê phản hồi theo tuyến và địa bàn.",
      tags: ["Hồ sơ khách hàng", "Nhật ký cuộc gọi", "Phản hồi sau DV", "Phân tích tuyến"],
    },
    {
      id: "xuong",
      service: "xuong-dich-vu",
      path: "/dashboard",
      category: "service",
      groupLabel: "Kỹ thuật xưởng",
      metaLabel: "Mật khẩu bộ phận",
      icon: "ico-wrench",
      title: "Xưởng Dịch vụ & Tay nghề",
      desc: "Quản lý bậc thợ, tổ chức thi trắc nghiệm tay nghề, chấm KPI hàng tháng và tính thưởng năng suất cho kỹ thuật viên.",
      tags: ["Thi tay nghề", "KPI xưởng", "Thưởng doanh số"],
    },
    {
      id: "nhansu",
      service: "nhan-su-kpi",
      path: "/",
      category: "hr",
      groupLabel: "Nhân sự",
      metaLabel: "Tài khoản nhân sự",
      icon: "ico-users",
      title: "Quản trị Nhân sự & KPI",
      desc: "Theo dõi hồ sơ nhân viên, hợp đồng lao động, chấm công, duyệt đơn từ và tổng hợp bảng lương - KPI theo kỳ.",
      tags: ["Hồ sơ & HĐLĐ", "Chấm công", "Đơn từ", "Bảng lương"],
    },
    {
      id: "tuyendung",
      service: "nhan-su-kpi",
      path: "/tuyen-dung/",
      category: "hr",
      groupLabel: "Tuyển dụng",
      metaLabel: "Tài khoản nhân sự",
      icon: "ico-briefcase",
      title: "Hệ thống Tuyển dụng",
      desc: "Quản lý đợt tuyển, lưu CV ứng viên và phiếu chấm phỏng vấn theo bộ câu hỏi chuẩn.",
      tags: ["Ứng viên & CV", "Chấm phỏng vấn"],
    },
    {
      id: "kho",
      service: "quan-ly-kho",
      path: "/",
      category: "warehouse",
      groupLabel: "Kho vật tư",
      metaLabel: "Mật khẩu bộ phận",
      icon: "ico-box",
      title: "Quản lý Kho - Nhập / Xuất / Tồn",
      desc: "Lập phiếu nhập xuất, chuyển kho, kiểm kê định kỳ và tự tính giá vốn bình quân. Cảnh báo mã vật tư chạm ngưỡng tồn tối thiểu.",
      tags: ["Phiếu nhập/xuất", "Kiểm kê", "Báo cáo NXT"],
    },
  ];

  const statusMap = {};
  const endpointMap = {};
  let portalMode = "local";

  const gridEl = document.getElementById("hub-grid");
  const filtersEl = document.getElementById("hub-filters");
  const btnRefresh = document.getElementById("btn-refresh-status");
  const btnStartAll = document.getElementById("btn-start-all");
  const footerInfoEl = document.getElementById("hub-footer-info");

  function escHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
    ));
  }

  function showToast(msg, isError) {
    const stack = document.getElementById("toast-stack");
    const el = document.createElement("div");
    el.className = isError ? "toast error" : "toast";
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }

  function buildModuleUrl(serviceId, path) {
    const base = endpointMap[serviceId];
    if (!base) return "#";
    const suffix = path && path !== "/" ? path : "/";
    return base.replace(/\/+$/, "") + suffix;
  }

  function updateCardLinks(serviceId) {
    gridEl.querySelectorAll(`.module-card[data-service="${serviceId}"]`).forEach((card) => {
      const url = buildModuleUrl(serviceId, card.dataset.path);
      card.querySelectorAll("[data-module-link]").forEach((a) => {
        a.setAttribute("href", url);
      });
    });
  }

  function renderGrid() {
    gridEl.innerHTML = MODULES.map((m) => {
      const tagsHtml = m.tags.map((t) => `<span>${escHtml(t)}</span>`).join("");
      const href = buildModuleUrl(m.service, m.path);
      return `
        <article class="module-card" data-module="${m.id}" data-service="${m.service}" data-path="${m.path}" data-category="${m.category}">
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
          <h2 class="card-title">
            <a class="card-title-link" data-module-link="title" href="${escHtml(href)}" target="_blank" rel="noopener noreferrer">${escHtml(m.title)}</a>
          </h2>
          <p class="card-desc">${escHtml(m.desc)}</p>
          <div class="card-tags">${tagsHtml}</div>
          <div class="card-footer">
            <span class="card-meta" title="${escHtml(m.metaLabel)}">${escHtml(m.metaLabel)}</span>
            <div class="card-actions">
              <a class="icon-btn-newtab" data-module-link="icon" href="${escHtml(href)}" target="_blank" rel="noopener noreferrer" title="Mở trong tab mới">
                <svg width="14" height="14"><use href="#ico-ext"/></svg>
              </a>
              <a class="card-cta" data-module-link="cta" href="${escHtml(href)}" target="_blank" rel="noopener noreferrer">
                <span class="cta-text">Truy cập</span>
                <svg class="cta-arrow" width="14" height="14"><use href="#ico-arrow"/></svg>
              </a>
            </div>
          </div>
        </article>`;
    }).join("");
  }

  function getBadgeLabel(svc, online) {
    if (svc.remote_cloud) return online ? "Sẵn sàng" : "Đang khởi tạo...";
    return online ? "Đang hoạt động" : "Chưa bật";
  }

  function renderStatuses(data) {
    const services = data.services || {};
    if (data.mode) {
      portalMode = data.mode;
      btnStartAll.style.display = portalMode === "cloud" ? "none" : "inline-flex";
      if (footerInfoEl) {
        footerInfoEl.textContent =
          portalMode === "cloud" ? "Kết nối HTTPS | Trực tuyến" : "Chế độ máy trạm nội bộ";
      }
    }

    Object.keys(services).forEach((id) => {
      const svc = services[id] || {};
      const online = Boolean(svc.online);
      const waking = Boolean(svc.waking && !online);
      statusMap[id] = online;

      if (svc.remote_cloud && svc.public_url) {
        endpointMap[id] = svc.public_url;
      } else if (svc.port) {
        endpointMap[id] = `${window.location.protocol}//${window.location.hostname}:${svc.port}`;
      }
      updateCardLinks(id);

      gridEl.querySelectorAll(`[data-status-badge="${id}"]`).forEach((badge) => {
        badge.classList.remove("online", "offline", "starting");
        badge.classList.add(online ? "online" : waking ? "starting" : "offline");
        badge.querySelector(".label").textContent = getBadgeLabel(svc, online);
      });
    });

    const totalModules = MODULES.length;
    const readyModules = MODULES.filter((m) => Boolean(statusMap[m.service])).length;

    const pill = document.getElementById("overall-status-pill");
    const text = document.getElementById("overall-status-text");
    pill.classList.remove("all-online", "partial-online");

    if (readyModules === totalModules) {
      pill.classList.add("all-online");
      text.textContent =
        portalMode === "cloud"
          ? `${totalModules}/${totalModules} phân hệ trực tuyến`
          : `${totalModules}/${totalModules} phân hệ đang hoạt động`;
    } else if (readyModules > 0) {
      pill.classList.add("partial-online");
      text.textContent = `${readyModules}/${totalModules} phân hệ sẵn sàng`;
    } else {
      text.textContent =
        portalMode === "cloud" ? "Đang khởi tạo kết nối..." : "Chưa bật phân hệ";
    }
  }

  async function refreshStatus() {
    try {
      const res = await fetch("/api/hub/status", { cache: "no-store" });
      if (res.ok) renderStatuses(await res.json());
    } catch (_) {}
  }

  async function waitForCloudWakeup(serviceId) {
    const deadline = Date.now() + 36000;
    while (Date.now() < deadline) {
      await refreshStatus();
      if (statusMap[serviceId]) return true;
      await new Promise((r) => setTimeout(r, 2200));
    }
    return Boolean(statusMap[serviceId]);
  }

  async function activateAndOpen(card) {
    const { service, path = "/" } = card.dataset;
    const ctaText = card.querySelector(".cta-text");
    card.classList.add("is-loading");
    ctaText.textContent = "Đang mở...";

    if (portalMode === "cloud") {
      showToast("Đang khởi tạo dịch vụ, vui lòng chờ giây lát...");
      try {
        const ready = await waitForCloudWakeup(service);
        const url = buildModuleUrl(service, path);
        if (ready && url !== "#") {
          window.open(url, "_blank", "noopener,noreferrer");
        } else {
          showToast("Phân hệ đang khởi tạo lâu hơn dự kiến, vui lòng thử lại sau ít giây.", true);
        }
      } finally {
        card.classList.remove("is-loading");
        ctaText.textContent = "Truy cập";
      }
      return;
    }

    gridEl.querySelectorAll(`[data-status-badge="${service}"]`).forEach((badge) => {
      badge.classList.remove("online", "offline");
      badge.classList.add("starting");
      badge.querySelector(".label").textContent = "Đang khởi tạo...";
    });

    try {
      const res = await fetch(`/api/hub/start/${encodeURIComponent(service)}`, { method: "POST" });
      const data = await res.json();
      await refreshStatus();
      const url = buildModuleUrl(service, path);
      if (data.online && url !== "#") {
        window.open(url, "_blank", "noopener,noreferrer");
      } else {
        showToast("Không bật được phân hệ, vui lòng kiểm tra nhật ký hệ thống.", true);
      }
    } catch (_) {
      showToast("Không kết nối được dịch vụ quản lý tiến trình.", true);
    } finally {
      card.classList.remove("is-loading");
      ctaText.textContent = "Truy cập";
    }
  }

  gridEl.addEventListener("click", (e) => {
    const link = e.target.closest("[data-module-link]");
    if (!link) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    const card = link.closest(".module-card");
    if (!card) return;
    const service = card.dataset.service;
    const href = link.getAttribute("href") || "#";

    if (statusMap[service] && href !== "#") return;

    e.preventDefault();
    activateAndOpen(card);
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
    showToast("Đã cập nhật trạng thái phân hệ.");
  });

  btnStartAll.addEventListener("click", async () => {
    btnStartAll.disabled = true;
    const labelEl = btnStartAll.querySelector("span");
    const prevText = labelEl.textContent;
    labelEl.textContent = "Đang khởi tạo...";
    try {
      const res = await fetch("/api/hub/start-all", { method: "POST" });
      const data = await res.json();
      await refreshStatus();
      if (data && data.services) showToast("Đã bật toàn bộ 5 phân hệ.");
    } catch (_) {
      showToast("Lỗi khi bật các phân hệ.", true);
    } finally {
      labelEl.textContent = prevText;
      btnStartAll.disabled = false;
    }
  });

  renderGrid();
  refreshStatus();
  setInterval(refreshStatus, 8000);
})();
