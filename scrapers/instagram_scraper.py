#!/usr/bin/env python3
"""
Kuwait Store Instagram Profile Scraper
=======================================
Scrapes Instagram profile data using Instagram's internal web_profile_info API.
Works WITHOUT login - just needs proper headers.

This uses the public endpoint:
    https://i.instagram.com/api/v1/users/web_profile_info/?username={username}

Usage:
    # Scrape single profile
    python instagram_scraper.py --username store_name

    # Scrape multiple from file
    python instagram_scraper.py --file usernames.txt

    # Scrape and enrich store data from Google Maps
    python instagram_scraper.py --enrich data/google_maps_stores.json
"""

import json
import re
import time
import argparse
import asyncio
from pathlib import Path
from datetime import datetime
from typing import Dict, List, Optional, Any
from urllib.parse import urlencode, urlparse

try:
    import httpx
except ImportError:
    print("❌ httpx not installed. Run: pip install httpx")
    exit(1)

# ============== CONFIGURATION ==============
INSTAGRAM_APP_ID = "936619743392459"
IPHONE_USER_AGENT = (
    "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) "
    "AppleWebKit/605.1.15 (KHTML, like Gecko) "
    "Version/16.6 Mobile/15E148 Safari/604.1"
)

DESKTOP_HEADERS = {
    "x-ig-app-id": INSTAGRAM_APP_ID,
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/120.0.0.0 Safari/537.36"
    ),
    "Accept": "*/*",
    "Accept-Language": "en-US,en;q=0.9,ar;q=0.8",
    "Accept-Encoding": "gzip, deflate, br",
    "Origin": "https://www.instagram.com",
    "Referer": "https://www.instagram.com/",
    "Sec-Ch-Ua": '"Not_A Brand";v="8", "Chromium";v="120", "Google Chrome";v="120"',
    "Sec-Ch-Ua-Mobile": "?0",
    "Sec-Ch-Ua-Platform": '"Windows"',
    "Sec-Fetch-Dest": "empty",
    "Sec-Fetch-Mode": "cors",
    "Sec-Fetch-Site": "same-site",
}

MOBILE_HEADERS = {
    "x-ig-app-id": INSTAGRAM_APP_ID,
    "User-Agent": IPHONE_USER_AGENT,
    "Accept": "*/*",
    "Accept-Language": "en-US,en;q=0.9",
    "Origin": "https://www.instagram.com",
    "Referer": "https://www.instagram.com/",
}


