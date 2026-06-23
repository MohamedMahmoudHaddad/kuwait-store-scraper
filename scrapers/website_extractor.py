#!/usr/bin/env python3
"""
Website Instagram Link Extractor
=================================
Extracts Instagram links and contact info from store websites.
Crawls the website to find social media links, phone numbers, emails.

Usage:
    python website_extractor.py --file stores.json
    python website_extractor.py --url https://example.com
"""

import re
import json
import time
import argparse
from pathlib import Path
from datetime import datetime
from typing import Dict, List, Optional, Any
from urllib.parse import urljoin, urlparse
from urllib.robotparser import RobotFileParser

try:
    import httpx
    from bs4 import BeautifulSoup
except ImportError:
    print("❗ pip install httpx beautifulsoup4")
    exit(1)


class WebsiteDataExtractor:
    """Extract Instagram links and contact info from websites."""

    def __init__(self, delay: float = 2.0, max_pages: int = 3):
        self.delay = delay
        self.max_pages = max_pages
        self.client = httpx.Client(
            timeout=15.0,
            follow_redirects=True,
            headers={
                "User-Agent": (
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                    "AppleWebKit/537.36 (KHTML, like Gecko) "
                    "Chrome/120.0.0.0 Safari/537.36"
                ),
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Accept-Language": "en-US,en;q=0.9,ar-KW;q=0.8",
            },
        )
        self.results: List[Dict[str, Any]] = []
        self.errors: List[str] = []

    def extract_from_url(self, url: str) -> Optional[Dict[str, Any]]:
        """Extract data from a single website."""
        if not url.startswith("http"):
            url = f"https://{url}"

        print(f"  🔍 Crawling: {url}")

        try:
            time.sleep(self.delay)
            response = self.client.get(url)

            if response.status_code != 200:
                self.errors.append(f"{url}: HTTP {response.status_code}")
                return None

            soup = BeautifulSoup(response.text, "html.parser")
            data = {
                "website": url,
                "source": "website_crawl",
                "scraped_at": datetime.now().isoformat(),
            }

            # Extract Instagram link
            instagram = self._find_instagram(soup, url)
            if instagram:
                data["instagram_url"] = instagram
                data["instagram_username"] = self._extract_instagram_username(instagram)
                print(f"    📸 Instagram: @{data['instagram_username']}")

            # Extract other social media
            social = self._find_social_media(soup, url)
            if social:
                data["social_links"] = social

            # Extract phone numbers
            phones = self._find_phones(soup, response.text)
            if phones:
                data["phone"] = phones[0]
                if len(phones) > 1:
                    data["additional_phones"] = phones[1:]

            # Extract emails
            emails = self._find_emails(response.text)
            if emails:
                data["email"] = emails[0]

            # Extract WhatsApp links
            whatsapp = self._find_whatsapp(soup, response.text)
            if whatsapp:
                data["whatsapp_link"] = whatsapp[0] if isinstance(whatsapp, list) else whatsapp

            # Extract address info
            address = self._find_address(soup)
            if address:
                data["address"] = address

            # Extract business name from title
            title = soup.find("title")
            if title:
                data["name_from_website"] = title.get_text().strip().split("|")[0].split("-")[0].strip()

            # Extract description/meta
            meta_desc = soup.find("meta", attrs={"name": "description"}) or soup.find("meta", attrs={"property": "og:description"})
            if meta_desc:
                data["website_description"] = meta_desc.get("content", "")

            print(f"    ✅ Extracted {len(data)} fields")
            return data

        except Exception as e:
            self.errors.append(f"{url}: {str(e)}")
            return None

    def _find_instagram(self, soup: BeautifulSoup, base_url: str) -> Optional[str]:
        """Find Instagram link in page."""
        patterns = [
            r"instagram\.com/[^/\s\"]+",
            r"instagr\.am/[^/\s\"]+",
        ]

        # Search in all links
        for link in soup.find_all("a", href=True):
            href = link["href"]
            for pattern in patterns:
                if re.search(pattern, href):
                    # Ensure full URL
                    if href.startswith("/"):
                        href = urljoin(base_url, href)
                    # Clean up the URL
                    match = re.search(r"(https?://(?:www\.)?instagram\.com/[^/?\s\"]+)", href)
                    if match:
                        return match.group(1)

        # Search in inline scripts/styles
        text = str(soup)
        for pattern in patterns:
            matches = re.findall(pattern, text)
            for m in matches:
                if m and m not in ("instagram.com", "instagram.com/"):
                    return f"https://{m}" if not m.startswith("http") else m

        return None

    def _extract_instagram_username(self, url: str) -> str:
        """Extract username from Instagram URL."""
        match = re.search(r"instagram\.com/([^/?\s]+)", url)
        if match:
            username = match.group(1)
            if username not in ("p", "reel", "stories", "explore", "accounts"):
                return username
        return ""

    def _find_social_media(self, soup: BeautifulSoup, base_url: str) -> Dict[str, str]:
        """Find all social media links."""
        social = {}
        platforms = {
            "facebook": r"facebook\.com/[^/\s\"]+",
            "twitter": r"twitter\.com/[^/\s\"]+",
            "tiktok": r"tiktok\.com/@[^/\s\"]+",
            "snapchat": r"snapchat\.com/add/[^/\s\"]+",
            "youtube": r"youtube\.com/(?:c|channel|@)/[^/\s\"]+",
        }

        for link in soup.find_all("a", href=True):
            href = link["href"]
            for platform, pattern in platforms.items():
                if re.search(pattern, href) and platform not in social:
                    social[platform] = href if href.startswith("http") else urljoin(base_url, href)

        return social

    def _find_phones(self, soup: BeautifulSoup, text: str) -> List[str]:
        """Find phone numbers in page."""
        phones = []

        # Kuwait phone patterns
        patterns = [
            r"(?:\+?965)?\s*[25769]\d{3}\s*\d{4}",  # +965 XXXX XXXX
            r"(?:\+?965)?\s*[25769]\d{7}",           # +965 XXXXXXX
            r"tel:\+?965\d+",                          # tel:+965...
        ]

        for pattern in patterns:
            matches = re.findall(pattern, text)
            for match in matches:
                clean = re.sub(r"\s+", "", match)
                if clean not in phones and len(clean) >= 8:
                    phones.append(clean)

        return phones[:3]  # Limit to 3

    def _find_emails(self, text: str) -> List[str]:
        """Find email addresses in page."""
        pattern = r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}"
        emails = re.findall(pattern, text)
        # Filter out common false positives
        filtered = [e for e in emails if not e.endswith((".png", ".jpg", ".gif", ".svg"))]
        return list(dict.fromkeys(filtered))[:3]  # Deduplicate and limit

    def _find_whatsapp(self, soup: BeautifulSoup, text: str) -> Optional[List[str]]:
        """Find WhatsApp links."""
        wa_links = []
        for link in soup.find_all("a", href=True):
            href = link["href"]
            if "wa.me" in href or "whatsapp.com" in href or href.startswith("https://api.whatsapp.com"):
                wa_links.append(href)

        # Also search for wa.me in text
        text_matches = re.findall(r"https?://wa\.me/\d+", text)
        wa_links.extend(text_matches)

        return wa_links[:2] if wa_links else None

    def _find_address(self, soup: BeautifulSoup) -> Optional[str]:
        """Try to find address in page."""
        # Common patterns
        address_patterns = [
            "address", "location", "العنوان", "الموقع",
        ]

        for pattern in address_patterns:
            # Check for elements with these classes/ids
            for attr in ["class", "id"]:
                el = soup.find(attrs={attr: re.compile(pattern, re.I)})
                if el:
                    text = el.get_text().strip()
                    if len(text) > 10 and len(text) < 300:
                        return text

        return None

    def process_stores_file(self, filepath: str) -> List[Dict[str, Any]]:
        """Process a JSON file of stores and extract website data."""
        path = Path(filepath)
        if not path.exists():
            print(f"❌ File not found: {filepath}")
            return []

        with open(filepath, "r", encoding="utf-8") as f:
            stores = json.load(f)

        if not isinstance(stores, list):
            stores = [stores]

        print(f"📁 Processing {len(stores)} stores\n")

        for i, store in enumerate(stores, 1):
            website = store.get("website", "")
            if not website:
                continue

            print(f"[{i}/{len(stores)}] Store: {store.get('name', 'Unknown')}")
            extracted = self.extract_from_url(website)
            if extracted:
                # Merge with existing store data
                merged = {**store, **extracted}
                self.results.append(merged)
            else:
                self.results.append(store)

        return self.results

    def save_results(self, filepath: str = None):
        """Save results to JSON."""
        if not filepath:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filepath = f"data/website_extracted_{timestamp}.json"

        Path(filepath).parent.mkdir(parents=True, exist_ok=True)
        with open(filepath, "w", encoding="utf-8") as f:
            json.dump(self.results, f, ensure_ascii=False, indent=2)

        print(f"\n💾 Saved {len(self.results)} records to {filepath}")
        if self.errors:
            error_file = filepath.replace(".json", "_errors.json")
            with open(error_file, "w", encoding="utf-8") as f:
                json.dump(self.errors, f, ensure_ascii=False, indent=2)
            print(f"⚠️ Saved {len(self.errors)} errors")

        return filepath

    def close(self):
        """Close HTTP client."""
        self.client.close()


def main():
    parser = argparse.ArgumentParser(description="Website Data Extractor")
    parser.add_argument("--url", type=str, help="Single URL to extract")
    parser.add_argument("--file", type=str, help="JSON file of stores")
    parser.add_argument("--delay", type=float, default=2.0)
    parser.add_argument("--output", type=str)

    args = parser.parse_args()

    extractor = WebsiteDataExtractor(delay=args.delay)

    try:
        if args.url:
            result = extractor.extract_from_url(args.url)
            if result:
                extractor.results.append(result)
        elif args.file:
            extractor.process_stores_file(args.file)
        else:
            print("❌ Specify --url or --file")
            return

        extractor.save_results(args.output)

    finally:
        extractor.close()


if __name__ == "__main__":
    main()
