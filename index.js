// screenshot.js
import puppeteer from "puppeteer";
import fs from "fs";

// --- Konfigurasi ---
const BASE_URL = "https://indd.adobe.com/content/2/61bbe7e1-b157-4d8e-9528-755b1da16e8a/3523939945681/package/oj12/"; // ganti ke domain kamu
const OUTPUT_DIR = "./screenshots/"; // folder hasil gambar
const TOTAL_PAGES = 165; // jumlah halaman yang ingin kamu ambil
// const TOTAL_PAGES = 5; // jumlah halaman yang ingin kamu ambil

// Pastikan folder output ada
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR);
}

(async () => {
  // Jalankan Chrome headless
  const browser = await puppeteer.launch({
    headless: true,
    defaultViewport: { width: 1280, height: 800 },
  });

  const page = await browser.newPage();

  for (let i = 5; i < TOTAL_PAGES; i++) {
    // Tentukan URL dan nama file
    const url =
      i === 0
        ? `${BASE_URL}publication.html`
        : `${BASE_URL}publication-${i}.html`;

    const filename =
      i === 0 ? "publication.png" : `publication-${i}.png`;

    console.log(`📸 Membuka halaman: ${url}`);

    try {
      // Kunjungi halaman dan tunggu sampai stabil
      await page.goto(url, {
        waitUntil: "networkidle2",
        timeout: 60000,
      });

      // Tunggu sedikit (kadang gambar lambat load)
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Simpan screenshot full page
      await page.screenshot({
        path: `${OUTPUT_DIR}${filename}`,
        fullPage: true,
      });

      console.log(`✅ Tersimpan: ${filename}`);
    } catch (err) {
      console.log(`❌ Gagal ambil ${url}: ${err.message}`);
    }
  }

  await browser.close();
  console.log("🎉 Semua halaman selesai discreenshot!");
})();
