#!/usr/bin/env python3
"""
Kuwait Store Data Pipeline
===========================
Complete pipeline for scraping and enriching Kuwait store data.
Combines multiple data sources:
  1. Google Maps (store locations, phone, website, address)
  2. Website crawling (Instagram links, emails, WhatsApp)
  3. Instagram API (followers, bio, posts, business info)

Usage:
    # Full pipeline
    python pipeline.py --full --area "السالمية"

    # Google Maps only
    python pipeline.py --google-maps --all-areas

    # Enrich existing data with Instagram
    python pipeline.py --enrich-insta data/google_maps_stores.json

    # Full pipeline with all areas and categories
    python pipeline.py --full-pipeline
"""

import json
import asyncio
import argparse
from pathlib import Path
from datetime import datetime
from typing import List, Dict, Any, Optional

# Import scrapers
from google_maps_scraper import GoogleMapsKuwaitScraper
from instagram_scraper import InstagramProfileScraper
from website_extractor import WebsiteDataExtractor


class KuwaitStorePipeline:
    """Complete data pipeline for Kuwait store enrichment."""

    def __init__(self, output_dir: str = "data"):
        self.output_dir = Path(output_dir)
        self.output_dir.mkdir(parents=True, exist_ok=True)
        self.pipeline_log = []

    def log(self, message: str):
        """Log pipeline progress."""
        timestamp = datetime.now().strftime("%H:%M:%S")
        log_entry = f"[{timestamp}] {message}"
        self.pipeline_log.append(log_entry)
        print(log_entry)

    async def run_google_maps_phase(
        self,
        area: str = None,
        query: str = "متجر",
        all_areas: bool = False,
        max_results: int = 50,
    ) -> List[Dict[str, Any]]:
        """Phase 1: Scrape Google Maps for store data."""
        self.log("=" * 50)
        self.log("PHASE 1: Google Maps Scraping")
        self.log("=" * 50)

        scraper = GoogleMapsKuwaitScraper(headless=True, delay=2.0)

        if all_areas:
            results = await scraper.scrape_all_areas(query, max_results)
        elif area:
            results = await scraper.scrape_area(area, query, max_results)
        else:
            results = await scraper.scrape_area("الكويت", query, max_results)

        # Save intermediate results
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filepath = self.output_dir / f"phase1_gmaps_{timestamp}.json"
        scraper.save_results(str(filepath))

        self.log(f"✅ Phase 1 complete: {len(results)} stores found")
        return results

    def run_website_extraction_phase(self, stores: List[Dict]) -> List[Dict[str, Any]]:
        """Phase 2: Extract Instagram/contact info from store websites."""
        self.log("\n" + "=" * 50)
        self.log("PHASE 2: Website Data Extraction")
        self.log("=" * 50)

        # Filter stores with websites
        stores_with_websites = [s for s in stores if s.get("website")]
        self.log(f"📊 {len(stores_with_websites)} stores have websites")

        if not stores_with_websites:
            self.log("⚠️ No websites to crawl, skipping Phase 2")
            return stores

        extractor = WebsiteDataExtractor(delay=2.0)

        for i, store in enumerate(stores_with_websites[:50], 1):  # Limit to 50 for speed
            self.log(f"[{i}/{min(50, len(stores_with_websites))}] {store.get('name', 'Unknown')}")
            extracted = extractor.extract_from_url(store["website"])
            if extracted:
                # Merge extracted data
                for key, value in extracted.items():
                    if key not in store or not store[key]:
                        store[key] = value

        # Save
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filepath = self.output_dir / f"phase2_website_{timestamp}.json"
        with open(filepath, "w", encoding="utf-8") as f:
            json.dump(stores, f, ensure_ascii=False, indent=2)

        # Count Instagram links found
        with_insta = sum(1 for s in stores if s.get("instagram_username"))
        self.log(f"✅ Phase 2 complete: {with_insta} Instagram links found")

        extractor.close()
        return stores

    def run_instagram_phase(self, stores: List[Dict]) -> List[Dict[str, Any]]:
        """Phase 3: Scrape Instagram profiles."""
        self.log("\n" + "=" * 50)
        self.log("PHASE 3: Instagram Profile Scraping")
        self.log("=" * 50)

        # Get unique Instagram usernames
        usernames = set()
        username_to_store = {}

        for store in stores:
            # Check explicit Instagram username
            insta_user = store.get("instagram_username", "")
            if insta_user:
                usernames.add(insta_user.lower())
                username_to_store[insta_user.lower()] = store
                continue

            # Check Instagram URL
            insta_url = store.get("instagram_url", "")
            if insta_url:
                match = __import__('re').search(r"instagram\.com/([^/?\s]+)", insta_url)
                if match:
                    username = match.group(1).lower()
                    usernames.add(username)
                    username_to_store[username] = store

            # Try store name as username
            name = store.get("name", "").lower().replace(" ", "_")[:30]
            if name and len(name) > 2:
                usernames.add(name)
                username_to_store[name] = store

        self.log(f"📊 {len(usernames)} unique Instagram accounts to scrape")

        if not usernames:
            self.log("⚠️ No Instagram accounts to scrape, skipping Phase 3")
            return stores

        scraper = InstagramProfileScraper(delay=3.0)

        try:
            successful_scrapes = 0
            for i, username in enumerate(sorted(usernames), 1):
                self.log(f"[{i}/{len(usernames)}] Scraping @{username}")
                result = scraper.scrape_profile(username)
                if result:
                    successful_scrapes += 1
                    # Merge with store data
                    store = username_to_store.get(username, {})
                    store.update(result)
                    # Ensure name is set
                    if not store.get("name") and result.get("full_name"):
                        store["name"] = result["full_name"]
        finally:
            scraper.close()

        # Save
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filepath = self.output_dir / f"phase3_instagram_{timestamp}.json"
        with open(filepath, "w", encoding="utf-8") as f:
            json.dump(stores, f, ensure_ascii=False, indent=2)

        self.log(f"✅ Phase 3 complete: {successful_scrapes} profiles scraped")
        return stores

    def run_data_cleaning(self, stores: List[Dict]) -> List[Dict[str, Any]]:
        """Phase 4: Clean and normalize data."""
        self.log("\n" + "=" * 50)
        self.log("PHASE 4: Data Cleaning & Normalization")
        self.log("=" * 50)

        cleaned = []
        for store in stores:
            cleaned_store = self._clean_store_record(store)
            if cleaned_store.get("name") or cleaned_store.get("instagram_username"):
                cleaned.append(cleaned_store)

        self.log(f"✅ Phase 4 complete: {len(cleaned)} valid records")
        return cleaned

    def _clean_store_record(self, store: Dict) -> Dict[str, Any]:
        """Clean and normalize a single store record."""
        cleaned = {}

        # Required fields
        cleaned["name"] = self._clean_text(store.get("name", ""))
        if not cleaned["name"] and store.get("full_name"):
            cleaned["name"] = self._clean_text(store["full_name"])

        # Instagram
        cleaned["instagram_username"] = store.get("instagram_username", "")
        cleaned["instagram_url"] = store.get("instagram_url", "")
        if cleaned["instagram_username"] and not cleaned["instagram_url"]:
            cleaned["instagram_url"] = f"https://www.instagram.com/{cleaned['instagram_username']}/"

        # Category
        cleaned["category"] = self._detect_category(store)
        cleaned["subcategory"] = ""

        # Stats
        cleaned["followers_count"] = self._parse_number(store.get("followers_count"))
        cleaned["following_count"] = self._parse_number(store.get("following_count"))
        cleaned["posts_count"] = self._parse_number(store.get("posts_count"))

        # Bio
        cleaned["bio"] = self._clean_text(store.get("bio", store.get("biography", "")))

        # Business flags
        cleaned["is_business_account"] = bool(store.get("is_business_account"))
        cleaned["is_verified"] = bool(store.get("is_verified"))
        cleaned["business_category"] = store.get("business_category", store.get("category", ""))

        # Profile pic
        cleaned["profile_pic_url"] = store.get("profile_pic_url", store.get("profile_pic_url_hd", ""))

        # Contact
        cleaned["phone"] = store.get("phone", store.get("business_phone_number", ""))
        cleaned["email"] = store.get("email", store.get("business_email", ""))
        cleaned["website"] = store.get("website", store.get("external_url", ""))
        cleaned["whatsapp_link"] = store.get("whatsapp_link", "")

        # Social links
        social = store.get("social_links", {})
        if isinstance(social, dict):
            cleaned["social_links"] = social
        else:
            cleaned["social_links"] = {}

        # Location
        cleaned["address"] = self._clean_text(store.get("address", ""))
        cleaned["area"] = store.get("area", "")
        cleaned["governorate"] = store.get("governorate", "")
        cleaned["country"] = store.get("country", "Kuwait")
        cleaned["latitude"] = store.get("latitude", "")
        cleaned["longitude"] = store.get("longitude", "")

        # Google Maps data
        cleaned["google_maps_url"] = store.get("google_maps_url", "")
        cleaned["google_maps_place_id"] = store.get("google_maps_place_id", "")
        cleaned["google_maps_rating"] = store.get("google_maps_rating", "")
        cleaned["google_maps_review_count"] = self._parse_number(store.get("google_maps_review_count"))

        # Source
        cleaned["source"] = store.get("source", "pipeline")
        cleaned["source_url"] = store.get("source_url", "")
        cleaned["status"] = "active" if cleaned.get("name") else "pending"

        # Metadata
        cleaned["scraped_at"] = store.get("scraped_at", datetime.now().isoformat())
        cleaned["updated_at"] = datetime.now().isoformat()

        return cleaned

    def _clean_text(self, text: str) -> str:
        """Clean text field."""
        if not text:
            return ""
        text = str(text).strip()
        # Remove excessive whitespace
        text = " ".join(text.split())
        return text[:2000]  # Limit length

    def _parse_number(self, value) -> int:
        """Parse a number value."""
        if value is None:
            return 0
        if isinstance(value, (int, float)):
            return int(value)
        if isinstance(value, str):
            # Remove commas and spaces
            clean = value.replace(",", "").replace(" ", "").strip()
            try:
                return int(float(clean))
            except ValueError:
                return 0
        return 0

    def _detect_category(self, store: Dict) -> str:
        """Auto-detect category from store data."""
        text_to_analyze = " ".join([
            store.get("name", ""),
            store.get("bio", ""),
            store.get("business_category", ""),
            store.get("category", ""),
            store.get("website_description", ""),
        ]).lower()

        category_keywords = {
            "clothing": ["ملابس", "fashion", "style", "boutique", "apparel", "fashion"],
            "abayas": ["عباية", "عبايات", "abaya"],
            "perfumes": ["عطر", "عطور", "perfume", "fragrance", "oud", "بخور"],
            "shoes": ["حذاء", "أحذية", "shoe", "footwear", "boots"],
            "accessories": ["إكسسوار", "اكسسوار", "accessory", "accessories"],
            "furniture": ["أثاث", "furniture", "sofa", "chair", "table"],
            "restaurants": ["مطعم", "restaurant", "food", "cafe", "كافيه", "catering"],
            "sweets": ["حلو", "حلويات", "cake", "bakery", "chocolate", "sweet"],
            "electronics": ["إلكترون", "electronics", "gadget", "device"],
            "mobile-phones": ["موبايل", "هاتف", "mobile", "phone", "iphone", "samsung"],
            "cosmetics": ["مكياج", "makeup", "cosmetic", "beauty", "skin", "عناية"],
            "bags": ["حقيبة", "شنطة", "bag", "handbag", "backpack"],
            "watches": ["ساعة", "ساعات", "watch", "timepiece"],
            "sports": ["رياضة", "sport", "fitness", "gym"],
            "toys": ["لعبة", "ألعاب", "toy", "games"],
            "books": ["كتاب", "كتب", "book", "library"],
            "flowers": ["زهور", "ورد", "flower", "bouquet"],
            "eyewear": ["نظارات", "eyewear", "glasses", "optical"],
            "photography": ["تصوير", "صور", "photography", "camera"],
            "decor": ["ديكور", "decor", "interior", "home decor"],
            "jewelry": ["مجوهرات", "ذهب", "jewelry", "gold", "silver"],
            "baby-supplies": ["أطفال", "baby", "kids", "child"],
            "health-beauty": ["صحة", "health", "spa", "salon", "barber"],
            "stationery": ["قرطاسية", "stationery", "paper", "pen"],
            "home-tools": ["أدوات", "tools", "hardware"],
            "automotive": ["سيارة", "car", "auto", "tire", "oil"],
            "handcrafts": ["حرف", "handcraft", "handmade", "craft"],
            "ecommerce": ["متجر", "shop", "store", "online", "تسوق"],
        }

        for category, keywords in category_keywords.items():
            for keyword in keywords:
                if keyword in text_to_analyze:
                    return category

        return "other"

    def generate_final_report(self, stores: List[Dict]) -> Dict[str, Any]:
        """Generate pipeline summary report."""
        report = {
            "generated_at": datetime.now().isoformat(),
            "total_stores": len(stores),
            "with_instagram": sum(1 for s in stores if s.get("instagram_username")),
            "with_phone": sum(1 for s in stores if s.get("phone")),
            "with_email": sum(1 for s in stores if s.get("email")),
            "with_website": sum(1 for s in stores if s.get("website")),
            "by_category": {},
            "by_area": {},
            "by_source": {},
            "pipeline_log": self.pipeline_log,
        }

        for store in stores:
            cat = store.get("category", "unknown")
            report["by_category"][cat] = report["by_category"].get(cat, 0) + 1

            area = store.get("area", "unknown")
            report["by_area"][area] = report["by_area"].get(area, 0) + 1

            source = store.get("source", "unknown")
            report["by_source"][source] = report["by_source"].get(source, 0) + 1

        return report

    async def run_full_pipeline(
        self,
        area: str = None,
        query: str = "متجر",
        all_areas: bool = False,
    ) -> List[Dict[str, Any]]:
        """Run the complete pipeline."""
        self.log("🚀 Starting Kuwait Store Data Pipeline")
        self.log(f"   Output directory: {self.output_dir}")

        # Phase 1: Google Maps
        stores = await self.run_google_maps_phase(area, query, all_areas)

        if not stores:
            self.log("❌ No stores found in Phase 1, aborting")
            return []

        # Phase 2: Website Extraction
        stores = self.run_website_extraction_phase(stores)

        # Phase 3: Instagram Scraping
        stores = self.run_instagram_phase(stores)

        # Phase 4: Data Cleaning
        stores = self.run_data_cleaning(stores)

        # Save final results
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        final_path = self.output_dir / f"final_stores_{timestamp}.json"
        with open(final_path, "w", encoding="utf-8") as f:
            json.dump(stores, f, ensure_ascii=False, indent=2)

        # Save report
        report = self.generate_final_report(stores)
        report_path = self.output_dir / f"report_{timestamp}.json"
        with open(report_path, "w", encoding="utf-8") as f:
            json.dump(report, f, ensure_ascii=False, indent=2)

        self.log("\n" + "=" * 50)
        self.log("PIPELINE COMPLETE!")
        self.log("=" * 50)
        self.log(f"📊 Total stores: {len(stores)}")
        self.log(f"📸 With Instagram: {report['with_instagram']}")
        self.log(f"📞 With phone: {report['with_phone']}")
        self.log(f"📧 With email: {report['with_email']}")
        self.log(f"🌐 With website: {report['with_website']}")
        self.log(f"💾 Final data: {final_path}")
        self.log(f"📋 Report: {report_path}")

        return stores


