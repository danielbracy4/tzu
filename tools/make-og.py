"""Renders tools/og.html to site/og.jpg (the 1200x630 link preview image).
Needs Python Playwright with Chromium:  python3 tools/make-og.py"""
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent.parent
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": 1200, "height": 630})
    page.goto((root / "tools" / "og.html").as_uri())
    page.wait_for_timeout(500)
    png = root / "tools" / "og.png"
    page.screenshot(path=str(png))
    browser.close()
from PIL import Image
Image.open(png).convert("RGB").save(root / "site" / "og.jpg", quality=86, optimize=True, progressive=True)
png.unlink()
print("wrote site/og.jpg")
