import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

/**
 * Automated vector PDF generator using Vite preview + Playwright (Chromium).
 * Install playwright once if you want CLI export: `pnpm add -D playwright`
 */
async function main() {
  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    console.error(
      "Playwright is not installed. Run `pnpm add -D playwright` or use the 'Exportar PDF (A4)' button in the browser."
    );
    process.exit(1);
  }

  const distDir = path.resolve("dist");
  if (!fs.existsSync(distDir)) {
    console.error("Missing dist/ folder. Run `pnpm build` first.");
    process.exit(1);
  }

  const server = spawn("pnpm", ["preview", "--port", "4173", "--strictPort"], {
    stdio: "pipe",
    shell: true,
  });

  await new Promise((resolve) => setTimeout(resolve, 2000));

  try {
    const browser = await chromium.launch();
    const page = await browser.newPage();
    await page.goto("http://localhost:4173", { waitUntil: "networkidle" });

    // Switch to full 12-month print view
    await page.getByRole("button", { name: "12 meses" }).click();
    await page.waitForTimeout(300);

    const outPath = path.resolve("dist/calendario-community-manager-2027-carinae-media.pdf");
    await page.pdf({
      path: outPath,
      format: "A4",
      landscape: true,
      printBackground: true,
      margin: { top: "0", right: "0", bottom: "0", left: "0" },
    });

    await browser.close();
    console.log(`Vector PDF exported to: ${outPath}`);
  } finally {
    server.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
