/* =====================================================================
   瑞瑞 × 果果 · 9 页滑动式交互图册主逻辑
   ===================================================================== */

(function () {
  function $(id) { return document.getElementById(id); }
  function fmt(n) { return Number(n || 0).toLocaleString("zh-CN"); }
  function fmtDateDot(ds) { return ds ? ds.replaceAll("-", ".") : ""; }

  let initialized = false;

  function initReport(DATA, isEncryptedMode, storageKey) {
    if (initialized) return;
    initialized = true;

    const { meta, stats, ai, copywriting } = DATA;
    const boy = meta.boy;
    const girl = meta.girl;
    const C = window.CHAT_CHARTS;

    const relockBtn = $("btnRelock");
    if (relockBtn && isEncryptedMode) {
      relockBtn.hidden = false;
      relockBtn.addEventListener("click", () => {
        try { sessionStorage.removeItem(storageKey); } catch (_e) {}
        window.location.reload();
      });
    }

  /* ---------------- 通用眉标 ---------------- */
  document.title = meta.report_title || `${boy.name} × ${girl.name} · 两个人的聊天图册`;
  const rangeLabel = `${fmtDateDot(stats.overview.start_date)} — ${fmtDateDot(stats.overview.end_date)}`;
  document.querySelectorAll('[data-bind="pairNames"]').forEach((el) => {
    el.textContent = `${boy.name} × ${girl.name}`;
  });
  document.querySelectorAll('[data-bind="mastheadRight"]').forEach((el) => {
    el.textContent = `${copywriting.masthead_label}  /  ${rangeLabel}`;
  });

  /* ---------------- P1 封面 ---------------- */
  const ov = stats.overview;
  const bp = ov.by_person[boy.id];
  const gp = ov.by_person[girl.id];
  $("p1Kicker").textContent = copywriting.p1_cover.kicker;
  $("p1Title").textContent = copywriting.p1_cover.title;
  $("p1Subtitle").textContent = copywriting.p1_cover.subtitle;
  $("p1DateRange").textContent = rangeLabel;
  $("p1SpanDays").textContent = `相识共 ${fmt(ov.span_days)} 天`;
  $("p1TotalMsgs").textContent = `${fmt(ov.total_messages)} 条`;
  $("p1DailyAvg").textContent = `平均每天 ${ov.daily_avg_msgs} 条`;
  $("p1TotalChars").textContent = `${(ov.total_chars / 10000).toFixed(1)} 万字`;
  $("p1Novels").textContent = `约合 ${ov.novel_count} 本长篇小说`;
  $("p1ChattedDays").textContent = `${fmt(ov.chatted_days)} 天`;
  $("p1MediaSummary").textContent = `图 ${fmt(ov.by_type.image || 0)} · 音 ${fmt(ov.by_type.voice || 0)} · 表情 ${fmt(ov.by_type.sticker || 0)}`;

  $("p1BoyLabel").textContent = boy.name;
  $("p1GirlLabel").textContent = girl.name;
  $("p1BoyPct").textContent = `${bp.msg_ratio}%`;
  $("p1GirlPct").textContent = `${gp.msg_ratio}%`;
  $("p1BoyBar").style.width = `${bp.msg_ratio}%`;
  $("p1GirlBar").style.width = `${gp.msg_ratio}%`;
  $("p1RatioDetail").textContent = `${boy.name}发了 ${fmt(bp.msgs)} 条（${fmt(bp.chars)} 字） · ${girl.name}发了 ${fmt(gp.msgs)} 条（${fmt(gp.chars)} 字）`;
  $("p1Quote").textContent = `“${copywriting.p1_cover.quote}”`;

  /* ---------------- P2 日历热力图 ---------------- */
  const hm = stats.heatmap;
  $("p2Title").textContent = copywriting.p2_heatmap.title;
  $("p2Subtitle").textContent = copywriting.p2_heatmap.subtitle;
  $("p2PeakDay").textContent = fmtDateDot(hm.peak_day.date);
  $("p2PeakDayCount").textContent = `当天共聊了 ${fmt(hm.peak_day.total)} 条消息`;
  $("p2Streak").textContent = `${fmt(hm.longest_streak.days)} 天`;
  $("p2StreakRange").textContent = `${fmtDateDot(hm.longest_streak.start)} — ${fmtDateDot(hm.longest_streak.end)}`;
  $("p2PeakMonth").textContent = hm.peak_month.month;
  $("p2PeakMonthCount").textContent = `共 ${fmt(hm.peak_month.total)} 条 · 日均 ${hm.peak_month.daily_avg} 条`;
  $("p2PeakStory").textContent = ai.peak_day_story || copywriting.p2_heatmap.highlight_note;
  const peakWords = hm.peak_day.top_words || [];
  if (peakWords.length) {
    $("p2PeakWords").innerHTML = peakWords.map((w) => `<span class="pk-tag">${w}</span>`).join("");
  }

  const yearTabs = $("p2YearTabs");
  let activeYear = hm.years[hm.years.length - 1];
  function drawHeatmapYear(y) {
    activeYear = y;
    yearTabs.querySelectorAll(".year-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.year === y);
    });
    let yDays = 0;
    let yTotal = 0;
    Object.entries(hm.daily || {}).forEach(([ds, info]) => {
      if (ds.startsWith(y) && info && info.total > 0) {
        yDays += 1;
        yTotal += info.total;
      }
    });
    $("p2YearHeading").textContent = `${y} 年聊天日历`;
    $("p2YearStat").textContent = `当年聊了 ${fmt(yDays)} 天 · 共 ${fmt(yTotal)} 条消息`;
    C.renderCalendarHeatmap($("p2Heatmap"), hm, y, boy, girl, (ds, info) => {
      $("p2SelectedDay").textContent = info
        ? `${ds}：共 ${info.total} 条（${boy.name} ${info[boy.id] || 0} / ${girl.name} ${info[girl.id] || 0}）`
        : `${ds}：这一天没有聊天记录`;
    });
  }
  hm.years.forEach((y) => {
    const btn = document.createElement("button");
    btn.className = "year-tab";
    btn.dataset.year = y;
    btn.textContent = `${y} 年`;
    btn.addEventListener("click", () => drawHeatmapYear(y));
    yearTabs.appendChild(btn);
  });
  drawHeatmapYear(activeYear);

  /* ---------------- P3 时段分析 ---------------- */
  const ta = stats.time_analysis;
  $("p3Title").textContent = copywriting.p3_time.title;
  $("p3Subtitle").textContent = copywriting.p3_time.subtitle;
  $("p3PersonaPrefix").textContent = copywriting.p3_time.persona_prefix;
  $("p3Persona").textContent = ta.clock_persona;
  $("p3PeakWindow").textContent = `最爱聊天时段 ${ta.peak_window}`;

  C.renderTimeDistribution($("p3HourlyCurve"), $("p3WeekMatrix"), ta, boy, girl);

  if (ta.latest_goodnight) {
    $("p3GnTime").textContent = ta.latest_goodnight.time;
    $("p3GnDate").textContent = `${fmtDateDot(ta.latest_goodnight.date)} · ${ta.latest_goodnight.sender_name}`;
    $("p3GnQuote").textContent = `“${ta.latest_goodnight.content}”`;
  } else {
    $("p3GnTime").textContent = "23:59";
    $("p3GnQuote").textContent = "每晚都把晚安按时留在对话框里";
  }
  $("p3GnNote").textContent = copywriting.p3_time.late_night_note;

  /* ---------------- P4 回复速度 ---------------- */
  const rs = stats.reply_speed;
  $("p4Title").textContent = copywriting.p4_reply.title;
  $("p4Subtitle").textContent = copywriting.p4_reply.subtitle;
  $("p4LegendBoy").textContent = `${boy.name} → ${girl.name}`;
  $("p4LegendGirl").textContent = `${girl.name} → ${boy.name}`;
  $("p4BoyWho").textContent = `${boy.name}接${girl.name}的话`;
  $("p4Boy5m").textContent = `${rs.boy_to_girl.within_5min_rate}%`;
  $("p4BoyMeta").textContent = `5 分钟内接话 · 中位 ${rs.boy_to_girl.median_seconds} 秒`;
  $("p4GirlWho").textContent = `${girl.name}接${boy.name}的话`;
  $("p4Girl5m").textContent = `${rs.girl_to_boy.within_5min_rate}%`;
  $("p4GirlMeta").textContent = `5 分钟内接话 · 中位 ${rs.girl_to_boy.median_seconds} 秒`;
  $("p4Quote").textContent = copywriting.p4_reply.quote;

  C.renderReplyCharts($("p4BucketChart"), $("p4TypeChart"), rs, boy, girl);

  /* ---------------- P5 月度心动曲线 ---------------- */
  const monthly = stats.monthly || [];
  $("p5Title").textContent = copywriting.p5_monthly.title;
  $("p5Subtitle").textContent = copywriting.p5_monthly.subtitle;

  // 默认选中情感温度最高的月份
  let bestMonth = monthly[0];
  monthly.forEach((m) => {
    if (m && (m.sentiment_score || 0) > (bestMonth.sentiment_score || 0)) bestMonth = m;
  });

  function selectMonth(m) {
    $("p5MemMonth").textContent = m.month;
    $("p5MemMood").textContent = m.mood_tag || "温柔相伴";
    $("p5MemScore").textContent = `情感温度 ${m.sentiment_score}°`;
    $("p5MemTitle").textContent = m.memory_title || m.month;
    $("p5MemSummary").textContent = m.memory_summary || "";
    $("p5MemInit").textContent = `本月主动开话题：${boy.name} ${m[`${boy.id}_initiations`] || 0} 次 · ${girl.name} ${m[`${girl.id}_initiations`] || 0} 次`;
    $("p5MemQuote").textContent = m.sweet_quote ? `“${m.sweet_quote}”` : "";
    C.renderMonthlyCurve($("p5MonthlyChart"), monthly, boy, girl, m.month, selectMonth);
  }
  if (bestMonth) selectMonth(bestMonth);

  /* ---------------- P6 主题词云 ---------------- */
  const wc = stats.word_cloud;
  $("p6Title").textContent = copywriting.p6_wordcloud.title;
  $("p6Subtitle").textContent = copywriting.p6_wordcloud.subtitle;
  $("p6LaughTotal").textContent = fmt(wc.laughs.total);
  $("p6LaughSplit").textContent = `${boy.name} ${fmt(wc.laughs[boy.id])} 次 · ${girl.name} ${fmt(wc.laughs[girl.id])} 次`;
  $("p6LaughCaption").textContent = copywriting.p6_wordcloud.laugh_caption;

  const filterWrap = $("p6ThemeFilters");
  const themes = ["ALL", ...Object.keys(C.THEME_COLORS)];
  let activeTheme = "ALL";
  function applyTheme(theme) {
    activeTheme = theme;
    filterWrap.querySelectorAll(".theme-chip").forEach((c) => {
      c.classList.toggle("active", c.dataset.theme === theme);
    });
    C.renderThemeWordCloud($("p6WordCloud"), wc.words, activeTheme);
  }
  themes.forEach((th) => {
    const btn = document.createElement("button");
    btn.className = "theme-chip";
    btn.dataset.theme = th;
    if (th === "ALL") {
      btn.textContent = "全部主题";
    } else {
      btn.innerHTML = `<i class="theme-dot" style="background:${C.THEME_COLORS[th]}"></i>${th}`;
    }
    btn.addEventListener("click", () => applyTheme(th));
    filterWrap.appendChild(btn);
  });
  applyTheme("ALL");

  /* ---------------- P7 口头禅 Top 10 PK ---------------- */
  $("p7Title").textContent = copywriting.p7_catchphrases.title;
  $("p7Subtitle").textContent = copywriting.p7_catchphrases.subtitle;
  $("p7BoyName").textContent = `${boy.name} · TOP 10`;
  $("p7GirlName").textContent = `${girl.name} · TOP 10`;
  $("p7BoyDesc").textContent = copywriting.p7_catchphrases.boy_desc;
  $("p7GirlDesc").textContent = copywriting.p7_catchphrases.girl_desc;

  function renderPkList(el, items) {
    el.innerHTML = "";
    const maxCnt = Math.max(1, ...items.map((x) => x.count));
    items.forEach((it, idx) => {
      const li = document.createElement("li");
      li.className = "pk-item";
      const pct = Math.max(10, Math.round((it.count / maxCnt) * 100));
      li.innerHTML = `
        <span class="pk-rank${idx < 3 ? " is-top" : ""}">${String(idx + 1).padStart(2, "0")}</span>
        <span class="pk-word" title="${it.word}">${it.word}</span>
        <span class="pk-track"><span class="pk-fill" style="width:${pct}%"></span></span>
        <span class="pk-meta">${fmt(it.count)} 次</span>
      `;
      el.appendChild(li);
    });
  }
  const boyTop = stats.catchphrases[boy.id] || [];
  const girlTop = stats.catchphrases[girl.id] || [];
  renderPkList($("p7BoyList"), boyTop);
  renderPkList($("p7GirlList"), girlTop);
  if (boyTop.length && girlTop.length) {
    $("p7Summary").innerHTML = `
      <div class="pk-sum-pair">
        <span class="pk-sum-boy">${boy.name}头号口头禅「<b>${boyTop[0].word}</b>」${fmt(boyTop[0].count)} 次</span>
        <span class="pk-sum-x">×</span>
        <span class="pk-sum-girl">${girl.name}头号口头禅「<b>${girlTop[0].word}</b>」${fmt(girlTop[0].count)} 次</span>
      </div>
      <div class="pk-sum-note">不需要看头像，光是这两个词一出现，就知道是对方的声音。</div>
    `;
  }

  /* ---------------- P8 爱意与仪式感计数器 ---------------- */
  const rituals = stats.rituals;
  $("p8Title").textContent = copywriting.p8_rituals.title;
  $("p8Subtitle").textContent = copywriting.p8_rituals.subtitle;
  $("p8BubblesCaption").textContent = copywriting.p8_rituals.bubbles_caption;

  const stampGrid = $("p8StampGrid");
  (rituals.keywords || []).forEach((kw) => {
    const card = document.createElement("div");
    card.className = "stamp-card";
    card.innerHTML = `
      <div class="stamp-label"><span>${kw.label}</span><span class="stamp-postmark">LOVE</span></div>
      <div class="stamp-total">${fmt(kw.total)}<span>次</span></div>
      <div class="stamp-split">${boy.name} ${fmt(kw[boy.id] || 0)} · ${girl.name} ${fmt(kw[girl.id] || 0)}</div>
    `;
    stampGrid.appendChild(card);
  });

  $("p8ExtrasBar").innerHTML = `
    <div class="extra-pill"><span>动画表情包</span><strong>${fmt(rituals.stickers)} 个</strong></div>
    <div class="extra-pill"><span>语音消息</span><strong>${fmt(rituals.voice_count)} 条</strong></div>
    <div class="extra-pill"><span>音视频通话</span><strong>${fmt(rituals.voip_count || 0)} 次</strong></div>
    <div class="extra-pill"><span>互相拍一拍</span><strong>${fmt(rituals.pats)} 次</strong></div>
    <div class="extra-pill"><span>悄悄撤回</span><strong>${fmt(rituals.recalls)} 次</strong></div>
  `;

  function renderBubbles(el, items, cls, name) {
    el.innerHTML = "";
    (items || []).forEach((b) => {
      const div = document.createElement("div");
      div.className = `wx-bubble ${cls}`;
      div.innerHTML = `${b.content}<span class="wx-meta">${name} · ${b.date} ${b.time}</span>`;
      el.appendChild(div);
    });
  }
  renderBubbles($("p8GirlBubbles"), rituals.sample_bubbles[girl.id], "girl", girl.name);
  renderBubbles($("p8BoyBubbles"), rituals.sample_bubbles[boy.id], "boy", boy.name);

  /* ---------------- P9 封底 ---------------- */
  $("p9Title").textContent = copywriting.p9_ending.title;
  $("p9Subtitle").textContent = copywriting.p9_ending.subtitle;
  $("p9Letter").textContent = copywriting.p9_ending.letter;
  $("p9Signature").textContent = copywriting.p9_ending.signature;

  const missKw = (rituals.keywords || []).find((k) => k.key === "miss_you");
  const gnKw = (rituals.keywords || []).find((k) => k.key === "goodnight");
  $("p9Milestones").innerHTML = `
    <span class="ms-chip">相识<strong>${fmt(ov.span_days)}</strong>天</span>
    <span class="ms-chip">累计<strong>${fmt(ov.total_messages)}</strong>条消息</span>
    <span class="ms-chip">说过<strong>${fmt(missKw ? missKw.total : 0)}</strong>次想你</span>
    <span class="ms-chip">道过<strong>${fmt(gnKw ? gnKw.total : 0)}</strong>次晚安</span>
  `;

  $("btnBackTop").addEventListener("click", () => {
    $("p1").scrollIntoView({ behavior: "smooth" });
  });

  /* ---------------- 翻页进度圆点、键盘与滚动入场 ---------------- */
  const deck = $("deck");
  const slides = Array.from(document.querySelectorAll(".slide"));
  const dotsWrap = $("pageDots");

  slides.forEach((s, idx) => {
    const d = document.createElement("button");
    d.className = "page-dot" + (idx === 0 ? " active" : "");
    d.ariaLabel = `第 ${idx + 1} 页`;
    d.addEventListener("click", () => s.scrollIntoView({ behavior: "smooth" }));
    dotsWrap.appendChild(d);
  });
  const dots = Array.from(dotsWrap.querySelectorAll(".page-dot"));

  document.querySelectorAll(".scroll-hint").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetIdx = Number(btn.dataset.next);
      if (slides[targetIdx]) slides[targetIdx].scrollIntoView({ behavior: "smooth" });
    });
  });

  let currentIdx = 0;
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          if (entry.intersectionRatio > 0.5) {
            currentIdx = Number(entry.target.dataset.index);
            dots.forEach((d, i) => d.classList.toggle("active", i === currentIdx));
          }
        }
      });
    },
    { root: deck, threshold: [0.25, 0.55] }
  );
  slides.forEach((s) => io.observe(s));
  slides[0].classList.add("is-visible");

  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "PageDown") {
      const next = Math.min(slides.length - 1, currentIdx + 1);
      if (next !== currentIdx) {
        e.preventDefault();
        slides[next].scrollIntoView({ behavior: "smooth" });
      }
    } else if (e.key === "ArrowUp" || e.key === "PageUp") {
      const prev = Math.max(0, currentIdx - 1);
      if (prev !== currentIdx) {
        e.preventDefault();
        slides[prev].scrollIntoView({ behavior: "smooth" });
      }
    }
  });
  }

  /* ---------------- 启动入口：明文直开 or 纪念日暗号解密 ---------------- */
  if (window.CHAT_REPORT_DATA) {
    initReport(window.CHAT_REPORT_DATA, false, "");
    return;
  }

  const encPayload = window.CHAT_REPORT_ENCRYPTED;
  if (!encPayload) {
    document.body.innerHTML = "<p style='padding:40px;text-align:center'>未找到数据包 web/data/report_data.js，请先运行 python scripts/build_report.py</p>";
    return;
  }

  const meta = encPayload.meta || {};
  const storageKey = `chat_report_key_${String(encPayload.salt || "").slice(0, 12)}`;
  const overlay = $("lockOverlay");
  const card = $("envelopeCard");
  const form = $("lockForm");
  const input = $("lockInput");
  const toggleBtn = $("lockToggle");
  const submitBtn = $("lockSubmit");
  const errEl = $("lockError");

  if (meta.pair) $("lockPair").textContent = meta.pair;
  if (meta.monogram) $("lockMonogram").textContent = meta.monogram;
  if (meta.title) $("lockTitle").textContent = meta.title;
  if (meta.subtitle) $("lockSubtitle").textContent = meta.subtitle;
  if (meta.hint) $("lockHint").textContent = meta.hint;

  document.body.classList.add("is-locked");
  overlay.hidden = false;

  toggleBtn.addEventListener("click", () => {
    const isPwd = input.type === "password";
    input.type = isPwd ? "text" : "password";
    toggleBtn.textContent = isPwd ? "隐藏" : "显示";
    input.focus();
  });

  function reveal(decryptedData, passcode) {
    try { sessionStorage.setItem(storageKey, passcode); } catch (_e) {}
    initReport(decryptedData, true, storageKey);
    document.body.classList.remove("is-locked");
    overlay.classList.add("is-unlocked");
    setTimeout(() => { overlay.hidden = true; }, 480);
  }

  function showLockError(msg) {
    errEl.textContent = msg;
    card.classList.remove("shake");
    void card.offsetWidth;
    card.classList.add("shake");
  }

  async function tryUnlock(code, silent) {
    errEl.textContent = "";
    submitBtn.disabled = true;
    submitBtn.textContent = "正在拆封...";
    try {
      const data = await window.CHAT_CRYPTO.decryptPayload(encPayload, code);
      reveal(data, code);
    } catch (err) {
      if (err && err.code === "ERR_INSECURE_CONTEXT") {
        showLockError(err.message);
      } else if (!silent) {
        showLockError(err && err.code === "ERR_EMPTY" ? err.message : "暗号好像不对呢，再想一想那个特别的日子？");
        input.select();
      } else {
        try { sessionStorage.removeItem(storageKey); } catch (_e) {}
      }
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "拆开这封信";
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    tryUnlock(input.value, false);
  });

  let cachedCode = "";
  try { cachedCode = sessionStorage.getItem(storageKey) || ""; } catch (_e) {}
  if (cachedCode) {
    tryUnlock(cachedCode, true);
  } else {
    setTimeout(() => input.focus(), 120);
  }
})();
