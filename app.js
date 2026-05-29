const pages = {
  sse: {
    source: "./agentdesign.md",
    type: "Framework Design",
    title: "SSE Scientist",
    summary:
      "一个按 harness 强度组织科学 agent 的框架：强 harness 负责稳定流程，中 harness 负责可控分析，弱 harness 负责多证据推理和假设进化。",
    metrics: [
      ["强 harness", "老药新用：pipeline 主导，agent 负责质控与解释"],
      ["中 harness", "组学分析：工具环境明确，策略由 agent 动态选择"],
      ["弱 harness", "调控蛋白挖掘：多源证据整合、冲突判断和实验排序"],
    ],
    figures: [
      {
        after: "SSE Scientist",
        src: "./agent_figure/SSE%20scientist.png",
        caption: "SSE Scientist 总体框架：按科学任务的不确定性、工具成熟度和探索空间配置不同强度的 harness。",
      },
      {
        after: "Q1：老药新用",
        src: "./agent_figure/老药新用.jpg",
        caption: "老药新用适合强 harness：数据库、筛选流程和评分规则可以形成稳定端到端通路。",
      },
      {
        after: "Q3：表观基因调控蛋白挖掘",
        src: "./agent_figure/转录调控蛋白挖掘.png",
        caption: "表观基因调控蛋白挖掘更接近弱 harness：需要在互作、定位、结构域、表达、扰动和文献新颖性之间做综合判断。",
      },
    ],
  },
  coscientist: {
    source: "./coscientist_reading_notes_polished.md",
    type: "Reading Notes",
    title: "Co-Scientist 阅读有感",
    summary:
      "重点不是证明 AI 已经能自主完成科学发现，而是把真实实验结果组织进一个完整的 AI-assisted discovery 叙事框架。",
    metrics: [
      ["核心系统", "multi-agent 假设生成、反思、排序和演化"],
      ["证据强项", "AML 药物重定位案例展开最完整"],
      ["主要风险", "评价体系自定义，系统贡献比例仍需谨慎归因"],
    ],
    figures: [
      {
        after: "Co-Scientist 的架构",
        src: "./cosci_figure/co1.png",
        caption: "Co-Scientist 的 multi-agent 组织方式：生成、反思、排序、演化和 meta-review 共同构成假设搜索循环。",
      },
      {
        after: "Benchmark 和 ablation",
        src: "./cosci_figure/co2.png",
        caption: "系统评估与消融主要证明其在作者设定的评价框架中有效，但仍需要更强 baseline 和可复现实验记录。",
      },
      {
        after: "三个验证体系",
        src: "./cosci_figure/co3.png",
        caption: "三个验证案例的证据强度不同：AML 最完整，肝纤维化和 AMR 更依赖外部合作论文或较少披露细节。",
      },
    ],
  },
  robin: {
    source: "./robin_reading_notes_polished.md",
    type: "Reading Notes",
    title: "Robin 阅读有感",
    summary:
      "Robin 的价值在于把文献综述、候选生成、湿实验验证、数据分析和下一轮假设更新串成一个清晰闭环。",
    metrics: [
      ["系统风格", "串联式 lab-in-the-loop discovery pipeline"],
      ["关键闭环", "找机制、选 assay、做实验、分析数据、再迭代"],
      ["可借鉴点", "架构克制，实验体系扎实，模块有效性有验证"],
    ],
    figures: [
      {
        after: "Robin 的整体架构",
        src: "./robin_figure/robin1.png",
        caption: "Robin 的整体工作流更像固定顺序的发现闭环：Crow/Falcon 负责文献与候选，Finch 负责实验数据分析。",
      },
    ],
  },
};

const state = {
  pageKey: "sse",
  insertedFigures: new Set(),
};

