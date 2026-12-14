// Builds the printed receipt's markup from the data the backend returned
// (already passed through stats.js + receipt.js). This file only renders —
// it never invents a number that isn't in `data`.

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
  ));
}

function row(label, value, { estimate = false } = {}) {
  const cls = estimate ? "receipt__row receipt__row--estimate" : "receipt__row";
  return `
    <div class="${cls}">
      <span class="receipt__row-label">${escapeHtml(label)}</span>
      <span class="receipt__row-fill" aria-hidden="true"></span>
      <span class="receipt__row-value">${escapeHtml(value)}</span>
    </div>`;
}

function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

// A deterministic barcode: each character of the receipt id picks a bar
// width, so the same id always draws the same pattern.
function barcodeBars(seed) {
  let bars = "";
  for (let i = 0; i < seed.length; i += 1) {
    const code = seed.charCodeAt(i);
    const width = 1 + (code % 4); // 1-4px
    const gap = code % 7 === 0;
    bars += `<span style="width:${width}px${gap ? ";margin-right:3px" : ""}"></span>`;
  }
  return bars;
}

export function renderReceiptHTML(data) {
  const { user, year, repositories, pullRequests, commits, contributions, receipt } = data;

  const lang = repositories.topLanguage && repositories.topLanguage !== "N/A"
    ? repositories.topLanguage
    : "UNDECLARED";

  return `
    <div class="receipt__center">
      <p class="receipt__brand">GIT RECEIPT</p>
      <p class="receipt__sub">OFFICIAL ACTIVITY STATEMENT</p>
    </div>

    <hr class="receipt__hr">

    <div class="receipt__meta">
      <span>CUSTOMER: @${escapeHtml(user.username)}</span>
      <span>TAX YEAR ${escapeHtml(year)}</span>
    </div>

    <p class="receipt__section-title">REPOSITORIES</p>
    ${row("TOTAL REPOS", repositories.totalRepos)}
    ${row(`OPENED IN ${year}`, repositories.reposCreatedThisYear)}
    ${row("STARS EARNED", repositories.totalStars)}
    ${row("TOP LANGUAGE", lang)}

    <p class="receipt__section-title">PULL REQUESTS</p>
    ${row("OPENED", pullRequests.pullRequestsOpened)}
    ${row("MERGED", pullRequests.pullRequestsMerged)}

    <p class="receipt__section-title">COMMITS &amp; CONTRIBUTIONS</p>
    ${row("COMMITS LOGGED", commits.total)}
    ${row("TOTAL CONTRIBUTIONS", contributions.totalContributions)}
    ${row("LONGEST STREAK", `${contributions.longestStreak}d`)}
    ${row("CURRENT STREAK", `${contributions.currentStreak}d`)}
    ${row("WEEKEND COMMITS", commits.estimates.estimatedWeekendCommits, { estimate: true })}
    ${row("LATE-NIGHT COMMITS", commits.estimates.estimatedLateNightCommits, { estimate: true })}

    <hr class="receipt__hr">

    ${row("DEVELOPERS", "1 DEVELOPER")}
    ${row("PAYMENT METHOD", "PAID IN SLEEP")}

    <p class="receipt__footnote">
      ~ marked lines are estimated from a ${commits.sampleSize}-commit sample
      (local to your browser's timezone, ${commits.estimates.timezone}) scaled
      up to the full commit count.${commits.sampleIsComplete ? "" : " The commit sample itself was capped by GitHub's search API and may not cover every commit."}
    </p>

    <div class="receipt__center">
      <p class="receipt__finish">THANK YOU FOR SHIPPING</p>
      <p class="receipt__finish receipt__finish-sub">NO REFUNDS ON LOST SLEEP</p>
      <span class="receipt__stamp">AUDITED</span>
    </div>

    <div class="receipt__barcode" aria-hidden="true">${barcodeBars(receipt.id)}</div>
    <p class="receipt__id">${escapeHtml(receipt.id)} · ${escapeHtml(formatDate(receipt.generatedAt))}</p>

    <svg class="receipt__tear" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
      <polygon points="0,10 0,0 4,10 8,0 12,10 16,0 20,10 24,0 28,10 32,0 36,10 40,0 44,10 48,0 52,10 56,0 60,10 64,0 68,10 72,0 76,10 80,0 84,10 88,0 92,10 96,0 100,10 100,10"></polygon>
    </svg>`;
}
