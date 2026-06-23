#!/usr/bin/env python3
"""
Kuwait Store Scraper - Google Maps Playwright Scraper
======================================================
Scrapes store data from Google Maps for Kuwait areas.
Free approach using Playwright browser automation.

Usage:
    python google_maps_scraper.py --area "السالمية" --query "ملابس" --max 50
    python google_maps_scraper.py --all-areas --query "متجر" --max 200
"""

import asyncio
import json
import argparse
import re
from pathlib import Path
from datetime import datetime
from typing import List, Dict, Any, Optional
from urllib.parse import urlencode

try:
    from playwright.async_api import async_playwright, Page
except ImportError:
    print("❌ Playwright not installed. Run: pip install playwright && playwright install chromium")
    exit(1)

# ============== CONFIGURATION ==============
KUWAIT_AREAS = [
    "السالمية", "حولي", "الفروانية", "الشويخ", "شرق",
    "الجهراء", "الفحيحيل", "العقيلة", "المنقف", "مشرف",
    "الجابرية", "الرميثية", "بيان", "العديلية", "الخيطان",
    "الأحمدي", "صباح السالم", "القرين", "العدان", "حطين",
    "القادسية", "كيفان", "الخالدية", "القبلة", "الروضة",
    "الشامية", "اليرموك", "الفيحاء", "قرطبة", "السرة",
    "الأفنيوز", "360 مول", "الرقعي", "الدعية", "الصوابر",
]

# Store categories to search for
STORE_CATEGORIES = [
    "ملابس", "عبايات", "عطور", "أحذية", "إكسسوارات",
    "أثاث", "مطعم", "حلويات", "إلكترونيات", "موبايل",
    "مكياج", "حقائب", "ساعات", "رياضة", "ألعاب",
    "كتب", "زهور", "نظارات", "تصوير", "ديكور",
    "مجوهرات", "مستلزمات أطفال", "قرطاسية", "مخبوزات",
    "عصير", "قهوة", "مشروبات", "تمور", "شوكولاتة",
    "هدايا", "سجاد", "ستاير", "أدوات منزلية", "كهربائيات",
]