const article = document.querySelector("#article");
const toc = document.querySelector("#toc");
const hero = document.querySelector("#hero");
const pageType = document.querySelector("#page-type");
const pageTitle = document.querySelector("#page-title");
const pageSummary = document.querySelector("#page-summary");
const pageMetrics = document.querySelector("#page-metrics");
const pageTabs = Array.from(document.querySelectorAll(".page-tab"));

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function inlineMarkdown(value) {
  return escapeHtml(value)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

function slugify(value, index) {
  const base = value
    .trim()
    .toLowerCase()
    .replace(/[^\p{Script=Han}a-z0-9]+/gu, "-")
    .replace(/^-+|-+$/g, "");
  return base || `section-${index}`;
}

function normalizeLines(raw, key) {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  if (key !== "sse") return lines;

  let firstTextSeen = false;
  return lines.map((line) => {
    const text = line.trim();
    if (!text) return line;
    if (!firstTextSeen) {
      firstTextSeen = true;
      return `# ${text}`;
    }
    if (/^\d+\.\s/.test(text)) return `## ${text}`;
    return line;
  });
}

function isTableStart(lines, index) {
  return (
    lines[index] &&
    lines[index].includes("|") &&
    lines[index + 1] &&
    /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(lines[index + 1])
  );
}

function renderTable(lines, start) {
  const tableLines = [];
  let i = start;
  while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
    tableLines.push(lines[i].trim());
    i += 1;
  }

  const rows = tableLines
    .filter((_, index) => index !== 1)
    .map((line) =>
      line
        .replace(/^\|/, "")
        .replace(/\|$/, "")
        .split("|")
        .map((cell) => inlineMarkdown(cell.trim())),
    );

  const header = rows.shift() || [];
  const head = `<thead><tr>${header.map((cell) => `<th>${cell}</th>`).join("")}</tr></thead>`;
  const body = `<tbody>${rows
    .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`)
    .join("")}</tbody>`;

  return { html: `<table>${head}${body}</table>`, next: i };
}

function renderList(lines, start, ordered) {
  const items = [];
  const pattern = ordered ? /^\s*\d+[）.)]\s+/ : /^\s*[-*]\s+/;
  let i = start;

  while (i < lines.length && pattern.test(lines[i])) {
    items.push(lines[i].replace(pattern, "").trim());
    i += 1;
  }

  const tag = ordered ? "ol" : "ul";
  return {
    html: `<${tag}>${items.map((item) => `<li>${inlineMarkdown(item)}</li>`).join("")}</${tag}>`,
    next: i,
  };
}

function figureForText(text, config) {
  return config.figures.find((figure) => text.includes(figure.after));
}

function renderFigure(figure, pageKey) {
  const figureId = `${pageKey}-${figure.src}`;
  if (state.insertedFigures.has(figureId)) return "";
  state.insertedFigures.add(figureId);
  return `
    <figure class="figure-block">
      <img src="${figure.src}" alt="${escapeHtml(figure.caption)}" loading="lazy" />
      <figcaption>${inlineMarkdown(figure.caption)}</figcaption>
    </figure>
  `;
}

function renderParagraph(lines, start) {
  const paragraph = [];
  let i = start;
  while (
    i < lines.length &&
    lines[i].trim() &&
    !/^#{1,6}\s+/.test(lines[i]) &&
    !/^>\s?/.test(lines[i]) &&
    !/^```/.test(lines[i]) &&
    !/^---+$/.test(lines[i].trim()) &&
    !isTableStart(lines, i) &&
    !/^\s*[-*]\s+/.test(lines[i]) &&
    !/^\s*\d+[）.)]\s+/.test(lines[i])
  ) {
    paragraph.push(lines[i].trim());
    i += 1;
  }
  return { text: paragraph.join(" "), next: i };
}

