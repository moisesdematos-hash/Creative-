import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright-core";

function findChromiumExecutable(): string | undefined {
  const localAppData = process.env.LOCALAPPDATA;
  if (localAppData) {
    const pwDir = join(localAppData, "ms-playwright");
    if (existsSync(pwDir)) {
      const entries = readdirSync(pwDir)
        .filter((name) => name.startsWith("chromium-"))
        .sort()
        .reverse();
      for (const entry of entries) {
        const candidateWin = join(pwDir, entry, "chrome-win64", "chrome.exe");
        const candidateWinOld = join(pwDir, entry, "chrome-win", "chrome.exe");
        if (existsSync(candidateWin)) return candidateWin;
        if (existsSync(candidateWinOld)) return candidateWinOld;
      }
    }
  }

  const fallbacks = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
  ];
  return fallbacks.find((p) => existsSync(p));
}

export async function renderHtmlToPdfBuffer(params: {
  html: string;
  widthPx?: number;
  heightPx?: number;
  format?: "A4" | "slides";
}): Promise<Buffer> {
  const executablePath = findChromiumExecutable();
  if (!executablePath) {
    throw new Error("Chromium não encontrado neste servidor para exportação PDF.");
  }

  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  try {
    const page = await browser.newPage({
      viewport: {
        width: params.widthPx ?? 1280,
        height: params.heightPx ?? 720,
      },
    });
    await page.setContent(params.html, { waitUntil: "load" });
    const pdf = await page.pdf(
      params.format === "A4"
        ? {
            format: "A4",
            printBackground: true,
            margin: { top: "16mm", bottom: "16mm", left: "14mm", right: "14mm" },
          }
        : {
            width: `${params.widthPx ?? 1280}px`,
            height: `${params.heightPx ?? 720}px`,
            printBackground: true,
            margin: { top: 0, bottom: 0, left: 0, right: 0 },
          }
    );
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}

export async function renderHtmlToPngBuffer(params: {
  html: string;
  widthPx?: number;
  heightPx?: number;
}): Promise<Buffer> {
  const executablePath = findChromiumExecutable();
  if (!executablePath) {
    throw new Error("Chromium não encontrado neste servidor para exportação PNG.");
  }

  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  try {
    const page = await browser.newPage({
      viewport: {
        width: params.widthPx ?? 1080,
        height: params.heightPx ?? 1350,
      },
      deviceScaleFactor: 1,
    });
    await page.setContent(params.html, { waitUntil: "load" });
    const png = await page.screenshot({ type: "png", fullPage: false });
    return Buffer.from(png);
  } finally {
    await browser.close();
  }
}