async def main():
    parser = argparse.ArgumentParser(description="Kuwait Store Data Pipeline")
    parser.add_argument("--full", action="store_true", help="Run full pipeline")
    parser.add_argument("--full-pipeline", action="store_true", help="Run complete pipeline")
    parser.add_argument("--google-maps", action="store_true", help="Run Google Maps phase only")
    parser.add_argument("--website", action="store_true", help="Run website extraction phase")
    parser.add_argument("--enrich-insta", type=str, help="Enrich with Instagram (provide JSON file)")
    parser.add_argument("--area", type=str, help="Target area")
    parser.add_argument("--query", type=str, default="متجر", help="Search query")
    parser.add_argument("--all-areas", action="store_true", help="Scrape all areas")
    parser.add_argument("--max", type=int, default=50, help="Max results")
    parser.add_argument("--output", type=str, default="data", help="Output directory")

    args = parser.parse_args()

    pipeline = KuwaitStorePipeline(output_dir=args.output)

    if args.full or args.full_pipeline:
        await pipeline.run_full_pipeline(args.area, args.query, args.all_areas)
    elif args.google_maps:
        await pipeline.run_google_maps_phase(args.area, args.query, args.all_areas, args.max)
    elif args.enrich_insta:
        with open(args.enrich_insta, "r", encoding="utf-8") as f:
            stores = json.load(f)
        pipeline.run_instagram_phase(stores)
    else:
        print("❌ Please specify --full, --google-maps, or --enrich-insta")
        print("Run with --full-pipeline for complete pipeline")


if __name__ == "__main__":
    asyncio.run(main())
