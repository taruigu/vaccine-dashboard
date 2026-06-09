/* 疫苗預約 / 登記系統 — 統計平台主程式
   負責：資料載入、多維度彙總計算、KPI、資料表、導覽與時鐘。 */
(function () {
  "use strict";

  // ---- 資料載入：優先使用 dataset.js 注入的全域資料 ----
  function loadData() {
    return new Promise(function (resolve, reject) {
      if (window.__VACCINE_DATA__) {
        resolve(window.__VACCINE_DATA__);
        return;
      }
      // 後援：以 fetch 載入 JSON（需透過 http 伺服器）
      fetch("data/dataset.json")
        .then(function (r) { return r.json(); })
        .then(resolve)
        .catch(reject);
    });
  }

  // ---- 工具：彙總計數 ----
  function countBy(arr, keyFn) {
    var m = {};
    arr.forEach(function (it) {
      var k = keyFn(it);
      if (k === null || k === undefined || k === "") return;
      m[k] = (m[k] || 0) + 1;
    });
    return m;
  }
  function toPairs(map) {
    return Object.keys(map).map(function (k) { return { name: k, value: map[k] }; });
  }
  function maskId(id) {
    if (!id || id.length < 4) return id;
    return id.slice(0, 2) + "****" + id.slice(-2);
  }
  function maskPhone(p) {
    if (!p || p.length < 7) return p;
    return p.slice(0, 4) + "***" + p.slice(-3);
  }
  function pct(n, d) { return d ? Math.round((n / d) * 1000) / 10 : 0; }
  function fmt(n) { return (n || 0).toLocaleString("zh-Hant-TW"); }

  // ---- 主流程（待 DOM 與所有腳本就緒後再執行，確保 charts.js 已載入）----
  function start() {
    loadData().then(function (D) {
      window.DB = D; // 供 charts.js 取用
      buildIndexes(D);
      renderMeta(D);
      renderKPI(D);
      renderTables(D);
      if (window.renderCharts) window.renderCharts(D, window.AGG);
      hideLoading();
    }).catch(function (e) {
      document.getElementById("loading").innerHTML =
        '<p style="color:#ff6b81">資料載入失敗，請改以本機伺服器開啟，或確認 data/dataset.js 是否存在。</p>';
      console.error(e);
    });
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }

  function buildIndexes(D) {
    var vById = {}; D.vaccine_info.forEach(function (v) { vById[v.vaccine_id] = v; });
    var cById = {}; D.vaccine_category.forEach(function (c) { cById[c.category_id] = c; });
    var sById = {}; D.vaccination_site.forEach(function (s) { sById[s.site_id] = s; });
    var stById = {}; D.staff.forEach(function (s) { stById[s.staff_id] = s; });
    var uById = {}; D.user_base.forEach(function (u) { uById[u.user_id] = u; });
    D.idx = { vById: vById, cById: cById, sById: sById, stById: stById, uById: uById };
    computeAgg(D);
  }

  // ---- 預先彙總，供圖表使用 ----
  function computeAgg(D) {
    var idx = D.idx;
    var A = {};

    // 年齡段
    var ageBuckets = { "0-3 歲": 0, "4-18 歲": 0, "19-60 歲": 0, "60 歲以上": 0 };
    D.user_base.forEach(function (u) {
      if (u.age <= 3) ageBuckets["0-3 歲"]++;
      else if (u.age <= 18) ageBuckets["4-18 歲"]++;
      else if (u.age <= 60) ageBuckets["19-60 歲"]++;
      else ageBuckets["60 歲以上"]++;
    });
    A.age = ageBuckets;

    // 性別
    A.gender = countBy(D.user_base, function (u) { return u.gender_name; });
    // 人群類型
    A.userType = countBy(D.user_base, function (u) { return u.user_type_name; });

    // 縣市建檔
    A.region = countBy(D.user_base, function (u) { return u.city; });

    // 每月新增建檔
    A.monthlyReg = countBy(D.user_base, function (u) { return u.register_time.slice(0, 7); });
    // 每月接種
    A.monthlyVacc = countBy(D.vaccination_record, function (r) { return r.actual_vacc_time.slice(0, 7); });

    // 疫苗分類接種人次
    var catCount = {};
    D.vaccination_record.forEach(function (r) {
      var v = idx.vById[r.vaccine_id]; if (!v) return;
      var c = idx.cById[v.category_id]; if (!c) return;
      catCount[c.category_name] = (catCount[c.category_name] || 0) + 1;
    });
    A.category = catCount;

    // 收費類型占比（依接種紀錄對應疫苗）
    var chargeMap = { 0: "免費疫苗", 1: "自費疫苗", 2: "部分補貼" };
    var chargeCount = {};
    D.vaccination_record.forEach(function (r) {
      var v = idx.vById[r.vaccine_id]; if (!v) return;
      var name = chargeMap[v.charge_type];
      chargeCount[name] = (chargeCount[name] || 0) + 1;
    });
    A.charge = chargeCount;

    // 劑次完成漏斗
    var dose = { 1: 0, 2: 0, 3: 0 };
    D.vaccination_record.forEach(function (r) {
      if (r.dose_num >= 1) dose[1]++;
      if (r.dose_num >= 2) dose[2]++;
      if (r.dose_num >= 3) dose[3]++;
    });
    A.dose = dose;

    // 單一疫苗 Top
    var vCount = {};
    D.vaccination_record.forEach(function (r) {
      var v = idx.vById[r.vaccine_id]; if (!v) return;
      vCount[v.vaccine_short || v.vaccine_name] = (vCount[v.vaccine_short || v.vaccine_name] || 0) + 1;
    });
    A.topVaccine = vCount;

    // 預約狀態 / 渠道 / 時段
    A.reserveStatus = countBy(D.vaccine_reservation, function (r) { return r.reserve_status_name; });
    A.channel = countBy(D.vaccine_reservation, function (r) { return r.reserve_channel_name; });
    A.slot = countBy(D.vaccine_reservation, function (r) { return r.reserve_time_slot; });

    // 履約率：已完成 /（已完成 + 取消 + 逾期）
    var done = 0, total = 0;
    D.vaccine_reservation.forEach(function (r) {
      if (r.reserve_status === 1) { done++; total++; }
      else if (r.reserve_status === 2 || r.reserve_status === 3) { total++; }
    });
    A.fulfillRate = pct(done, total);

    // 各點位接種人次
    var siteCount = {};
    D.vaccination_record.forEach(function (r) {
      var s = idx.sById[r.site_id]; if (!s) return;
      siteCount[s.site_name] = (siteCount[s.site_name] || 0) + 1;
    });
    A.site = siteCount;

    // 工作人員工作量
    var staffCount = {};
    D.vaccination_record.forEach(function (r) {
      if (!r.vacc_staff) return;
      var st = idx.stById[r.vacc_staff]; if (!st) return;
      var label = st.real_name + "（" + st.job_type_name + "）";
      staffCount[label] = (staffCount[label] || 0) + 1;
    });
    A.staff = staffCount;

    // 預檢不符合原因
    A.reviewFail = countBy(D.review_fail_log || [], function (x) { return x; });

    // 不良反應類型
    var adv = {};
    D.vaccination_record.forEach(function (r) {
      if (r.adverse_reaction) adv[r.adverse_reaction] = (adv[r.adverse_reaction] || 0) + 1;
    });
    A.adverse = adv;

    // 庫存：各點位餘量 + 臨期
    var now = new Date(D.meta.generated_at.replace(/-/g, "/"));
    var siteStock = {}, siteExpiring = {};
    D.vaccine_stock.forEach(function (s) {
      var site = idx.sById[s.site_id]; if (!site) return;
      siteStock[site.site_name] = (siteStock[site.site_name] || 0) + s.stock_num;
      var exp = new Date(s.expire_time.replace(/-/g, "/"));
      var days = (exp - now) / 86400000;
      if (days <= 90) siteExpiring[site.site_name] = (siteExpiring[site.site_name] || 0) + s.stock_num;
    });
    A.siteStock = siteStock;
    A.siteExpiring = siteExpiring;

    // 計畫狀態 / 提醒
    A.planStatus = countBy(D.user_vaccine_plan, function (p) { return p.plan_status_name; });
    var remind = 0;
    D.user_vaccine_plan.forEach(function (p) { if (p.remind_flag === 1) remind++; });
    A.remindRate = pct(remind, D.user_vaccine_plan.length);

    window.AGG = A;
  }

  // ---- KPI ----
  function renderKPI(D) {
    var A = window.AGG;
    var totalUser = D.user_base.length;
    var totalReserve = D.vaccine_reservation.length;
    var totalVacc = D.vaccination_record.length;

    // 全程接種完成率：以使用者是否完成其所接種疫苗全部劑次估算
    var maxDoseByUserVac = {};
    D.vaccination_record.forEach(function (r) {
      var key = r.user_id + "_" + r.vaccine_id;
      maxDoseByUserVac[key] = Math.max(maxDoseByUserVac[key] || 0, r.dose_num);
    });
    var finished = 0, totalSeries = 0;
    Object.keys(maxDoseByUserVac).forEach(function (key) {
      var vid = parseInt(key.split("_")[1], 10);
      var v = D.idx.vById[vid]; if (!v) return;
      totalSeries++;
      if (maxDoseByUserVac[key] >= v.total_dose) finished++;
    });
    var fullRate = pct(finished, totalSeries);

    // 不良反應發生率
    var advCount = 0;
    D.vaccination_record.forEach(function (r) { if (r.adverse_reaction) advCount++; });
    var advRate = pct(advCount, totalVacc);

    var kpis = [
      { label: "總建檔人數", value: fmt(totalUser), unit: "人", sub: "user_base 主檔" },
      { label: "總預約數", value: fmt(totalReserve), unit: "筆", sub: "含線上 / 線下 / 電話" },
      { label: "總接種人次", value: fmt(totalVacc), unit: "人次", sub: "vaccination_record" },
      { label: "全程接種完成率", value: fullRate, unit: "%", sub: "完成全部劑次比例" },
      { label: "預約履約率", value: A.fulfillRate, unit: "%", sub: "到場接種比例" },
      { label: "不良反應發生率", value: advRate, unit: "%", sub: "通報 / 接種人次" },
    ];
    var html = kpis.map(function (k) {
      return '<div class="kpi"><div class="kpi-label">' + k.label + '</div>' +
        '<div class="kpi-value">' + k.value + '<span class="kpi-unit">' + k.unit + '</span></div>' +
        '<div class="kpi-sub">' + k.sub + '</div></div>';
    }).join("");
    document.getElementById("kpi-grid").innerHTML = html;
  }

  // ---- 資料明細表 ----
  function renderTables(D) {
    var idx = D.idx;
    var chargeMap = { 0: "免費", 1: "自費", 2: "部分補貼" };
    var chargeCls = { 0: "tag-free", 1: "tag-self", 2: "tag-sub" };

    // 疫苗資訊
    var vh = "<thead><tr><th>ID</th><th>疫苗全稱</th><th>簡稱</th><th>分類</th><th>規格</th><th>廠商</th><th>總劑次</th><th>適用人群</th><th>單價(元)</th><th>收費</th></tr></thead><tbody>";
    D.vaccine_info.forEach(function (v) {
      var c = idx.cById[v.category_id];
      vh += "<tr><td>" + v.vaccine_id + "</td><td>" + v.vaccine_name + "</td><td>" + (v.vaccine_short || "—") +
        "</td><td>" + (c ? c.category_name : "—") + "</td><td>" + v.spec + "</td><td>" + v.manufacturer +
        "</td><td>" + v.total_dose + "</td><td>" + v.crowd + "</td><td>" + fmt(v.price) +
        "</td><td><span class='tag " + chargeCls[v.charge_type] + "'>" + chargeMap[v.charge_type] + "</span></td></tr>";
    });
    vh += "</tbody>";
    document.getElementById("t-vaccine").innerHTML = vh;

    // 接種點位
    var sh = "<thead><tr><th>ID</th><th>點位名稱</th><th>縣市</th><th>行政區</th><th>地址</th><th>聯絡電話</th><th>每日名額</th><th>營業時間</th></tr></thead><tbody>";
    D.vaccination_site.forEach(function (s) {
      sh += "<tr><td>" + s.site_id + "</td><td>" + s.site_name + "</td><td>" + s.city + "</td><td>" + s.district +
        "</td><td>" + s.address + "</td><td>" + s.contact_phone + "</td><td>" + fmt(s.max_daily) +
        "</td><td>" + s.business_hours + "</td></tr>";
    });
    sh += "</tbody>";
    document.getElementById("t-site").innerHTML = sh;

    // 使用者範例（前 60 筆，脫敏）
    var uh = "<thead><tr><th>ID</th><th>姓名</th><th>性別</th><th>年齡</th><th>身分證</th><th>手機</th><th>人群類型</th><th>常住地</th><th>建檔時間</th></tr></thead><tbody>";
    D.user_base.slice(0, 60).forEach(function (u) {
      uh += "<tr><td>" + u.user_id + "</td><td>" + u.real_name + "</td><td>" + u.gender_name + "</td><td>" + u.age +
        "</td><td>" + maskId(u.id_card) + "</td><td>" + maskPhone(u.phone) + "</td><td>" + u.user_type_name +
        "</td><td>" + u.city + u.district + "</td><td>" + u.register_time.slice(0, 10) + "</td></tr>";
    });
    uh += "</tbody>";
    document.getElementById("t-user").innerHTML = uh;

    // 庫存預警清單
    var now = new Date(D.meta.generated_at.replace(/-/g, "/"));
    var warnRows = [];
    D.vaccine_stock.forEach(function (s) {
      var exp = new Date(s.expire_time.replace(/-/g, "/"));
      var days = Math.round((exp - now) / 86400000);
      var lowStock = s.stock_num <= s.warning_num;
      var expiring = days <= 90;
      if (lowStock || expiring) {
        var site = idx.sById[s.site_id];
        var v = idx.vById[s.vaccine_id];
        warnRows.push({
          site: site ? site.site_name : "—",
          vac: v ? (v.vaccine_short || v.vaccine_name) : "—",
          batch: s.batch_no, stock: s.stock_num, warn: s.warning_num,
          expire: s.expire_time, days: days, low: lowStock, expiring: expiring
        });
      }
    });
    warnRows.sort(function (a, b) { return a.days - b.days; });
    var wh = "<thead><tr><th>接種點位</th><th>疫苗</th><th>批次號</th><th>餘量</th><th>預警閾值</th><th>到期日</th><th>剩餘天數</th><th>狀態</th></tr></thead><tbody>";
    warnRows.slice(0, 80).forEach(function (r) {
      var status = [];
      if (r.low) status.push("<span class='tag tag-warn'>庫存不足</span>");
      if (r.days < 0) status.push("<span class='tag tag-warn'>已過期</span>");
      else if (r.expiring) status.push("<span class='tag tag-self'>臨期</span>");
      wh += "<tr><td>" + r.site + "</td><td>" + r.vac + "</td><td>" + r.batch + "</td><td>" + fmt(r.stock) +
        "</td><td>" + r.warn + "</td><td>" + r.expire + "</td><td>" + r.days + " 天</td><td>" + status.join(" ") + "</td></tr>";
    });
    wh += "</tbody>";
    document.getElementById("t-stock-warn").innerHTML = wh;
  }

  function renderMeta(D) {
    document.getElementById("gen-time").textContent = "產生時間：" + (D.meta ? D.meta.generated_at.slice(0, 10) : "—");
  }

  function hideLoading() {
    var l = document.getElementById("loading");
    l.classList.add("hide");
    setTimeout(function () { l.style.display = "none"; }, 400);
  }

  // ---- 導覽捲動高亮 ----
  var navItems = Array.prototype.slice.call(document.querySelectorAll(".nav-item"));
  navItems.forEach(function (item) {
    item.addEventListener("click", function (e) {
      e.preventDefault();
      var el = document.getElementById(item.dataset.target);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    });
  });
  var sections = navItems.map(function (i) { return document.getElementById(i.dataset.target); });
  window.addEventListener("scroll", function () {
    var pos = window.scrollY + 140;
    var current = sections[0];
    sections.forEach(function (s) { if (s && s.offsetTop <= pos) current = s; });
    navItems.forEach(function (i) { i.classList.toggle("active", i.dataset.target === current.id); });
  }, { passive: true });

  // ---- 時鐘 ----
  function tick() {
    var d = new Date();
    var p = function (n) { return n < 10 ? "0" + n : "" + n; };
    document.getElementById("clock").textContent = p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
    var week = ["日", "一", "二", "三", "四", "五", "六"][d.getDay()];
    document.getElementById("date").textContent =
      d.getFullYear() + " 年 " + (d.getMonth() + 1) + " 月 " + d.getDate() + " 日　星期" + week;
  }
  tick(); setInterval(tick, 1000);
})();