function renderMarkdown(raw, key) {
  const config = pages[key];
  const lines = normalizeLines(raw, key);
  const tocItems = [];
  const html = [];
  let i = 0;
  let headingCount = 0;

  state.insertedFigures = new Set();

  while (i < lines.length) {
    const line = lines[i];
    const text = line.trim();

    if (!text) {
      i += 1;
      continue;
    }

    if (/^```/.test(text)) {
      const codeLines = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      html.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
      continue;
    }

    if (/^---+$/.test(text)) {
      html.push("<hr />");
      i += 1;
      continue;
    }

    if (isTableStart(lines, i)) {
      const table = renderTable(lines, i);
      html.push(table.html);
      i = table.next;
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const list = renderList(lines, i, false);
      html.push(list.html);
      i = list.next;
      continue;
    }

    if (/^\s*\d+[）.)]\s+/.test(line)) {
      const list = renderList(lines, i, true);
      html.push(list.html);
      i = list.next;
      continue;
    }

    if (/^>\s?/.test(text)) {
      const quoteLines = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      html.push(`<blockquote><p>${inlineMarkdown(quoteLines.join(" "))}</p></blockquote>`);
      continue;
    }

    const heading = text.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const level = Math.min(3, heading[1].length);
      const label = heading[2].trim();
      headingCount += 1;
      const id = slugify(label, headingCount);
      html.push(`<h${level} id="${id}">${inlineMarkdown(label)}</h${level}>`);
      if (level === 2 || level === 3) {
        tocItems.push({ id, label: label.replace(/^#+\s*/, ""), level });
      }
      const figure = figureForText(label, config);
      if (figure) html.push(renderFigure(figure, key));
      i += 1;
      continue;
    }

    if (/^Q\d：/.test(text)) {
      const qMatch = text.match(/^(Q\d)：(.+)$/);
      headingCount += 1;
      const id = slugify(text, headingCount);
      html.push(
        `<div class="q-heading" id="${id}"><span class="pill">${qMatch[1]}</span><span>${inlineMarkdown(
          qMatch[2],
        )}</span></div>`,
      );
      tocItems.push({ id, label: text, level: 3 });
      const figure = figureForText(text, config);
      if (figure) html.push(renderFigure(figure, key));
      i += 1;
      continue;
    }

    const paragraph = renderParagraph(lines, i);
    const paragraphText = paragraph.text;
    const qMatch = paragraphText.match(/^(Q\d)：(.+)$/);

    if (qMatch) {
      headingCount += 1;
      const id = slugify(paragraphText, headingCount);
      html.push(
        `<div class="q-heading" id="${id}"><span class="pill">${qMatch[1]}</span><span>${inlineMarkdown(
          qMatch[2],
        )}</span></div>`,
      );
      tocItems.push({ id, label: paragraphText, level: 3 });
      const figure = figureForText(paragraphText, config);
      if (figure) html.push(renderFigure(figure, key));
    } else if (paragraphText.includes("→")) {
      html.push(`<p class="arrow-line">${inlineMarkdown(paragraphText)}</p>`);
    } else if (
      paragraphText.startsWith("一句话") ||
      paragraphText.includes("我的判断：") ||
      paragraphText.includes("对我们工作的启发")
    ) {
      html.push(`<div class="focus-panel"><p>${inlineMarkdown(paragraphText)}</p></div>`);
    } else {
      html.push(`<p>${inlineMarkdown(paragraphText)}</p>`);
    }

    const figure = figureForText(paragraphText, config);
    if (figure) html.push(renderFigure(figure, key));
    i = paragraph.next;
  }

  return { html: html.join("\n"), tocItems };
}

function renderToc(items) {
  toc.innerHTML = items
    .map(
      (item) =>
        `<li class="toc-level-${item.level}"><a href="#${item.id}">${escapeHtml(item.label)}</a></li>`,
    )
    .join("");
}

function renderHero(key) {
  const config = pages[key];
  hero.className = `hero-band ${key}`;
  pageType.textContent = config.type;
  pageTitle.textContent = config.title;
  pageSummary.textContent = config.summary;
  pageMetrics.innerHTML = config.metrics
    .map(([label, value]) => `<div class="metric"><b>${label}</b><span>${value}</span></div>`)
    .join("");
}

function updateActiveTab(key) {
  pageTabs.forEach((tab) => {
    tab.classList.toggle("is-active", tab.dataset.page === key);
  });
}

async function loadPage(key) {
  const config = pages[key] || pages.sse;
  state.pageKey = key;
  article.innerHTML = '<div class="loading">正在载入内容...</div>';
  renderHero(key);
  updateActiveTab(key);
  window.location.hash = key;

  try {
    const response = await fetch(config.source);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const markdown = await response.text();
    const rendered = renderMarkdown(markdown, key);
    article.innerHTML = rendered.html;
    renderToc(rendered.tocItems);
    window.scrollTo({ top: 0, behavior: "auto" });
  } catch (error) {
    article.innerHTML = `<div class="error">内容读取失败：${escapeHtml(error.message)}</div>`;
    toc.innerHTML = "";
  }
}

pageTabs.forEach((tab) => {
  tab.addEventListener("click", () => loadPage(tab.dataset.page));
});

window.addEventListener("hashchange", () => {
  const key = window.location.hash.replace("#", "");
  if (key && key !== state.pageKey && pages[key]) loadPage(key);
});

const initialPage = pages[window.location.hash.replace("#", "")]
  ? window.location.hash.replace("#", "")
  : "sse";

loadPage(initialPage);
