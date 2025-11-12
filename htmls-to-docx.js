import fs from "fs-extra";
import path from "path";
import puppeteer from "puppeteer";
import htmlDocx from "html-docx-js";
import pLimit from "p-limit";

const BASE_URL = "https://indd.adobe.com/content/2/61bbe7e1-b157-4d8e-9528-755b1da16e8a/3523939945681/package/oj12/"; // ganti base url kamu
const TOTAL_PAGES = 165;
const OUTPUT_DIR = path.resolve("./docx");
const OUTPUT_DOCX = path.join(OUTPUT_DIR, "publications.docx");

const CONCURRENCY = 4;
const TIMEOUT = 60000;

async function ensureOutputDir() {
  await fs.ensureDir(OUTPUT_DIR);
}

function getPageUrl(i) {
  return i === 0 ? `${BASE_URL}publication.html` : `${BASE_URL}publication-${i}.html`;
}

const inlineStylesAndSerialize = async (page) => {
  return await page.evaluate(() => {
    const copyComputed = (el) => {
      try {
        const cs = window.getComputedStyle(el);
        let styleStr = "";
        for (let i = 0; i < cs.length; i++) {
          const prop = cs[i];
          const val = cs.getPropertyValue(prop);
          if (val) styleStr += `${prop}: ${val}; `;
        }
        const prev = el.getAttribute("style") || "";
        el.setAttribute("style", prev + " " + styleStr);
      } catch (err) {}
    };

    const all = Array.from(document.querySelectorAll("*"));
    for (const el of all) copyComputed(el);

    copyComputed(document.documentElement);
    copyComputed(document.body);

    let html = document.body.outerHTML || document.documentElement.outerHTML;
    html = html.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "");
    return html;
  });
};

async function fetchRenderedHtml(browser, url) {
  const page = await browser.newPage();
  try {
    await page.setUserAgent(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115 Safari/537.36"
    );

    await page.goto(url, { waitUntil: "networkidle2", timeout: TIMEOUT });
    await page.waitForTimeout(1000);

    const html = await inlineStylesAndSerialize(page);

    await page.close();
    return { success: true, html };
  } catch (err) {
    await page.close().catch(() => {});
    return { success: false, error: err.message || String(err) };
  }
}

(async () => {
  await ensureOutputDir();

  console.log("🚀 Starting Puppeteer...");
  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const limit = pLimit(CONCURRENCY);
  const tasks = [];

  for (let i = 0; i < TOTAL_PAGES; i++) {
    const url = getPageUrl(i);
    tasks.push({ index: i, url });
  }

  const results = await Promise.all(
    tasks.map((t) =>
      limit(async () => {
        console.log(`➡️  Fetching [${t.index}] ${t.url}`);
        const res = await fetchRenderedHtml(browser, t.url);
        if (!res.success) {
          console.error(`❌ Error fetching ${t.url}: ${res.error}`);
          return { ...t, success: false };
        }
        console.log(`✅ Fetched [${t.index}]`);
        return { ...t, success: true, html: res.html };
      })
    )
  );

  await browser.close();

  const successful = results.filter((r) => r.success).sort((a, b) => a.index - b.index);
  if (successful.length === 0) {
    console.error("❌ No pages fetched successfully. Exiting.");
    process.exit(1);
  }

  console.log(`ℹ️ ${successful.length}/${results.length} pages fetched. Building combined HTML...`);

  const parts = successful.map((r) => `<div style="page-break-after: always;">${r.html}</div>`);

  const combinedHtml = `
    <!doctype html>
    <html>
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <style>
        body { margin: 0; padding: 0; font-family: Arial, sans-serif; }
        img { max-width: 100%; height: auto; }
      </style>
    </head>
    <body>
      ${parts.join("\n")}
    </body>
    </html>
  `;

  console.log("📄 Converting HTML to DOCX ...");
  const docx = htmlDocx.asBlob(combinedHtml);

  await fs.writeFile(OUTPUT_DOCX, docx);
  console.log(`✅ DOCX created at: ${OUTPUT_DOCX}`);
})();
