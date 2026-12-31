(function () {
  "use strict";

  const statusMap = {};
  const publicUrlMap = {};
  let portalMode = "local";

  function showToast(message, isError = false) {
    const stack = document.getElementById("toast-stack");
    if (!stack) return;
    const item = document.createElement("div");
    item.className = "toast" + (isError ? " error" : "");
    item.textContent = message;
    stack.appendChild(item);
    setTimeout(() => item.remove(), 3800);
  }

  function updateClock() {
    const now = new Date();
    const dateEl = document.getElementById("hub-date");
    const timeEl = document.getElementById("hub-time");
    if (dateEl) {
      dateEl.textContent = now.toLocaleDateString("vi-VN", {
        weekday: "long",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    }
    if (timeEl) {
      timeEl.textContent = now.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      });
    }
  }

  function buildTargetUrl(serviceId, port, path) {
    const pubBase = publicUrlMap[serviceId];
    if (pubBase) {
      const cleanPath = path && path !== "/" ? path : "/";
      return pubBase.replace(/\/+$/, "") + cleanPath;
    }
    const proto = window.location.protocol || "http:";
    const host = window.location.hostname || "127.0.0.1";
    return `${proto}//${host}:${port}${path || "/"}`;
  }

  function renderStatuses(data) {
    const services = (data && data.services) || data || {};
    if (data && data.mode) {
      portalMode = data.mode;
      const btnStartAll = document.getElementById("btn-start-all");
      if (btnStartAll) {
        btnStartAll.style.display = portalMode === "cloud" ? "none" : "inline-flex";
      }
      const footerPorts = document.querySelector(".hub-footer-ports");
      if (footerPorts && portalMode === "cloud") {
        footerPorts.textContent = "Kết nối bảo mật HTTPS · Hệ sinh thái Quản trị";
      }
    }

    let onlineCount = 0;
    const keys = Object.keys(services);
    keys.forEach((k) => {
      const svc = services[k] || {};
      const online = Boolean(svc.online);
      statusMap[k] = online;
      if (svc.public_url) {
        publicUrlMap[k] = svc.public_url;
      }
      if (online) onlineCount++;

      document.querySelectorAll(`[data-status-badge="${k}"]`).forEach((badge) => {
        badge.classList.remove("online", "offline", "starting");
        badge.classList.add(online ? "online" : "offline");
        const label = badge.querySelector(".label");
        if (label) {
          label.textContent = svc.remote_cloud
            ? "Sẵn sàng"
            : online
              ? "Đang hoạt động"
              : portalMode === "cloud"
                ? "Đang bảo trì"
                : "Sẵn sàng bật";
        }
      });

      if (svc.display_host) {
        document.querySelectorAll(`.module-card[data-service="${k}"]`).forEach((card) => {
          const portEl = card.querySelector(".card-port");
          if (portEl) {
            const p = card.dataset.path || "/";
            portEl.textContent = p === "/tuyen-dung/" ? `${svc.display_host}/tuyen-dung` : svc.display_host;
          }
        });
      }
    });

    const pill = document.getElementById("overall-status-pill");
    const text = document.getElementById("overall-status-text");
    if (pill && text) {
      pill.classList.remove("all-online", "partial-online");
      if (keys.length > 0 && onlineCount === keys.length) {
        pill.classList.add("all-online");
        text.textContent =
          portalMode === "cloud"
            ? `Cả ${keys.length} phân hệ trực tuyến sẵn sàng`
            : `Cả ${keys.length} máy chủ đang hoạt động`;
      } else if (onlineCount > 0) {
        pill.classList.add("partial-online");
        text.textContent = `${onlineCount}/${keys.length} máy chủ đang chạy`;
      } else {
        text.textContent = portalMode === "cloud" ? "Đang kiểm tra kết nối..." : "Các phân hệ sẵn sàng khởi động";
      }
    }
  }

  async function refreshStatus() {
    try {
      const res = await fetch("/api/hub/status", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      renderStatuses(data);
    } catch {
      // ignore transient error
    }
  }

  async function openModule(card, openInNewTab) {
    const serviceId = card.dataset.service;
    const port = card.dataset.port;
    const path = card.dataset.path || "/";
    const url = buildTargetUrl(serviceId, port, path);

    if (portalMode === "cloud" || statusMap[serviceId]) {
      if (openInNewTab) {
        window.open(url, "_blank", "noopener");
      } else {
        window.location.href = url;
      }
      return;
    }

    // Local mode: auto-start service if offline
    const ctaText = card.querySelector(".cta-text");
    const oldText = ctaText ? ctaText.textContent : "Truy cập";
    card.classList.add("is-loading");
    if (ctaText) ctaText.textContent = "Đang bật...";

    document.querySelectorAll(`[data-status-badge="${serviceId}"]`).forEach((badge) => {
      badge.classList.remove("online", "offline");
      badge.classList.add("starting");
      const label = badge.querySelector(".label");
      if (label) label.textContent = "Đang khởi động...";
    });

    try {
      const res = await fetch(`/api/hub/start/${encodeURIComponent(serviceId)}`, {
        method: "POST",
      });
      const data = await res.json();
      await refreshStatus();
      if (data.online) {
        if (openInNewTab) {
          window.open(url, "_blank", "noopener");
        } else {
          window.location.href = url;
        }
      } else {
        showToast("Không khởi động được phân hệ này. Vui lòng xem log tại portal/logs.", true);
      }
    } catch {
      showToast("Lỗi kết nối khi khởi động phân hệ.", true);
    } finally {
      card.classList.remove("is-loading");
      if (ctaText) ctaText.textContent = oldText;
    }
  }

  function setupEvents() {
    document.querySelectorAll(".module-card").forEach((card) => {
      card.addEventListener("click", (e) => {
        const newTabBtn = e.target.closest("[data-newtab='true']");
        if (newTabBtn) {
          e.stopPropagation();
          openModule(card, true);
          return;
        }
        openModule(card, false);
      });

      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openModule(card, false);
        }
      });
    });

    const filters = document.getElementById("hub-filters");
    if (filters) {
      filters.addEventListener("click", (e) => {
        const btn = e.target.closest(".filter-chip");
        if (!btn) return;
        filters.querySelectorAll(".filter-chip").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const cat = btn.dataset.filter;
        document.querySelectorAll(".module-card").forEach((card) => {
          const match = cat === "all" || card.dataset.category === cat;
          card.classList.toggle("hidden-card", !match);
        });
      });
    }

    const btnRefresh = document.getElementById("btn-refresh-status");
    if (btnRefresh) {
      btnRefresh.addEventListener("click", async () => {
        btnRefresh.disabled = true;
        await refreshStatus();
        btnRefresh.disabled = false;
        showToast("Đã cập nhật trạng thái các phân hệ.");
      });
    }

    const btnStartAll = document.getElementById("btn-start-all");
    if (btnStartAll) {
      btnStartAll.addEventListener("click", async () => {
        btnStartAll.disabled = true;
        const span = btnStartAll.querySelector("span");
        const old = span ? span.textContent : "";
        if (span) span.textContent = "Đang khởi động...";
        try {
          const res = await fetch("/api/hub/start-all", { method: "POST" });
          const data = await res.json();
          await refreshStatus();
          if (data && data.services) {
            showToast("Đã bật sẵn toàn bộ các phân hệ!");
          }
        } catch {
          showToast("Có lỗi khi bật toàn bộ hệ thống.", true);
        } finally {
          if (span) span.textContent = old;
          btnStartAll.disabled = false;
        }
      });
    }
  }

  updateClock();
  setInterval(updateClock, 15000);
  setupEvents();
  refreshStatus();
  setInterval(refreshStatus, 8000);
})();