class GoogleMapsKuwaitScraper:
    """Scraper for Kuwait stores from Google Maps using Playwright."""

    def __init__(self, headless: bool = True, delay: float = 2.0):
        self.headless = headless
        self.delay = delay
        self.results: List[Dict[str, Any]] = []
        self.errors: List[str] = []

    async def _init_browser(self):
        """Initialize Playwright browser."""
        self.playwright = await async_playwright().start()
        self.browser = await self.playwright.chromium.launch(
            headless=self.headless,
            args=[
                "--disable-blink-features=AutomationControlled",
                "--disable-web-security",
                "--disable-features=IsolateOrigins,site-per-process",
            ]
        )
        self.context = await self.browser.new_context(
            viewport={"width": 1920, "height": 1080},
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            locale="ar-KW",
            timezone_id="Asia/Kuwait",
        )
        # Remove webdriver property
        await self.context.add_init_script("""
            Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
            window.chrome = { runtime: {} };
        """)
        self.page = await self.context.new_page()

    async def _close_browser(self):
        """Close browser."""
        await self.context.close()
        await self.browser.close()
        await self.playwright.stop()

    async def _search_google_maps(self, query: str, area: str, max_results: int = 50) -> List[Dict]:
        """Search Google Maps for stores in a specific area."""
        search_query = f"{query} {area} الكويت"
        print(f"  🔍 Searching: {search_query}")

        url = f"https://www.google.com/maps/search/{search_query.replace(' ', '+')}"
        await self.page.goto(url, wait_until="networkidle", timeout=60000)
        await asyncio.sleep(self.delay)

        stores = []
        seen_names = set()

        try:
            # Wait for results to load
            await self.page.wait_for_selector('div[role="feed"]', timeout=15000)

            # Scroll and collect results
            scroll_count = 0
            max_scrolls = min(max_results // 5 + 5, 30)

            while scroll_count < max_scrolls and len(stores) < max_results:
                # Extract current visible results
                cards = await self.page.query_selector_all('div[data-result-index]')

                for card in cards:
                    if len(stores) >= max_results:
                        break

                    try:
                        store = await self._extract_card_data(card)
                        if store and store.get("name") and store["name"] not in seen_names:
                            store["search_area"] = area
                            store["search_query"] = query
                            store["scraped_at"] = datetime.now().isoformat()
                            seen_names.add(store["name"])
                            stores.append(store)
                            print(f"    ✅ Found: {store['name'][:50]}")
                    except Exception as e:
                        continue

                # Scroll to load more
                await self.page.evaluate("""
                    const feed = document.querySelector('div[role="feed"]');
                    if (feed) feed.scrollBy(0, 800);
                """)
                await asyncio.sleep(1.5)
                scroll_count += 1

        except Exception as e:
            self.errors.append(f"Error searching {area}/{query}: {str(e)}")

        print(f"  📊 Found {len(stores)} stores in {area}")
        return stores

    async def _extract_card_data(self, card) -> Optional[Dict[str, Any]]:
        """Extract data from a single Google Maps result card."""
        store = {
            "source": "google_maps",
            "source_url": "",
            "country": "Kuwait",
        }

        # Name
        name_el = await card.query_selector("div.fontHeadlineSmall, div.qBF1Pd, h3")
        if name_el:
            store["name"] = await name_el.inner_text()
        else:
            # Try alternative selectors
            name_el = await card.query_selector("span[jsan*='name']")
            if name_el:
                store["name"] = await name_el.inner_text()

        if not store.get("name"):
            return None

        # Rating & Reviews
        try:
            rating_el = await card.query_selector("span.MW4etd, span[role='img']")
            if rating_el:
                rating_text = await rating_el.get_attribute("aria-label") or ""
                rating_match = re.search(r'(\d+\.?\d*)', rating_text)
                if rating_match:
                    store["google_maps_rating"] = rating_match.group(1)
        except:
            pass

        # Category
        try:
            cat_el = await card.query_selector("div.W4Efsd span:first-child, div.dXjj1c")
            if cat_el:
                store["category"] = await cat_el.inner_text()
        except:
            pass

        # Address
        try:
            addr_el = await card.query_selector("span[jstcache='qBF1Pd']")
            if not addr_el:
                addr_el = await card.query_selector("div.W4Efsd span:nth-child(2)")
            if addr_el:
                store["address"] = await addr_el.inner_text()
                # Extract area from address
                if "الكويت" in store["address"]:
                    for area in KUWAIT_AREAS:
                        if area in store["address"]:
                            store["area"] = area
                            break
        except:
            pass

        # Phone
        try:
            phone_el = await card.query_selector("div[aria-label*='phone'], span[data-phone]")
            if phone_el:
                phone_text = await phone_el.get_attribute("aria-label") or ""
                phone_match = re.search(r'[\d\s\-+()]{7,}', phone_text)
                if phone_match:
                    store["phone"] = phone_match.group(0).strip()
        except:
            pass

        # Hours
        try:
            hours_el = await card.query_selector("span[aria-label*='hours'], span[aria-label*='مفتوح']")
            if hours_el:
                store["hours"] = await hours_el.get_attribute("aria-label")
        except:
            pass

        # Google Maps URL
        try:
            link_el = await card.query_selector("a[href*='maps.google.com'], a[href*='/maps/place/']")
            if link_el:
                href = await link_el.get_attribute("href")
                if href:
                    store["google_maps_url"] = href
                    # Extract place ID
                    place_match = re.search(r'1s([^:]+)', href)
                    if place_match:
                        store["google_maps_place_id"] = place_match.group(1)
        except:
            pass

        # Website
        try:
            website_el = await card.query_selector("a[aria-label*='website'], a[data-tooltip='Open website']")
            if website_el:
                website_href = await website_el.get_attribute("href")
                if website_href:
                    store["website"] = website_href
        except:
            pass

        return store

    async def scrape_area(self, area: str, query: str = "متجر", max_results: int = 50) -> List[Dict]:
        """Scrape stores in a specific area."""
        await self._init_browser()
        try:
            results = await self._search_google_maps(query, area, max_results)
            self.results.extend(results)
            return results
        finally:
            await self._close_browser()

    async def scrape_all_areas(self, query: str = "متجر", max_per_area: int = 30) -> List[Dict]:
        """Scrape all Kuwait areas."""
        await self._init_browser()
        try:
            for i, area in enumerate(KUWAIT_AREAS):
                print(f"\n[{i+1}/{len(KUWAIT_AREAS)}] Scraping: {area}")
                try:
                    results = await self._search_google_maps(query, area, max_per_area)
                    self.results.extend(results)
                except Exception as e:
                    self.errors.append(f"Area {area}: {str(e)}")
                await asyncio.sleep(3)  # Rate limiting between areas

            return self.results
        finally:
            await self._close_browser()

    async def scrape_by_categories(self, area: str = "الكويت", max_per_category: int = 20) -> List[Dict]:
        """Scrape by different store categories."""
        await self._init_browser()
        try:
            for i, category in enumerate(STORE_CATEGORIES):
                print(f"\n[{i+1}/{len(STORE_CATEGORIES)}] Category: {category}")
                try:
                    results = await self._search_google_maps(category, area, max_per_category)
                    for r in results:
                        r["category"] = category
                    self.results.extend(results)
                except Exception as e:
                    self.errors.append(f"Category {category}: {str(e)}")
                await asyncio.sleep(3)

            return self.results
        finally:
            await self._close_browser()

    def save_results(self, filepath: str = None):
        """Save results to JSON file."""
        if not filepath:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filepath = f"data/google_maps_stores_{timestamp}.json"

        Path(filepath).parent.mkdir(parents=True, exist_ok=True)
        with open(filepath, "w", encoding="utf-8") as f:
            json.dump(self.results, f, ensure_ascii=False, indent=2)

        print(f"\n💾 Saved {len(self.results)} stores to {filepath}")
        if self.errors:
            error_file = filepath.replace(".json", "_errors.json")
            with open(error_file, "w", encoding="utf-8") as f:
                json.dump(self.errors, f, ensure_ascii=False, indent=2)
            print(f"⚠️ Saved {len(self.errors)} errors to {error_file}")

        return filepath


def main():
    parser = argparse.ArgumentParser(description="Kuwait Store Google Maps Scraper")
    parser.add_argument("--area", type=str, help="Specific area to scrape (e.g., 'السالمية')")
    parser.add_argument("--query", type=str, default="متجر", help="Search query")
    parser.add_argument("--max", type=int, default=50, help="Max results per search")
    parser.add_argument("--all-areas", action="store_true", help="Scrape all Kuwait areas")
    parser.add_argument("--categories", action="store_true", help="Scrape by categories")
    parser.add_argument("--headless", action="store_true", default=True, help="Run in headless mode")
    parser.add_argument("--output", type=str, help="Output file path")
    parser.add_argument("--delay", type=float, default=2.0, help="Delay between actions")

    args = parser.parse_args()

    scraper = GoogleMapsKuwaitScraper(headless=args.headless, delay=args.delay)

    if args.all_areas:
        print("🚀 Scraping all Kuwait areas...")
        asyncio.run(scraper.scrape_all_areas(args.query, args.max))
    elif args.categories:
        print("🚀 Scraping by categories...")
        asyncio.run(scraper.scrape_by_categories(args.area, args.max))
    elif args.area:
        print(f"🚀 Scraping area: {args.area}")
        asyncio.run(scraper.scrape_area(args.area, args.query, args.max))
    else:
        print("❌ Please specify --area, --all-areas, or --categories")
        return

    scraper.save_results(args.output)
    print(f"\n✅ Done! Scraped {len(scraper.results)} stores total.")


if __name__ == "__main__":
    main()
