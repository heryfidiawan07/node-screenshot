import fs from "fs";
import path from "path";
import { PDFDocument } from "pdf-lib";

// Folder tempat gambar disimpan
const imageFolder = "./screenshots";
const outputPDF = "./pdf/publication-google-slides.pdf";

(async () => {
  // Buat dokumen PDF baru
  const pdfDoc = await PDFDocument.create();

  // Baca semua file dan urutkan berdasarkan angka setelah "publication-"
  const files = fs.readdirSync(imageFolder)
    .filter(f => f.match(/\.(png|jpg|jpeg)$/i))
    .sort((a, b) => {
      const numA = parseInt(a.match(/(\d+)/)?.[0] || 0, 10);
      const numB = parseInt(b.match(/(\d+)/)?.[0] || 0, 10);
      return numA - numB;
    });

  // Ukuran Google Slides 16:9 — 960x540 poin
  const SLIDE_WIDTH = 960;
  const SLIDE_HEIGHT = 540;

  for (const file of files) {
    const filePath = path.join(imageFolder, file);
    const imageBytes = fs.readFileSync(filePath);

    // Tentukan apakah PNG atau JPEG
    let img;
    if (file.toLowerCase().endsWith(".png")) {
      img = await pdfDoc.embedPng(imageBytes);
    } else {
      img = await pdfDoc.embedJpg(imageBytes);
    }

    const { width, height } = img.size();

    // Hitung skala proporsional agar pas di ukuran slide
    const scale = Math.min(SLIDE_WIDTH / width, SLIDE_HEIGHT / height);
    const scaledWidth = width * scale;
    const scaledHeight = height * scale;

    // Tambahkan halaman ukuran Google Slides
    const page = pdfDoc.addPage([SLIDE_WIDTH, SLIDE_HEIGHT]);

    // Gambar gambar di tengah halaman
    page.drawImage(img, {
      x: (SLIDE_WIDTH - scaledWidth) / 2,
      y: (SLIDE_HEIGHT - scaledHeight) / 2,
      width: scaledWidth,
      height: scaledHeight,
    });

    console.log(`✅ Added ${file}`);
  }

  // Simpan PDF
  const pdfBytes = await pdfDoc.save();
  fs.writeFileSync(outputPDF, pdfBytes);
  console.log(`\n📘 PDF created: ${outputPDF}`);
})();
