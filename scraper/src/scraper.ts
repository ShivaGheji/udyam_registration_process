import puppeteer from "puppeteer";

async function scrape() {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  await page.goto("https://udyamregistration.gov.in/UdyamRegistration.aspx");
  // Add scraping logic in Phase 2
  await browser.close();
}

scrape().catch(console.error);
