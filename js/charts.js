/* =====================================================================
   零依赖 SVG 图表渲染引擎（适配暖纸手账编辑风）
   覆盖：P2 日历热力图、P3 24h 曲线与星期×小时矩阵、P4 接话间隔与消息类型、
         P5 月度心动双轴图、P6 主题心形词云
   ===================================================================== */

(function () {
  const SVG_NS = "http://www.w3.org/2000/svg";

  const PALETTE = {
    boy: "#2F4B42",
    boyLight: "#65877B",
    girl: "#7F3B52",
    girlLight: "#B66B7F",
    accent: "#C98A5B",
    ink: "#292420",
    soft: "#665D53",
    muted: "#958B7E",
    grid: "#EAE3D7",
    hm: ["#F2ECE2", "#E7C9BE", "#D29495", "#A85B6D", "#682D46"],
  };

  const THEME_COLORS = {
    "亲密与沟通": "#D9466E",
    "生活与吃饭": "#1F9D7A",
    "见面与出行": "#E07A2F",
    "工作与学习": "#3B6FD4",
    "情绪与日常": "#9B51B6",
  };

  // 每个主题 3 档明快水彩/宝石色（共 15 色），让词云更丰富多彩又保留暖纸协调感
  const THEME_PALETTES = {
    "亲密与沟通": ["#D9466E", "#F06277", "#B83260"],
    "生活与吃饭": ["#1F9D7A", "#218C8D", "#37A169"],
    "见面与出行": ["#E07A2F", "#D9921E", "#C95D42"],
    "工作与学习": ["#3B6FD4", "#2B8EB5", "#5158BB"],
    "情绪与日常": ["#9B51B6", "#BA55A3", "#7E57C2"],
  };

  function el(tag, attrs, text) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        node.setAttribute(k, String(v));
      }
    }
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function showTip(evt, html) {
    const tip = document.getElementById("chartTooltip");
    if (!tip) return;
    tip.innerHTML = html;
    tip.hidden = false;
    const pad = 14;
    const x = Math.min(window.innerWidth - 250, Math.max(8, evt.clientX + pad));
    const y = Math.min(window.innerHeight - 90, Math.max(8, evt.clientY + pad));
    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
  }

  function hideTip() {
    const tip = document.getElementById("chartTooltip");
    if (tip) tip.hidden = true;
  }

  function colorLevel(value, maxVal) {
    if (!value || value <= 0) return 0;
    const r = value / Math.max(maxVal, 1);
    if (r < 0.16) return 1;
    if (r < 0.36) return 2;
    if (r < 0.65) return 3;
    return 4;
  }

  /* ---------------- P2: 每日日历热力图 ---------------- */
  function renderCalendarHeatmap(container, heatmap, year, boy, girl, onSelectDay) {
    container.innerHTML = "";
    const daily = heatmap.daily || {};
    const peakDate = heatmap.peak_day ? heatmap.peak_day.date : "";

    const start = new Date(`${year}-01-01T00:00:00`);
    const end = new Date(`${year}-12-31T00:00:00`);
    const values = Object.entries(daily)
      .filter(([d]) => d.startsWith(year))
      .map(([, v]) => v.total)
      .sort((a, b) => a - b);
    const p95 = values.length ? values[Math.min(values.length - 1, Math.floor(values.length * 0.96))] : 100;

    const cell = 15;
    const gap = 3.5;
    const step = cell + gap;
    const leftPad = 28;
    const topPad = 24;

    const startDow = (start.getDay() + 6) % 7; // 周一 = 0
    const totalDays = Math.round((end - start) / 86400000) + 1;
    const cols = Math.ceil((startDow + totalDays) / 7);
    const width = leftPad + cols * step + 10;
    const height = topPad + 7 * step + 10;

    const svg = el("svg", { viewBox: `0 0 ${width} ${height}`, style: `min-width: ${Math.min(width, 760)}px` });

    // 星期标签
    ["一", "", "三", "", "五", "", "日"].forEach((lbl, idx) => {
      if (!lbl) return;
      svg.appendChild(el("text", { x: 4, y: topPad + idx * step + 11.5, fill: PALETTE.muted, "font-size": 11 }, lbl));
    });

    const drawnMonths = new Set();
    for (let i = 0; i < totalDays; i++) {
      const cur = new Date(start.getTime() + i * 86400000);
      const yyyy = cur.getFullYear();
      const mm = String(cur.getMonth() + 1).padStart(2, "0");
      const dd = String(cur.getDate()).padStart(2, "0");
      const ds = `${yyyy}-${mm}-${dd}`;
      const col = Math.floor((startDow + i) / 7);
      const row = (startDow + i) % 7;
      const x = leftPad + col * step;
      const y = topPad + row * step;

      if (dd === "01" || (i === 0 && !drawnMonths.has(mm))) {
        drawnMonths.add(mm);
        svg.appendChild(el("text", { x, y: 14, fill: PALETTE.soft, "font-size": 11 }, `${parseInt(mm, 10)}月`));
      }

      const info = daily[ds];
      const total = info ? info.total : 0;
      const inRange = Boolean(info) || (ds >= Object.keys(daily).sort()[0] && ds <= Object.keys(daily).sort().slice(-1)[0]);
      const lvl = colorLevel(total, p95);
      const rect = el("rect", {
        x,
        y,
        width: cell,
        height: cell,
        rx: 2.5,
        fill: inRange ? PALETTE.hm[lvl] : "#F8F5EE",
        stroke: ds === peakDate ? "#292420" : inRange ? "rgba(120,98,72,0.08)" : "rgba(120,98,72,0.05)",
        "stroke-width": ds === peakDate ? 1.6 : 0.6,
        style: "cursor:pointer",
      });

      const tipHtml = info
        ? `<b>${ds}</b>${ds === peakDate ? " · 话痨巅峰日" : ""}<br>共 <b>${total}</b> 条消息<br>${boy.name}: ${info[boy.id] || 0} · ${girl.name}: ${info[girl.id] || 0}`
        : `<b>${ds}</b><br>${inRange ? "安静的一天（0 条）" : "不在统计区间内"}`;

      rect.addEventListener("mousemove", (e) => showTip(e, tipHtml));
      rect.addEventListener("mouseleave", hideTip);
      rect.addEventListener("click", () => onSelectDay && onSelectDay(ds, info));
      svg.appendChild(rect);
    }

    container.appendChild(svg);
  }

  /* ---------------- P3: 24小时曲线 + 星期×小时矩阵 ---------------- */
  function renderTimeDistribution(curveEl, matrixEl, timeData, boy, girl) {
    curveEl.innerHTML = "";
    matrixEl.innerHTML = "";

    const hourly = timeData.hourly || [];
    const maxH = Math.max(1, ...hourly.map((d) => d.total));
    const W = 820, H = 135, padL = 36, padR = 16, padT = 14, padB = 24;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}` });

    const defs = el("defs");
    const grad = el("linearGradient", { id: "hourGrad", x1: "0", y1: "0", x2: "0", y2: "1" });
    grad.appendChild(el("stop", { offset: "0%", "stop-color": PALETTE.girl, "stop-opacity": "0.34" }));
    grad.appendChild(el("stop", { offset: "100%", "stop-color": PALETTE.girl, "stop-opacity": "0.02" }));
    defs.appendChild(grad);
    svg.appendChild(defs);

    // 水平参考线
    [0, 0.5, 1].forEach((r) => {
      const y = padT + plotH * (1 - r);
      svg.appendChild(el("line", { x1: padL, y1: y, x2: W - padR, y2: y, stroke: PALETTE.grid, "stroke-width": 1 }));
    });

    const pts = hourly.map((d, i) => ({
      x: padL + (i / 23) * plotW,
      y: padT + plotH - (d.total / maxH) * plotH,
      d,
    }));

    // 平滑曲线路径（Catmull-Rom 转贝塞尔）
    let lineD = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = Math.min(padT + plotH, Math.max(padT, p1.y + (p2.y - p0.y) / 6));
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = Math.min(padT + plotH, Math.max(padT, p2.y - (p3.y - p1.y) / 6));
      lineD += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    const areaD = `${lineD} L ${pts[pts.length - 1].x} ${padT + plotH} L ${pts[0].x} ${padT + plotH} Z`;
    svg.appendChild(el("path", { d: areaD, fill: "url(#hourGrad)" }));
    svg.appendChild(el("path", { d: lineD, fill: "none", stroke: PALETTE.girl, "stroke-width": 2.4, "stroke-linecap": "round" }));

    pts.forEach((p, idx) => {
      if (idx % 2 === 0) {
        svg.appendChild(el("text", {
          x: p.x, y: H - 6, "text-anchor": "middle", fill: PALETTE.muted, "font-size": 10,
        }, `${String(idx).padStart(2, "0")}:00`));
      }
      const hit = el("circle", { cx: p.x, cy: p.y, r: 9, fill: "transparent", style: "cursor:pointer" });
      const dot = el("circle", { cx: p.x, cy: p.y, r: 2.8, fill: PALETTE.girl, opacity: 0.7 });
      hit.addEventListener("mousemove", (e) => {
        dot.setAttribute("r", "5");
        showTip(e, `<b>${String(idx).padStart(2, "0")}:00 — ${String((idx + 1) % 24).padStart(2, "0")}:00</b><br>总计 <b>${p.d.total}</b> 条<br>${boy.name}: ${p.d[boy.id]} · ${girl.name}: ${p.d[girl.id]}`);
      });
      hit.addEventListener("mouseleave", () => {
        dot.setAttribute("r", "2.8");
        hideTip();
      });
      svg.appendChild(dot);
      svg.appendChild(hit);
    });
    curveEl.appendChild(svg);

    // 7 × 24 热力矩阵
    const mat = timeData.weekday_hour || [];
    let maxM = 1;
    mat.forEach((row) => row.forEach((v) => { if (v > maxM) maxM = v; }));
    const mW = 820, mH = 175, mPadL = 42, mPadT = 8, mPadB = 20;
    const cw = (mW - mPadL - 12) / 24;
    const ch = (mH - mPadT - mPadB) / 7;
    const mSvg = el("svg", { viewBox: `0 0 ${mW} ${mH}` });
    const wdNames = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

    mat.forEach((row, rIdx) => {
      mSvg.appendChild(el("text", {
        x: mPadL - 8, y: mPadT + rIdx * ch + ch * 0.68, "text-anchor": "end", fill: PALETTE.soft, "font-size": 10.5,
      }, wdNames[rIdx]));
      row.forEach((val, hIdx) => {
        const lvl = colorLevel(val, maxM);
        const rect = el("rect", {
          x: mPadL + hIdx * cw + 1.5,
          y: mPadT + rIdx * ch + 1.5,
          width: cw - 3,
          height: ch - 3,
          rx: 3,
          fill: PALETTE.hm[lvl],
          style: "cursor:pointer",
        });
        rect.addEventListener("mousemove", (e) => showTip(e, `<b>${wdNames[rIdx]} ${String(hIdx).padStart(2, "0")}:00</b><br>消息数：<b>${val}</b> 条`));
        rect.addEventListener("mouseleave", hideTip);
        mSvg.appendChild(rect);
      });
    });

    for (let h = 0; h < 24; h += 2) {
      mSvg.appendChild(el("text", {
        x: mPadL + h * cw + cw / 2, y: mH - 4, "text-anchor": "middle", fill: PALETTE.muted, "font-size": 9.5,
      }, `${String(h).padStart(2, "0")}`));
    }
    matrixEl.appendChild(mSvg);
  }

  /* ---------------- P4: 接话间隔分桶 + 消息类型 5 分钟接话率 ---------------- */
  function renderReplyCharts(bucketEl, typeEl, replyData, boy, girl) {
    bucketEl.innerHTML = "";
    typeEl.innerHTML = "";

    const b2g = replyData.boy_to_girl.buckets || [];
    const g2b = replyData.girl_to_boy.buckets || [];
    const maxRate = Math.max(10, ...b2g.map((x) => x.rate), ...g2b.map((x) => x.rate)) * 1.18;

    const W = 820, H = 175, padL = 42, padR = 16, padT = 16, padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}` });

    [0, 0.33, 0.66, 1].forEach((r) => {
      const val = maxRate * r;
      const y = padT + plotH * (1 - r);
      svg.appendChild(el("line", { x1: padL, y1: y, x2: W - padR, y2: y, stroke: PALETTE.grid, "stroke-width": 1 }));
      svg.appendChild(el("text", { x: padL - 7, y: y + 4, "text-anchor": "end", fill: PALETTE.muted, "font-size": 10 }, `${val.toFixed(0)}%`));
    });

    const groupW = plotW / b2g.length;
    const barW = Math.min(26, groupW * 0.32);

    b2g.forEach((item, i) => {
      const itemG = g2b[i];
      const cx = padL + groupW * i + groupW / 2;

      const h1 = (item.rate / maxRate) * plotH;
      const r1 = el("rect", {
        x: cx - barW - 2, y: padT + plotH - h1, width: barW, height: h1, rx: 3, fill: PALETTE.boy, style: "cursor:pointer",
      });
      r1.addEventListener("mousemove", (e) => showTip(e, `<b>${boy.name} → ${girl.name}</b><br>${item.label}<br>占比 <b>${item.rate}%</b>（${item.count.toLocaleString()} 次）`));
      r1.addEventListener("mouseleave", hideTip);

      const h2 = (itemG.rate / maxRate) * plotH;
      const r2 = el("rect", {
        x: cx + 2, y: padT + plotH - h2, width: barW, height: h2, rx: 3, fill: PALETTE.girl, style: "cursor:pointer",
      });
      r2.addEventListener("mousemove", (e) => showTip(e, `<b>${girl.name} → ${boy.name}</b><br>${itemG.label}<br>占比 <b>${itemG.rate}%</b>（${itemG.count.toLocaleString()} 次）`));
      r2.addEventListener("mouseleave", hideTip);

      svg.appendChild(r1);
      svg.appendChild(r2);
      svg.appendChild(el("text", { x: cx, y: H - 10, "text-anchor": "middle", fill: PALETTE.soft, "font-size": 10.5 }, item.label));
    });
    bucketEl.appendChild(svg);

    // 消息构成 vs 5 分钟内收到回音（双栏水平条，致敬 example/163）
    const types = (replyData.message_types || []).filter((t) => t.count > 0 || t.label !== "视频");
    const tW = 820, tH = 148, rowH = 22, startY = 20;
    const tSvg = el("svg", { viewBox: `0 0 ${tW} ${tH}` });

    const leftTitleX = 76, leftBarW = 290, rightTitleX = 472, rightBarW = 300;
    tSvg.appendChild(el("text", { x: leftTitleX + leftBarW / 2, y: 12, "text-anchor": "middle", fill: PALETTE.soft, "font-size": 11, "font-weight": 600 }, "占全部消息的比例"));
    tSvg.appendChild(el("text", { x: rightTitleX + rightBarW / 2, y: 12, "text-anchor": "middle", fill: PALETTE.soft, "font-size": 11, "font-weight": 600 }, "发出后 5 分钟内收到对方消息"));

    const maxShare = Math.max(60, ...types.map((t) => t.share_rate));

    types.forEach((t, idx) => {
      const y = startY + idx * rowH;
      tSvg.appendChild(el("text", { x: leftTitleX - 10, y: y + 12, "text-anchor": "end", fill: PALETTE.ink, "font-size": 11 }, t.label));
      tSvg.appendChild(el("rect", { x: leftTitleX, y: y + 3, width: leftBarW, height: 11, rx: 3, fill: PALETTE.grid }));
      const wL = (t.share_rate / maxShare) * leftBarW;
      const bL = el("rect", { x: leftTitleX, y: y + 3, width: wL, height: 11, rx: 3, fill: PALETTE.boy, style: "cursor:pointer" });
      bL.addEventListener("mousemove", (e) => showTip(e, `<b>${t.label}</b><br>${t.count.toLocaleString()} 条（占 ${t.share_rate}%）`));
      bL.addEventListener("mouseleave", hideTip);
      tSvg.appendChild(bL);
      tSvg.appendChild(el("text", { x: leftTitleX + wL + 5, y: y + 12, fill: PALETTE.muted, "font-size": 10 }, `${t.share_rate}%`));

      tSvg.appendChild(el("text", { x: rightTitleX - 10, y: y + 12, "text-anchor": "end", fill: PALETTE.ink, "font-size": 11 }, t.label));
      tSvg.appendChild(el("rect", { x: rightTitleX, y: y + 3, width: rightBarW, height: 11, rx: 3, fill: PALETTE.grid }));
      const wR = (t.reply_5m_rate / 100) * rightBarW;
      const bR = el("rect", { x: rightTitleX, y: y + 3, width: wR, height: 11, rx: 3, fill: PALETTE.girl, style: "cursor:pointer" });
      bR.addEventListener("mousemove", (e) => showTip(e, `<b>${t.label} · 5分钟内接话率</b><br><b>${t.reply_5m_rate}%</b>`));
      bR.addEventListener("mouseleave", hideTip);
      tSvg.appendChild(bR);
      tSvg.appendChild(el("text", { x: rightTitleX + wR + 5, y: y + 12, fill: PALETTE.muted, "font-size": 10 }, `${t.reply_5m_rate}%`));
    });
    typeEl.appendChild(tSvg);
  }

  /* ---------------- P5: 月度双方积极度 + AI 情感温度曲线 ---------------- */
  function renderMonthlyCurve(container, monthly, boy, girl, activeMonth, onSelectMonth) {
    container.innerHTML = "";
    const count = monthly.length;
    const groupW = Math.max(46, Math.min(64, 780 / Math.max(count, 1)));
    const padL = 44, padR = 44, padT = 22, padB = 34;
    const W = Math.max(760, padL + padR + count * groupW);
    const H = 220;
    const plotH = H - padT - padB;

    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, style: `min-width: ${Math.min(W, 740)}px` });

    const maxMsg = Math.max(10, ...monthly.map((m) => Math.max(m[`${boy.id}_msgs`] || 0, m[`${girl.id}_msgs`] || 0))) * 1.15;

    // 参考线
    [0, 0.5, 1].forEach((r) => {
      const y = padT + plotH * (1 - r);
      svg.appendChild(el("line", { x1: padL, y1: y, x2: W - padR, y2: y, stroke: PALETTE.grid, "stroke-width": 1 }));
      svg.appendChild(el("text", { x: padL - 6, y: y + 4, "text-anchor": "end", fill: PALETTE.muted, "font-size": 10 }, Math.round(maxMsg * r)));
    });
    // 右轴情感分刻度（40 - 100）
    [40, 70, 100].forEach((score) => {
      const y = padT + plotH - ((score - 40) / 60) * plotH;
      svg.appendChild(el("text", { x: W - padR + 6, y: y + 4, fill: PALETTE.accent, "font-size": 10 }, `${score}°`));
    });

    const barW = Math.min(13, groupW * 0.28);
    const linePts = [];

    monthly.forEach((m, i) => {
      const cx = padL + i * groupW + groupW / 2;
      const isSelected = m.month === activeMonth;
      const bVal = m[`${boy.id}_msgs`] || 0;
      const gVal = m[`${girl.id}_msgs`] || 0;
      const score = Math.max(40, Math.min(100, m.sentiment_score || 80));

      if (isSelected) {
        svg.appendChild(el("rect", {
          x: cx - groupW * 0.44, y: padT - 4, width: groupW * 0.88, height: plotH + 6,
          rx: 8, fill: "#F5EAEE", opacity: 0.9,
        }));
      }

      const hB = (bVal / maxMsg) * plotH;
      const hG = (gVal / maxMsg) * plotH;
      const grp = el("g", { style: "cursor:pointer" });
      grp.appendChild(el("rect", { x: cx - barW - 1, y: padT + plotH - hB, width: barW, height: hB, rx: 2.5, fill: PALETTE.boy, opacity: isSelected ? 1 : 0.78 }));
      grp.appendChild(el("rect", { x: cx + 1, y: padT + plotH - hG, width: barW, height: hG, rx: 2.5, fill: PALETTE.girl, opacity: isSelected ? 1 : 0.78 }));

      const shortLbl = m.month.slice(2).replace("-", "/");
      grp.appendChild(el("text", {
        x: cx, y: H - 12, "text-anchor": "middle",
        fill: isSelected ? PALETTE.girl : PALETTE.soft,
        "font-size": 10, "font-weight": isSelected ? 700 : 400,
      }, shortLbl));

      grp.addEventListener("click", () => onSelectMonth(m));
      grp.addEventListener("mousemove", (e) => showTip(e, `<b>${m.month} · ${m.memory_title || ""}</b><br>${boy.name}: ${bVal} · ${girl.name}: ${gVal}<br>情感温度：<b>${score}°</b>（点击查看回忆）`));
      grp.addEventListener("mouseleave", hideTip);
      svg.appendChild(grp);

      linePts.push({ cx, y: padT + plotH - ((score - 40) / 60) * plotH, m });
    });

    // 情感温度折线
    let dStr = `M ${linePts[0].cx} ${linePts[0].y}`;
    for (let i = 1; i < linePts.length; i++) {
      const p0 = linePts[i - 1], p1 = linePts[i];
      const midX = (p0.cx + p1.cx) / 2;
      dStr += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.cx} ${p1.y}`;
    }
    svg.appendChild(el("path", { d: dStr, fill: "none", stroke: PALETTE.accent, "stroke-width": 2.4 }));

    linePts.forEach(({ cx, y, m }) => {
      const isSelected = m.month === activeMonth;
      const dot = el("circle", {
        cx, cy: y, r: isSelected ? 5.5 : 3.6,
        fill: isSelected ? PALETTE.girl : "#FCFAF5",
        stroke: isSelected ? "#fff" : PALETTE.accent,
        "stroke-width": 2,
        style: "cursor:pointer",
      });
      dot.addEventListener("click", () => onSelectMonth(m));
      svg.appendChild(dot);
    });

    container.appendChild(svg);
  }

  /* ---------------- P6: 主题配色心形词云（放大 + 多彩螺旋布局） ---------------- */
  function renderThemeWordCloud(container, words, activeTheme) {
    container.innerHTML = "";
    const W = 840, H = 400;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}` });
    const list = (words || []).slice(0, 76);
    if (!list.length) return;

    const maxC = list[0].count || 1;
    const minC = list[list.length - 1].count || 1;
    const placed = [];

    const cx = W / 2, cy = H / 2 + 4;

    function overlaps(box) {
      for (const p of placed) {
        if (box.x < p.x + p.w + 4 && box.x + box.w + 4 > p.x && box.y < p.y + p.h + 3 && box.y + box.h + 3 > p.y) {
          return true;
        }
      }
      return false;
    }

    list.forEach((item, idx) => {
      const ratio = (item.count - minC) / Math.max(1, maxC - minC);
      const fontSize = Math.round(18 + Math.pow(ratio, 0.65) * 48);
      const estW = item.word.length * fontSize * 1.02;
      const estH = fontSize * 1.12;

      let chosen = null;
      // 柔和饱满的椭圆形螺旋排布，让大词稳居视觉中心
      for (let t = 0; t < 620; t++) {
        const angle = t * 0.31 + idx * 0.48;
        const r = t * 0.85;
        const rx = r * 1.8 * Math.cos(angle);
        const ry = r * 0.96 * Math.sin(angle);
        const x = cx + rx - estW / 2;
        const y = cy + ry - estH / 2;
        if (x < 8 || y < 6 || x + estW > W - 8 || y + estH > H - 6) continue;
        const box = { x, y, w: estW, h: estH };
        if (!overlaps(box)) {
          chosen = box;
          break;
        }
      }
      if (!chosen) return;
      placed.push(chosen);

      const palette = THEME_PALETTES[item.theme] || [THEME_COLORS[item.theme] || "#5C544B"];
      const color = palette[idx % palette.length];
      const dimmed = activeTheme && activeTheme !== "ALL" && item.theme !== activeTheme;
      const tx = chosen.x + chosen.w / 2;
      const ty = chosen.y + chosen.h * 0.78;
      // 前 12 个高频核心词保持水平清晰，其余小词带轻微灵动倾角
      const tilt = idx < 12 ? 0 : ((idx % 5) - 2) * 3;
      const attrs = {
        x: tx,
        y: ty,
        "text-anchor": "middle",
        fill: color,
        "font-size": fontSize,
        "font-weight": ratio > 0.38 ? 600 : 500,
        opacity: dimmed ? 0.14 : 0.86 + ratio * 0.14,
        class: "wc-word",
      };
      if (tilt !== 0) {
        attrs.transform = `rotate(${tilt} ${tx.toFixed(1)} ${ty.toFixed(1)})`;
      }
      const node = el("text", attrs, item.word);

      node.addEventListener("mousemove", (e) => showTip(e, `<b>${item.word}</b><br>主题：${item.theme}<br>共出现 <b>${item.count.toLocaleString()}</b> 次`));
      node.addEventListener("mouseleave", hideTip);
      svg.appendChild(node);
    });

    container.appendChild(svg);
  }

  window.CHAT_CHARTS = {
    THEME_COLORS,
    renderCalendarHeatmap,
    renderTimeDistribution,
    renderReplyCharts,
    renderMonthlyCurve,
    renderThemeWordCloud,
  };
})();
