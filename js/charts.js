/* 疫苗預約 / 登記系統 — 圖表渲染（Apache ECharts） */
(function () {
  "use strict";

  var PALETTE = ["#2fd2ff", "#5b8cff", "#46e6b0", "#ffb454", "#ff6b81",
                 "#b07bff", "#36cfc9", "#ffd666", "#7cd1ff", "#f78fb3"];
  var charts = [];

  function base(extra) {
    return Object.assign({
      textStyle: { fontFamily: '"Microsoft JhengHei","Noto Sans TC",sans-serif', color: "#cfe0ff" },
      tooltip: {
        backgroundColor: "rgba(13,24,48,0.95)",
        borderColor: "rgba(86,132,209,0.4)",
        textStyle: { color: "#e8f0ff" }
      },
      grid: { left: 50, right: 24, top: 36, bottom: 40, containLabel: true }
    }, extra || {});
  }

  function mount(id, option) {
    var el = document.getElementById(id);
    if (!el) return;
    var c = echarts.init(el, null, { renderer: "canvas" });
    c.setOption(option);
    charts.push(c);
    return c;
  }

  function sortPairsDesc(map) {
    return Object.keys(map).map(function (k) { return [k, map[k]]; })
      .sort(function (a, b) { return b[1] - a[1]; });
  }

  function axisLine(color) {
    return { lineStyle: { color: "rgba(86,132,209,0.3)" } };
  }
  var splitLine = { lineStyle: { color: "rgba(86,132,209,0.12)" } };

  // 圓餅 / 圓環
  function pie(id, map, opt) {
    opt = opt || {};
    var data = Object.keys(map).map(function (k) { return { name: k, value: map[k] }; });
    mount(id, base({
      tooltip: { trigger: "item", backgroundColor: "rgba(13,24,48,0.95)", borderColor: "rgba(86,132,209,0.4)",
                 textStyle: { color: "#e8f0ff" }, formatter: "{b}<br/>{c} （{d}%）" },
      legend: { bottom: 0, textStyle: { color: "#8ea3c8" }, itemWidth: 12, itemHeight: 12 },
      color: PALETTE,
      series: [{
        type: "pie",
        radius: opt.ring ? ["45%", "70%"] : ["0%", "68%"],
        center: ["50%", "44%"],
        avoidLabelOverlap: true,
        itemStyle: { borderColor: "#0a1226", borderWidth: 2, borderRadius: 4 },
        label: { color: "#cfe0ff", formatter: "{b}\n{d}%" },
        labelLine: { lineStyle: { color: "rgba(140,163,200,0.5)" } },
        data: data
      }]
    }));
  }

  // 直條圖
  function bar(id, map, opt) {
    opt = opt || {};
    var pairs = opt.keepOrder ? Object.keys(map).map(function (k) { return [k, map[k]]; }) : sortPairsDesc(map);
    if (opt.limit) pairs = pairs.slice(0, opt.limit);
    var cats = pairs.map(function (p) { return p[0]; });
    var vals = pairs.map(function (p) { return p[1]; });
    mount(id, base({
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" },
                 backgroundColor: "rgba(13,24,48,0.95)", borderColor: "rgba(86,132,209,0.4)", textStyle: { color: "#e8f0ff" } },
      xAxis: { type: "category", data: cats, axisLine: axisLine(), axisLabel: { color: "#8ea3c8", interval: 0, rotate: opt.rotate || 0 } },
      yAxis: { type: "value", axisLine: axisLine(), splitLine: splitLine, axisLabel: { color: "#8ea3c8" } },
      series: [{
        type: "bar", data: vals, barMaxWidth: 38,
        itemStyle: {
          borderRadius: [6, 6, 0, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: opt.color || "#2fd2ff" }, { offset: 1, color: "rgba(91,140,255,0.25)" }])
        },
        label: { show: !!opt.showLabel, position: "top", color: "#cfe0ff" }
      }]
    }));
  }

  // 橫條圖
  function barH(id, map, opt) {
    opt = opt || {};
    var pairs = sortPairsDesc(map);
    if (opt.limit) pairs = pairs.slice(0, opt.limit);
    pairs.reverse();
    var cats = pairs.map(function (p) { return p[0]; });
    var vals = pairs.map(function (p) { return p[1]; });
    mount(id, base({
      grid: { left: 10, right: 40, top: 20, bottom: 20, containLabel: true },
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" },
                 backgroundColor: "rgba(13,24,48,0.95)", borderColor: "rgba(86,132,209,0.4)", textStyle: { color: "#e8f0ff" } },
      xAxis: { type: "value", axisLine: axisLine(), splitLine: splitLine, axisLabel: { color: "#8ea3c8" } },
      yAxis: { type: "category", data: cats, axisLine: axisLine(), axisLabel: { color: "#cfe0ff" } },
      series: [{
        type: "bar", data: vals, barMaxWidth: 22,
        itemStyle: {
          borderRadius: [0, 6, 6, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: "rgba(70,230,176,0.25)" }, { offset: 1, color: opt.color || "#46e6b0" }])
        },
        label: { show: true, position: "right", color: "#cfe0ff" }
      }]
    }));
  }

  // 折線圖（依時間排序）
  function line(id, map, opt) {
    opt = opt || {};
    var keys = Object.keys(map).sort();
    var vals = keys.map(function (k) { return map[k]; });
    mount(id, base({
      tooltip: { trigger: "axis", backgroundColor: "rgba(13,24,48,0.95)", borderColor: "rgba(86,132,209,0.4)", textStyle: { color: "#e8f0ff" } },
      xAxis: { type: "category", boundaryGap: false, data: keys, axisLine: axisLine(), axisLabel: { color: "#8ea3c8" } },
      yAxis: { type: "value", axisLine: axisLine(), splitLine: splitLine, axisLabel: { color: "#8ea3c8" } },
      series: [{
        type: "line", data: vals, smooth: true, symbol: "circle", symbolSize: 7,
        lineStyle: { width: 3, color: opt.color || "#2fd2ff" },
        itemStyle: { color: opt.color || "#2fd2ff", borderColor: "#0a1226", borderWidth: 2 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: (opt.area || "rgba(47,210,255,0.35)") }, { offset: 1, color: "rgba(47,210,255,0.02)" }])
        }
      }]
    }));
  }

  // 漏斗圖
  function funnel(id, dose) {
    var data = [
      { name: "首劑接種", value: dose[1] || 0 },
      { name: "第二劑接種", value: dose[2] || 0 },
      { name: "第三劑接種", value: dose[3] || 0 }
    ];
    mount(id, base({
      tooltip: { trigger: "item", backgroundColor: "rgba(13,24,48,0.95)", borderColor: "rgba(86,132,209,0.4)",
                 textStyle: { color: "#e8f0ff" }, formatter: "{b}<br/>{c} 人次" },
      legend: { bottom: 0, textStyle: { color: "#8ea3c8" } },
      color: ["#2fd2ff", "#5b8cff", "#b07bff"],
      series: [{
        type: "funnel", left: "10%", right: "10%", top: 20, bottom: 50,
        minSize: "30%", maxSize: "100%", gap: 4, sort: "descending",
        label: { color: "#fff", formatter: "{b}\n{c}" },
        itemStyle: { borderColor: "#0a1226", borderWidth: 2 },
        data: data
      }]
    }));
  }

  // 儀表盤
  function gauge(id, value, opt) {
    opt = opt || {};
    mount(id, {
      textStyle: { fontFamily: '"Microsoft JhengHei",sans-serif' },
      series: [{
        type: "gauge", startAngle: 210, endAngle: -30,
        min: 0, max: 100, radius: "92%", center: ["50%", "58%"],
        progress: { show: true, width: 16, itemStyle: { color: opt.color || "#2fd2ff" } },
        axisLine: { lineStyle: { width: 16, color: [[1, "rgba(86,132,209,0.18)"]] } },
        axisTick: { show: false },
        splitLine: { length: 12, lineStyle: { color: "rgba(140,163,200,0.4)" } },
        axisLabel: { color: "#8ea3c8", distance: 22, fontSize: 11 },
        pointer: { itemStyle: { color: opt.color || "#2fd2ff" } },
        anchor: { show: true, size: 14, itemStyle: { color: opt.color || "#2fd2ff" } },
        title: { show: true, offsetCenter: [0, "32%"], color: "#8ea3c8", fontSize: 13 },
        detail: { valueAnimation: true, formatter: "{value}%", color: "#fff", fontSize: 30, offsetCenter: [0, "-2%"] },
        data: [{ value: value, name: opt.name || "" }]
      }]
    });
  }

  // 堆疊長條（庫存餘量 vs 臨期）
  function stackedStock(id, stockMap, expMap) {
    var pairs = Object.keys(stockMap).map(function (k) { return [k, stockMap[k]]; })
      .sort(function (a, b) { return b[1] - a[1]; });
    var cats = pairs.map(function (p) { return p[0]; });
    var stock = pairs.map(function (p) { return p[1]; });
    var expiring = cats.map(function (k) { return expMap[k] || 0; });
    mount(id, base({
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" },
                 backgroundColor: "rgba(13,24,48,0.95)", borderColor: "rgba(86,132,209,0.4)", textStyle: { color: "#e8f0ff" } },
      legend: { top: 0, textStyle: { color: "#8ea3c8" }, data: ["可用庫存餘量", "臨期庫存(90天內)"] },
      grid: { left: 10, right: 24, top: 40, bottom: 70, containLabel: true },
      xAxis: { type: "category", data: cats, axisLine: axisLine(), axisLabel: { color: "#8ea3c8", interval: 0, rotate: 32 } },
      yAxis: { type: "value", axisLine: axisLine(), splitLine: splitLine, axisLabel: { color: "#8ea3c8" } },
      series: [
        { name: "可用庫存餘量", type: "bar", stack: "s", barMaxWidth: 34,
          itemStyle: { color: "#2fd2ff", borderRadius: [0, 0, 0, 0] }, data: stock.map(function (v, i) { return v - expiring[i]; }) },
        { name: "臨期庫存(90天內)", type: "bar", stack: "s", barMaxWidth: 34,
          itemStyle: { color: "#ffb454", borderRadius: [4, 4, 0, 0] }, data: expiring }
      ]
    }));
  }

  // ---- 入口 ----
  window.renderCharts = function (D, A) {
    // 總覽
    line("c-monthly-reg", A.monthlyReg, { color: "#2fd2ff", area: "rgba(47,210,255,0.35)" });
    line("c-monthly-vacc", A.monthlyVacc, { color: "#46e6b0", area: "rgba(70,230,176,0.35)" });

    // 人群
    bar("c-age", A.age, { keepOrder: true, color: "#5b8cff", showLabel: true });
    pie("c-gender", A.gender, { ring: true });
    pie("c-usertype", A.userType, { ring: false });
    barH("c-region", A.region, { color: "#36cfc9" });

    // 疫苗
    bar("c-cat", A.category, { color: "#2fd2ff", showLabel: true, rotate: 20 });
    pie("c-charge", A.charge, { ring: true });
    funnel("c-dose", A.dose);
    barH("c-topvaccine", A.topVaccine, { limit: 10, color: "#b07bff" });

    // 預約流程
    pie("c-resstatus", A.reserveStatus, { ring: true });
    pie("c-channel", A.channel, { ring: false });
    gauge("c-fulfill", A.fulfillRate, { name: "履約率", color: "#46e6b0" });
    bar("c-slot", A.slot, { keepOrder: false, color: "#ffb454", showLabel: true });

    // 點位人員
    bar("c-site", A.site, { color: "#2fd2ff", rotate: 32 });
    barH("c-staff", A.staff, { limit: 10, color: "#46e6b0" });

    // 健康
    pie("c-review", A.reviewFail, { ring: false });
    bar("c-adverse", A.adverse, { color: "#ff6b81", showLabel: true, rotate: 15 });

    // 庫存
    stackedStock("c-stock", A.siteStock, A.siteExpiring);

    // 計畫
    pie("c-planstatus", A.planStatus, { ring: true });
    gauge("c-remind", A.remindRate, { name: "提醒觸達率", color: "#5b8cff" });
  };

  // 響應式
  window.addEventListener("resize", function () {
    charts.forEach(function (c) { c.resize(); });
  });
})();
