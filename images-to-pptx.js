import fs from "fs";
import path from "path";
import pptxgen from "pptxgenjs";

// Folder tempat gambar disimpan
const imageFolder = "./screenshots";
const outputPPTX = "./ppt/publications.pptx";

// Ukuran slide Google Slides (16:9)
const SLIDE_WIDTH = 13.33; // inches
const SLIDE_HEIGHT = 7.5;  // inches

(async () => {
  const pptx = new pptxgen();
  pptx.defineLayout({ name: "WIDE", width: SLIDE_WIDTH, height: SLIDE_HEIGHT });
  pptx.layout = "WIDE";

  // Baca semua file gambar
  const files = fs.readdirSync(imageFolder)
    .filter(f => f.match(/\.(png|jpg|jpeg)$/i))
    // Urutkan berdasarkan angka di nama file
    .sort((a, b) => {
      const numA = parseInt(a.match(/\d+/)?.[0] || 0);
      const numB = parseInt(b.match(/\d+/)?.[0] || 0);
      return numA - numB;
    });

  console.log(`🖼 Found ${files.length} images. Generating slides...`);

  // Buat folder output jika belum ada
  fs.mkdirSync(path.dirname(outputPPTX), { recursive: true });

  for (const file of files) {
    const filePath = path.join(imageFolder, file);
    console.log(`📸 Adding slide for: ${file}`);

    const slide = pptx.addSlide();
    slide.addImage({
      path: filePath,
      x: 0,
      y: 0,
      w: SLIDE_WIDTH,
      h: SLIDE_HEIGHT,
    });
  }

  // Simpan file PPTX
  await pptx.writeFile({ fileName: outputPPTX });
  console.log(`✅ PPTX created: ${outputPPTX}`);
})();