class InstagramProfileScraper:
    """Scraper for Instagram profiles using internal API."""

    def __init__(self, delay: float = 3.0, use_mobile_ua: bool = True):
        self.delay = delay
        self.use_mobile_ua = use_mobile_ua
        self.headers = MOBILE_HEADERS if use_mobile_ua else DESKTOP_HEADERS
        self.results: List[Dict[str, Any]] = []
        self.errors: List[str] = []
        self.client = httpx.Client(
            timeout=30.0,
            follow_redirects=True,
            headers=self.headers,
        )

    def _extract_username_from_url(self, url: str) -> Optional[str]:
        """Extract username from Instagram URL."""
        patterns = [
            r"instagram\.com/([^/?#]+)",
            r"instagram\.com/p/[^/]+/",
            r"instagr\.am/([^/?#]+)",
        ]
        for pattern in patterns:
            match = re.search(pattern, url)
            if match:
                username = match.group(1)
                # Skip reserved paths
                if username not in ("p", "reel", "stories", "explore", "accounts", "direct", "emailsignup"):
                    return username.lower()
        return None

    def scrape_profile(self, username: str) -> Optional[Dict[str, Any]]:
        """Scrape a single Instagram profile."""
        username = username.lower().strip().lstrip("@")
        print(f"  🔍 Scraping: @{username}")

        url = f"https://i.instagram.com/api/v1/users/web_profile_info/?username={username}"

        try:
            time.sleep(self.delay)
            response = self.client.get(url, headers=self.headers)

            if response.status_code == 404:
                self.errors.append(f"@{username}: Profile not found")
                return None
            elif response.status_code == 429:
                self.errors.append(f"@{username}: Rate limited (429)")
                # Wait longer and retry once
                time.sleep(self.delay * 5)
                response = self.client.get(url, headers=self.headers)
                if response.status_code != 200:
                    return None
            elif response.status_code != 200:
                self.errors.append(f"@{username}: HTTP {response.status_code}")
                return None

            data = response.json()

            if "data" not in data or "user" not in data["data"]:
                self.errors.append(f"@{username}: Invalid response structure")
                return None

            user = data["data"]["user"]
            if not user:
                self.errors.append(f"@{username}: Private or non-existent account")
                return None

            # Extract profile data
            profile = self._parse_profile(user, username)
            print(f"    ✅ {profile.get('full_name', username)} - {profile.get('followers_count', 0):,} followers")
            return profile

        except json.JSONDecodeError:
            self.errors.append(f"@{username}: Invalid JSON response")
            return None
        except Exception as e:
            self.errors.append(f"@{username}: {str(e)}")
            return None

    def _parse_profile(self, user: dict, username: str) -> Dict[str, Any]:
        """Parse Instagram user data into structured format."""
        profile = {
            "instagram_username": username,
            "instagram_url": f"https://www.instagram.com/{username}/",
            "scraped_at": datetime.now().isoformat(),
            "source": "instagram_api",
        }

        # Basic info
        profile["full_name"] = user.get("full_name", "")
        profile["bio"] = user.get("biography", "")
        profile["is_private"] = user.get("is_private", False)
        profile["is_verified"] = user.get("is_verified", False)
        profile["is_business_account"] = user.get("is_business_account", False)
        profile["is_professional_account"] = user.get("is_professional_account", False)
        profile["business_category"] = user.get("business_category_name", "")
        profile["category"] = user.get("category_name", "")
        profile["profile_pic_url"] = user.get("profile_pic_url_hd") or user.get("profile_pic_url", "")

        # Follower counts
        edge_followed = user.get("edge_followed_by", {})
        profile["followers_count"] = edge_followed.get("count", 0) if isinstance(edge_followed, dict) else 0

        edge_follow = user.get("edge_follow", {})
        profile["following_count"] = edge_follow.get("count", 0) if isinstance(edge_follow, dict) else 0

        # Posts count
        edge_posts = user.get("edge_owner_to_timeline_media", {})
        profile["posts_count"] = edge_posts.get("count", 0) if isinstance(edge_posts, dict) else 0

        # External URL
        profile["external_url"] = user.get("external_url", "")
        profile["external_url_title"] = user.get("external_url_title", "")

        # Bio links
        bio_links = user.get("bio_links", [])
        if bio_links:
            profile["bio_links"] = [link.get("url", "") for link in bio_links if isinstance(link, dict)]
        else:
            profile["bio_links"] = []

        # Business contact info
        profile["business_email"] = user.get("business_email", "")
        profile["business_phone_number"] = user.get("business_phone_number", "")
        profile["business_contact_method"] = user.get("business_contact_method", "")

        # Recent posts (first 12)
        posts_data = []
        edges = edge_posts.get("edges", []) if isinstance(edge_posts, dict) else []
        for edge in edges[:12]:
            node = edge.get("node", {})
            if node:
                posts_data.append({
                    "id": node.get("id", ""),
                    "shortcode": node.get("shortcode", ""),
                    "url": f"https://www.instagram.com/p/{node.get('shortcode', '')}/",
                    "caption": (node.get("edge_media_to_caption", {}).get("edges", [{}])[0].get("node", {}).get("text", "")[:200]) if node.get("edge_media_to_caption") else "",
                    "likes": node.get("edge_liked_by", {}).get("count", 0) if isinstance(node.get("edge_liked_by"), dict) else 0,
                    "comments": node.get("edge_media_to_comment", {}).get("count", 0) if isinstance(node.get("edge_media_to_comment"), dict) else 0,
                    "is_video": node.get("is_video", False),
                    "timestamp": node.get("taken_at_timestamp", 0),
                    "display_url": node.get("display_url", ""),
                })
        profile["recent_posts"] = posts_data

        return profile

    def scrape_from_file(self, filepath: str) -> List[Dict[str, Any]]:
        """Scrape multiple profiles from a file containing usernames/URLs."""
        path = Path(filepath)
        if not path.exists():
            print(f"❌ File not found: {filepath}")
            return []

        usernames = set()
        with open(filepath, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#"):
                    continue
                # Extract username from URL or direct username
                username = self._extract_username_from_url(line) or line.lstrip("@").strip()
                if username:
                    usernames.add(username.lower())

        print(f"📁 Loaded {len(usernames)} unique usernames from {filepath}\n")

        for i, username in enumerate(sorted(usernames), 1):
            print(f"[{i}/{len(usernames)}]", end=" ")
            result = self.scrape_profile(username)
            if result:
                self.results.append(result)

        return self.results

    def scrape_from_google_maps_data(self, gm_data: List[Dict]) -> List[Dict[str, Any]]:
        """Scrape Instagram profiles from Google Maps store data."""
        # Extract potential Instagram usernames/URLs
        usernames = set()
        store_map = {}  # username -> store data for merging

        for store in gm_data:
            # Check website for Instagram link
            website = store.get("website", "")
            if website and "instagram" in website.lower():
                username = self._extract_username_from_url(website)
                if username:
                    usernames.add(username)
                    store_map[username] = store
                    continue

            # Check if name looks like an Instagram handle
            name = store.get("name", "")
            if name.startswith("@"):
                usernames.add(name[1:].lower().strip())
                store_map[name[1:].lower().strip()] = store
                continue

            # Try to search Instagram by store name
            clean_name = re.sub(r'[^\w\s]', '', name).strip().lower().replace(" ", "_")[:30]
            if clean_name and len(clean_name) > 2:
                usernames.add(clean_name)
                store_map[clean_name] = store

        print(f"🔗 Found {len(usernames)} potential Instagram accounts to scrape\n")

        for i, username in enumerate(sorted(usernames), 1):
            print(f"[{i}/{len(usernames)}]", end=" ")
            result = self.scrape_profile(username)
            if result:
                # Merge with Google Maps data
                store_data = store_map.get(username, {})
                merged = {**store_data, **result}
                if not merged.get("name") and result.get("full_name"):
                    merged["name"] = result["full_name"]
                self.results.append(merged)

        return self.results

    def enrich_with_instagram_search(self, store_name: str) -> Optional[str]:
        """Try to find Instagram username by searching."""
        # This uses web search to find Instagram link
        search_query = f"{store_name} site:instagram.com Kuwait"
        print(f"  🔎 Web search: {search_query}")
        # Note: Requires search API implementation
        # For now, return None - can be implemented with SerpAPI or similar
        return None

    def save_results(self, filepath: str = None):
        """Save results to JSON file."""
        if not filepath:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filepath = f"data/instagram_profiles_{timestamp}.json"

        Path(filepath).parent.mkdir(parents=True, exist_ok=True)
        with open(filepath, "w", encoding="utf-8") as f:
            json.dump(self.results, f, ensure_ascii=False, indent=2)

        print(f"\n💾 Saved {len(self.results)} profiles to {filepath}")
        if self.errors:
            error_file = filepath.replace(".json", "_errors.json")
            with open(error_file, "w", encoding="utf-8") as f:
                json.dump(self.errors, f, ensure_ascii=False, indent=2)
            print(f"⚠️ Saved {len(self.errors)} errors to {error_file}")

        return filepath

    def close(self):
        """Close HTTP client."""
        self.client.close()


def main():
    parser = argparse.ArgumentParser(description="Instagram Profile Scraper for Kuwait Stores")
    parser.add_argument("--username", type=str, help="Single username to scrape")
    parser.add_argument("--file", type=str, help="File with usernames/URLs")
    parser.add_argument("--enrich", type=str, help="Enrich Google Maps JSON data")
    parser.add_argument("--delay", type=float, default=3.0, help="Delay between requests")
    parser.add_argument("--output", type=str, help="Output file path")
    parser.add_argument("--desktop", action="store_true", help="Use desktop user agent")

    args = parser.parse_args()

    scraper = InstagramProfileScraper(
        delay=args.delay,
        use_mobile_ua=not args.desktop
    )

    try:
        if args.username:
            print(f"🚀 Scraping single profile: @{args.username}")
            result = scraper.scrape_profile(args.username)
            if result:
                scraper.results.append(result)

        elif args.file:
            print(f"🚀 Scraping from file: {args.file}")
            scraper.scrape_from_file(args.file)

        elif args.enrich:
            print(f"🚀 Enriching Google Maps data: {args.enrich}")
            with open(args.enrich, "r", encoding="utf-8") as f:
                gm_data = json.load(f)
            scraper.scrape_from_google_maps_data(gm_data)

        else:
            print("❌ Please specify --username, --file, or --enrich")
            return

        scraper.save_results(args.output)
        print(f"\n✅ Done! Scraped {len(scraper.results)} profiles.")

    finally:
        scraper.close()


if __name__ == "__main__":
    main()
