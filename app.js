/* 앱처럼 쓰기: 설치 안내 · 내 주변 박지 · 공유 · 앱 모드 하단 탭 · 오프라인 알림
   index.html 본문 스크립트(map, SPOTS, openSheet, closeSheet, dr, esc, NARROW ...) 다음에 불러옵니다. */
(function () {
  "use strict";
  if (typeof map === "undefined" || typeof SPOTS === "undefined") return;

  const SITE = "https://seonyudop-collab.github.io/badaji/";
  const UA = navigator.userAgent || "";
  const isIOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/.test(UA);
  const inApp = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|DaumApps|everytimeApp|band/i.test(UA);
  const isKakao = /KAKAOTALK/i.test(UA);
  const STANDALONE = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
                  set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const $ = id => document.getElementById(id);
  const rmo = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ── 알림(토스트) ── */
  const toastEl = document.createElement("div");
  toastEl.className = "apptoast"; toastEl.setAttribute("role", "status"); toastEl.setAttribute("aria-live", "polite");
  document.body.appendChild(toastEl);
  let toastT = 0;
  function toast(msg, ms) {
    toastEl.textContent = msg; toastEl.classList.add("on");
    clearTimeout(toastT); if (ms !== 0) toastT = setTimeout(() => toastEl.classList.remove("on"), ms || 3200);
  }

  /* ── 모달(기존 제보 창과 같은 모양) ── */
  function modal(title, html) {
    const m = document.createElement("div");
    m.className = "rmodal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-label", title);
    m.innerHTML = `<div class="rbox instbox"><h3>${title}</h3>${html}<div class="rbtns"><button type="button" class="pbtn" data-x>닫기</button></div></div>`;
    const close = () => { m.remove(); removeEventListener("keydown", onKey); };
    const onKey = e => { if (e.key === "Escape") close(); };
    m.addEventListener("click", e => { if (e.target === m || e.target.closest("[data-x]")) close(); });
    addEventListener("keydown", onKey);
    document.body.appendChild(m); const b = m.querySelector("[data-x]"); if (b) b.focus();
    return m;
  }

  /* ── 1. 앱 설치 ── */
  let deferred = null;
  const SHARE_ICO = `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8"/></svg>`;
  function openExternalUrl() {
    const here = SITE + (location.search || "");
    if (isKakao) return "kakaotalk://web/openExternal?url=" + encodeURIComponent(here);
    if (isAndroid) return "intent://" + here.replace(/^https?:\/\//, "") + "#Intent;scheme=https;package=com.android.chrome;end";
    return null;
  }
  function installGuide() {
    if (inApp) {
      const ext = openExternalUrl();
      modal("앱으로 설치하기",
        `<p class="note">지금은 ${isKakao ? "카카오톡" : "앱"} 안의 브라우저라 설치할 수 없어요. ${isIOS ? "Safari" : "Chrome"}에서 열어 주세요.</p>` +
        (ext ? `<a class="open" href="${ext}">${isIOS ? "Safari" : "Chrome"}로 열기</a>` : "") +
        `<ol><li>오른쪽 위(또는 아래)의 <b>⋮ / ⋯ 메뉴</b>를 누르고</li><li><b>다른 브라우저로 열기</b>를 고른 뒤</li><li>열린 화면에서 다시 <b>앱 설치</b>를 눌러 주세요.</li></ol>`);
      return;
    }
    if (isIOS) {
      modal("아이폰 홈 화면에 추가하기",
        `<ol><li>Safari 아래(또는 위) 막대의 <b>공유</b> ${SHARE_ICO} 버튼을 누르세요.</li>
         <li>목록을 올려 <b>홈 화면에 추가</b>를 누르세요.</li>
         <li>오른쪽 위 <b>추가</b>를 누르면 홈 화면에 ‘박지 TOP100’ 아이콘이 생겨요.</li></ol>
         <p class="note">홈 화면 아이콘으로 열면 주소창 없이 앱처럼 전체 화면으로 열리고, 인터넷이 끊겨도 저장된 박지 정보를 볼 수 있어요.</p>`);
      return;
    }
    modal("앱으로 설치하기",
      `<ol><li>브라우저 오른쪽 위 <b>⋮ 메뉴</b>를 누르세요.</li>
       <li><b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 누르세요.</li></ol>
       <p class="note">PC의 Chrome·Edge는 주소창 오른쪽의 설치 아이콘(⊕)으로도 설치할 수 있어요.</p>`);
  }
  async function install() {
    if (deferred) {
      const p = deferred; deferred = null;
      try { p.prompt(); const r = await p.userChoice; if (r && r.outcome === "accepted") hideInstallUi(); } catch (e) { installGuide(); }
      return;
    }
    installGuide();
  }
  let instBtn = null, instBar = null;
  function hideInstallUi() { if (instBtn) instBtn.remove(); if (instBar) instBar.remove(); instBtn = instBar = null; }

  if (!STANDALONE) {
    addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; });
    addEventListener("appinstalled", () => { hideInstallUi(); toast("설치했어요! 홈 화면의 ‘박지 TOP100’으로 열어 보세요."); });

    // 헤더 오른쪽: 조사 기준 날짜 위에 설치 버튼
    const stamp = document.querySelector("header .stamp");
    if (stamp) {
      const box = document.createElement("div"); box.className = "hdr-r";
      stamp.replaceWith(box);
      instBtn = document.createElement("button"); instBtn.type = "button"; instBtn.className = "instbtn";
      instBtn.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="M7.5 10.5L12 15l4.5-4.5"/><path d="M5 20h14"/></svg>앱으로 설치`;
      instBtn.onclick = install;
      box.append(instBtn, stamp);
    }

    // 휴대폰 첫 방문: 아래쪽 설치 배너 (닫으면 14일 동안 안 보임)
    const last = +(store.get("bp-inst-x") || 0);
    if (matchMedia("(pointer:coarse)").matches && Date.now() - last > 14 * 864e5) {
      setTimeout(() => {
        if (!instBtn) return;
        instBar = document.createElement("div"); instBar.className = "instbar";
        instBar.setAttribute("role", "region"); instBar.setAttribute("aria-label", "앱 설치 안내");
        instBar.innerHTML = `<img src="icons/icon-192.png" alt=""><div class="tx"><b>박지 TOP100 앱으로 쓰기</b>홈 화면에 추가하면 바로 열고, 오프라인에서도 볼 수 있어요</div><button type="button" class="instbtn go">설치</button><button type="button" class="x" aria-label="닫기">×</button>`;
        instBar.querySelector(".go").onclick = () => { install(); };
        instBar.querySelector(".x").onclick = () => { store.set("bp-inst-x", String(Date.now())); instBar.classList.remove("on"); setTimeout(() => instBar && instBar.remove(), 300); };
        document.body.appendChild(instBar);
        requestAnimationFrame(() => requestAnimationFrame(() => instBar && instBar.classList.add("on")));
      }, 6000);
    }
  }

  /* ── 2. 내 주변 박지 ── */
  const SHEET = $("sheet"), SHEETB = $("sheetBody");
  const R = 6371, rad = x => x * Math.PI / 180;
  const km = (a, b, c, d) => { const x = Math.sin(rad(c - a) / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(rad(d - b) / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
  const fmtKm = k => k < 10 ? k.toFixed(1) : Math.round(k).toLocaleString("ko-KR");
  let me = null, meDot = null, meAcc = null, lastPos = null;
  function goSpot(d) {
    map.flyTo([d.lat, d.lng], Math.max(map.getZoom(), 9), { duration: rmo() ? 0 : .6 });
    setTimeout(() => { if (d.m && d.m._map) d.m.openPopup(); else openSheet(d); }, rmo() ? 0 : 650);
  }
  function showNear(pos) {
    const { latitude: la, longitude: lo } = pos.coords;
    const arr = SPOTS.map(d => ({ d, k: km(la, lo, d.lat, d.lng) })).sort((a, b) => a.k - b.k).slice(0, 10);
    SHEETB.innerHTML = `<div class="near"><h3>내 주변 박지</h3><p class="meta">현재 위치에서 가까운 순 · 직선거리 기준(실제 이동 거리·배편은 다를 수 있어요)</p><ol>` +
      arr.map(({ d, k }) => `<li><button type="button" data-n="${esc(d.n)}"><span class="km">${fmtKm(k)}<small>km</small></span><span><span class="nn">${esc(d.n)}</span><span class="rg">${esc(d.r)}</span></span><span class="rkk">${dr(d)}위</span></button></li>`).join("") +
      `</ol></div>`;
    SHEETB.style.maxHeight = NARROW() ? "" : ($("map").clientHeight - 64) + "px";
    SHEET.hidden = false; SHEETB.scrollTop = 0; requestAnimationFrame(() => SHEET.classList.add("on"));
    document.querySelectorAll(".mk.sel").forEach(x => x.classList.remove("sel"));
  }
  SHEETB.addEventListener("click", e => {
    const b = e.target.closest(".near button[data-n]"); if (!b) return;
    const d = SPOTS.find(s => s.n === b.dataset.n); if (d) goSpot(d);
  });
  function locate() {
    if (!("geolocation" in navigator)) { toast("이 브라우저는 위치 찾기를 지원하지 않아요."); return; }
    if (nearBtn) nearBtn.setAttribute("aria-busy", "true");
    navigator.geolocation.getCurrentPosition(pos => {
      if (nearBtn) nearBtn.removeAttribute("aria-busy");
      lastPos = pos;
      const ll = [pos.coords.latitude, pos.coords.longitude];
      if (!meDot) {
        meAcc = L.circle(ll, { radius: pos.coords.accuracy, interactive: false, color: "#2563eb", weight: 1, opacity: .4, fillOpacity: .08 }).addTo(map);
        meDot = L.marker(ll, { icon: L.divIcon({ className: "", html: '<div class="medot"></div>', iconSize: [16, 16], iconAnchor: [8, 8] }), interactive: false, keyboard: false, zIndexOffset: 2000 }).addTo(map);
      } else { meDot.setLatLng(ll); meAcc.setLatLng(ll).setRadius(pos.coords.accuracy); }
      const inKR = typeof MAPB !== "undefined" ? MAPB.contains(ll) : true;
      if (inKR) map.flyTo(ll, Math.max(map.getZoom(), 9), { duration: rmo() ? 0 : .6 });
      else toast("지금 위치가 지도 범위(대한민국) 밖이라 거리만 보여 드려요.", 4000);
      if (innerWidth <= 860) $("map").scrollIntoView({ behavior: rmo() ? "auto" : "smooth", block: "center" });
      showNear(pos);
    }, err => {
      if (nearBtn) nearBtn.removeAttribute("aria-busy");
      if (err && err.code === 1) toast(isIOS ? "위치 권한이 꺼져 있어요. 설정 › 개인정보 보호 › 위치 서비스에서 Safari(또는 박지 TOP100)를 허용해 주세요." : "위치 권한이 꺼져 있어요. 주소창 왼쪽 자물쇠(사이트 설정)에서 위치를 허용해 주세요.", 6000);
      else toast("현재 위치를 찾지 못했어요. 잠시 후 다시 눌러 주세요.");
    }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 120000 });
  }
  let nearBtn = null;
  const NearCtl = L.Control.extend({
    options: { position: "topleft" },
    onAdd() {
      const c = L.DomUtil.create("div", "leaflet-control nearctl");
      c.innerHTML = `<button type="button" class="nearbtn" aria-label="내 주변 박지 찾기" title="내 주변 박지"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>내 주변</button>`;
      L.DomEvent.disableClickPropagation(c); L.DomEvent.disableScrollPropagation(c);
      nearBtn = c.querySelector("button"); nearBtn.onclick = locate;
      return c;
    }
  });
  new NearCtl().addTo(map);

  /* ── 3. 박지 공유 (정보 카드에 ‘공유’ 버튼) ── */
  const spotUrl = d => SITE + "?spot=" + encodeURIComponent(d.sid || d.n);
  async function share(d) {
    const url = spotUrl(d), title = `${d.n} — 백패킹 명소 TOP100`, text = `${d.n} (${d.r}) · 전국 박지 순위 ${d.rank}위`;
    if (navigator.share) { try { await navigator.share({ title, text, url }); } catch (e) {} return; }
    try { await navigator.clipboard.writeText(url); toast("링크를 복사했어요. 원하는 곳에 붙여 넣어 공유하세요."); }
    catch (e) { prompt("아래 링크를 복사해 공유하세요", url); }
  }
  if (typeof openSheet === "function") {
    const orig = openSheet;
    openSheet = function (d) {
      orig(d);
      const pb = SHEETB.querySelector(".pbtns");
      if (pb && d) {
        const b = document.createElement("button"); b.type = "button"; b.className = "pbtn share"; b.textContent = "공유";
        b.onclick = () => share(d); pb.appendChild(b);
      }
    };
  }

  /* ── 4. 홈 화면 앱으로 실행했을 때: 하단 탭 ── */
  if (STANDALONE) {
    document.documentElement.classList.add("app");
    const sub = document.querySelector("header .sub");
    if (sub) sub.addEventListener("click", () => sub.classList.toggle("open"));
    const listCard = $("list") && $("list").closest(".card");
    const mapBox = document.querySelector(".mapbox");
    const ico = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
    const TABS = [
      ["map", "지도", ico('<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>')],
      ["list", "순위", ico('<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" stroke-width="3"/>')],
      ["near", "내 주변", ico('<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>')],
      ["want", "찜", ico('<path d="M6 3h12v18l-6-4-6 4z"/>')]
    ];
    const bar = document.createElement("nav"); bar.className = "tabbar"; bar.setAttribute("aria-label", "메뉴");
    bar.innerHTML = TABS.map(([k, t, i]) => `<button type="button" data-k="${k}" aria-current="${k === "map"}">${i}<span>${t}</span></button>`).join("");
    document.body.appendChild(bar);
    const vb = $("f-want"); let wantByTab = false;
    const scrollTo = el => { if (!el) return; const y = el.getBoundingClientRect().top + scrollY - 8; window.scrollTo({ top: Math.max(0, y), behavior: rmo() ? "auto" : "smooth" }); };
    bar.addEventListener("click", e => {
      const b = e.target.closest("button[data-k]"); if (!b) return;
      const k = b.dataset.k;
      bar.querySelectorAll("button").forEach(x => x.setAttribute("aria-current", x === b));
      if (k === "map") { closeSheet(); scrollTo(mapBox); }
      else if (k === "list") { closeSheet(); if (wantByTab && vb && vb.getAttribute("aria-pressed") === "true") vb.click(); wantByTab = false; scrollTo(listCard); }
      else if (k === "near") { scrollTo(mapBox); locate(); }
      else if (k === "want") { closeSheet(); if (vb && vb.getAttribute("aria-pressed") !== "true") { vb.click(); wantByTab = true; } scrollTo(listCard); }
    });
  }

  /* ── 5. 바로가기 주소 (?spot= / ?near=1 / ?want=1) ── */
  const P = new URLSearchParams(location.search);
  addEventListener("load", () => setTimeout(() => {
    const s = P.get("spot");
    if (s) { const d = SPOTS.find(x => x.sid === s || x.n === s); if (d) { $("map").scrollIntoView({ block: "center" }); goSpot(d); } }
    if (P.get("near") === "1") locate();
    if (P.get("want") === "1") { const vb = $("f-want"); if (vb && vb.getAttribute("aria-pressed") !== "true") vb.click(); const lc = $("list") && $("list").closest(".card"); if (lc) lc.scrollIntoView(); }
  }, 450));

  /* ── 6. 오프라인 알림 ── */
  addEventListener("offline", () => toast("인터넷이 끊겼어요. 저장된 박지 정보로 계속 볼 수 있어요(따봉·찜 동기화는 연결되면 다시 돼요).", 5000));
  addEventListener("online", () => toast("다시 연결됐어요."));
})();
