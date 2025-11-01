import os
import pandas as pd
from dotenv import load_dotenv
load_dotenv()

import requests
import re
import threading
from bs4 import BeautifulSoup
import json
from hashlib import sha1
import time
import sys
from requests.exceptions import RequestException

# ---------- Config ----------
EXCEL_FILE_PATH = os.environ.get('CSV_PATH') or (sys.argv[1] if len(sys.argv) > 1 else "trolley.xlsx")
API_BASE = os.environ.get('API_BASE', 'http://localhost:5000/api')
THREAD_COUNT = int(os.environ.get('THREAD_COUNT', '64')) 
POSTED_CACHE = os.path.join(os.path.dirname(__file__), 'posted.json')
HEADERS = {"User-Agent": os.environ.get('USER_AGENT', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)')}
MIN_DISCOUNT_PERCENT = float(os.environ.get('MIN_DISCOUNT_PERCENT', '15'))
MAX_RETRIES = int(os.environ.get('HTTP_MAX_RETRIES', '3'))
RETRY_BACKOFF_SEC = float(os.environ.get('HTTP_RETRY_BACKOFF', '1.5'))

# --- Telegram Config ---
TELEGRAM_BOT_TOKEN = os.environ.get('TELEGRAM_BOT_TOKEN', 'YOUR_BOT_TOKEN_HERE') 
TELEGRAM_CHAT_ID = os.environ.get('TELEGRAM_CHAT_ID', 'YOUR_CHAT_ID_HERE')
TELEGRAM_API_URL = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage"

# ---------- Helpers ----------
def load_posted_cache():
    if os.path.exists(POSTED_CACHE):
        try:
            with open(POSTED_CACHE, 'r', encoding='utf-8') as f:
                return set(json.load(f))
        except Exception:
            return set()
    return set()

def save_posted_cache(s):
    try:
        with open(POSTED_CACHE, 'w', encoding='utf-8') as f:
            json.dump(list(s), f, ensure_ascii=False, indent=2)
    except Exception as e:
        print("Error saving posted cache:", e)

def make_id_for_row(row):
    url = (row.get('Product Link') or row.get('url') or '').strip()
    if url:
        return sha1(url.encode('utf-8')).hexdigest()
    title = (row.get('Product Name') or row.get('title') or '')
    store = (row.get('Store') or row.get('store') or '')
    return sha1((title + '|' + store).encode('utf-8')).hexdigest()

def extract_coupon_info(soup):
    try:
        coupon_span = soup.find("span", class_="couponLabelText")
        if coupon_span:
            return coupon_span.text.strip()
        flat_coupon = soup.find("span", string=re.compile(r"Save\s*₹?\s*\d+", re.IGNORECASE))
        if flat_coupon:
            return flat_coupon.text.strip()
        percent_coupon = soup.find("span", string=re.compile(r"Save\s*\d+\s*%", re.IGNORECASE))
        if percent_coupon:
            return percent_coupon.text.strip()
        return None
    except Exception as e:
        print(f"Error extracting coupon info: {e}")
        return None

def is_product_unavailable(soup):
    availability = soup.select_one("#availability")
    return availability and "currently unavailable" in availability.text.lower()

def extract_image_from_soup(soup):
    """**RE-IMPLEMENTED:** Fast extraction using primary tags."""
    try:
        # 1. Open Graph meta tag (Fastest and most reliable standard)
        meta_og = soup.find('meta', property='og:image')
        if meta_og and meta_og.get('content'):
            return meta_og['content'].strip()

        # 2. Amazon-specific landingImage data
        landing = soup.find('img', id='landingImage')
        if landing:
            # data-old-hires often has the high-res URL
            old = landing.get('data-old-hires')
            if old and old.strip():
                return old.strip()
            # fallback to dynamic image JSON (grab first URL)
            dyn = landing.get('data-a-dynamic-image')
            if dyn:
                m = re.search(r'(https?://[^"\']+\.(?:jpg|jpeg|png))', dyn)
                if m:
                    return m.group(1)
            
    except Exception as e:
        # print("Error extracting image from soup:", e) # Suppress detailed errors to focus on speed
        pass
    return ''

def get_latest_price(product_link):
    """Returns (price: float or None, coupon_info: str|None, image_url: str)"""
    attempts = 0
    last_err = None
    while attempts < MAX_RETRIES:
        try:
            resp = requests.get(product_link, headers=HEADERS, timeout=10)
            if resp.status_code == 200:
                soup = BeautifulSoup(resp.text, "html.parser")

                if is_product_unavailable(soup):
                    print("Product unavailable:", product_link)
                    return None, None, ''
                
                # Extract price
                price_div = soup.find('div', id='corePriceDisplay_desktop_feature_div')
                price_val = None
                if price_div:
                    price_whole = price_div.find("span", {"class": "a-price-whole"})
                    price_fraction = price_div.find("span", {"class": "a-price-fraction"})
                    if price_whole:
                        price_text = price_whole.text.strip().replace(",", "")
                        if price_fraction and price_fraction.text.strip().isdigit():
                            price_text += "." + price_fraction.text.strip()
                        else:
                            price_text += ".00"
                        price_text = re.sub(r'[^0-9.]', '', price_text)
                        if price_text.count(".") > 1:
                            price_text = price_text.replace(".", "", price_text.count(".") - 1)
                        try:
                            price_val = float(price_text)
                        except:
                            price_val = None

                # Extract coupon info
                coupon_info = extract_coupon_info(soup)
                
                # --- NEW/RE-ADDED: Extract image URL ---
                image_url = extract_image_from_soup(soup)

                return price_val, coupon_info, image_url
            else:
                last_err = f"HTTP {resp.status_code}"
                print(f"Warning: non-200 response {resp.status_code} for {product_link}")
                if resp.status_code in (404, 410):
                    return None, None, ''
        except RequestException as e:
            last_err = str(e)
            print(f"Network error fetching price (attempt {attempts+1}/{MAX_RETRIES}): {e}")
            sleep_time = (RETRY_BACKOFF_SEC * (2 ** attempts))
            time.sleep(sleep_time)
        except Exception as e:
            last_err = str(e)
            print(f"Unexpected error fetching price: {e}")
            time.sleep(RETRY_BACKOFF_SEC)
        attempts += 1

    print(f"Error fetching price after {MAX_RETRIES} attempts: {last_err}")
    return None, None, ''

def clean_price(price_str):
    if isinstance(price_str, str):
        price_str = re.sub(r'[^0-9.]', '', price_str)
    try:
        return float(price_str) if price_str not in (None, '') else None
    except:
        return None
        
# --- NEW FUNCTION: Send Telegram Notification ---
def send_telegram_message(deal_obj):
    """Formats the deal and sends it via the Telegram Bot API."""
    if not TELEGRAM_BOT_TOKEN or not TELEGRAM_CHAT_ID or TELEGRAM_BOT_TOKEN == 'YOUR_BOT_TOKEN_HERE':
        return

    def escape_markdown_v2(text):
        if text is None:
            return ""
        return str(text).replace('\\', '\\\\')\
                       .replace('_', '\\_')\
                       .replace('*', '\\*')\
                       .replace('[', '\\[')\
                       .replace(']', '\\]')\
                       .replace('(', '\\(')\
                       .replace(')', '\\)')\
                       .replace('~', '\\~')\
                       .replace('`', '\\`')\
                       .replace('>', '\\>')\
                       .replace('#', '\\#')\
                       .replace('+', '\\+')\
                       .replace('-', '\\-')\
                       .replace('=', '\\=')\
                       .replace('|', '\\|')\
                       .replace('{', '\\{')\
                       .replace('}', '\\}')\
                       .replace('.', '\\.')\
                       .replace('!', '\\!')
    
    title = escape_markdown_v2(deal_obj.get('title', 'New Deal'))
    price = deal_obj.get('price', 'N/A')
    old_price = deal_obj.get('oldPrice', 'N/A')
    store = escape_markdown_v2(deal_obj.get('store', 'Store'))
    
    price_str = escape_markdown_v2(f"{price}")
    old_price_str = escape_markdown_v2(f"{old_price}")
    url = deal_obj.get('url', '#')

    discount_percent = 0
    if old_price and price and old_price > 0:
        discount_percent = round(((old_price - price) / old_price) * 100, 2)
    
    discount_str = escape_markdown_v2(f"{discount_percent}")

    message = (
        f"🔥 *HOT DEAL ALERT \\({discount_str}\\% OFF\\)* 🔥\n\n"
        f"*{title}*\n"
        f"🏷️ *New Price:* ₹{price_str}\n"
        f"❌ *Old Price:* ~₹{old_price_str}~\n"
        f"🛍️ *Store:* {store}\n\n"
        f"[➡️ Shop Now!]({url})"
    )

    payload = {
        'chat_id': TELEGRAM_CHAT_ID,
        'text': message,
        'parse_mode': 'MarkdownV2', 
        'disable_web_page_preview': False
    }

    try:
        requests.post(TELEGRAM_API_URL, data=payload, timeout=5).raise_for_status() 
        print(f"Sent Telegram notification for: {title}")
    except requests.exceptions.RequestException as e:
        print(f"Error sending Telegram message: {e}")
        
# ---------- Core ----------
posted = load_posted_cache()
posted_changed = False
lock = threading.Lock()

def post_to_backend_and_log(deal_obj):
    try:
        resp = requests.post(f"{API_BASE}/deals", json=deal_obj, timeout=10)
        
        if resp.status_code in (200, 201):
            print("Posted to backend:", deal_obj.get('title'))
            send_telegram_message(deal_obj) 
        else:
            print("Backend POST failed:", resp.status_code, resp.text)
    except Exception as e:
        print("Error posting to backend:", e)


def process_product(row):
    global posted_changed
    try:
        title = row.get("Product Name") or row.get("title") or 'Unknown'
        previous_price = clean_price(row.get("Discounted Price") or row.get("prev_price") or row.get("previous_price"))
        product_link = (row.get("Product Link") or row.get("url") or '').strip()

        # Get latest price, coupon info, AND image_url
        latest_price, coupon_info, image_url_scraped = None, None, ''
        
        # Read the existing image URL from the Excel file (for fallback)
        image_url_excel = (row.get("Image") or row.get("image") or '')

        # Only scrape if there is a product link
        if product_link:
            latest_price, coupon_info, image_url_scraped = get_latest_price(product_link)
        else:
            latest_price = clean_price(row.get("Current Price") or row.get("price"))

        if latest_price is None:
            return

        effective_price = latest_price
        coupon_note = ""
        if coupon_info:
            flat_match = re.search(r'₹\s?(\d+)', coupon_info.replace(",", ""))
            percent_match = re.search(r'(\d+)%', coupon_info)
            if flat_match:
                c = float(flat_match.group(1))
                effective_price = max(0, effective_price - c)
                coupon_note = f"Coupon: ₹{c} off"
            elif percent_match:
                p = float(percent_match.group(1))
                effective_price = effective_price * (1 - p/100.0)
                coupon_note = f"Coupon: {p}% off"

        if previous_price is not None and previous_price > 0:
            discount_percent = ((previous_price - effective_price) / previous_price) * 100
            discount_percent = round(discount_percent, 2)
        else:
            discount_percent = 0.0

        if discount_percent < MIN_DISCOUNT_PERCENT:
            return

        # Use scraped URL if successful, otherwise fall back to Excel URL
        final_image_url = image_url_scraped or image_url_excel
        
        deal = {
            "title": title,
            "store": row.get("Store") or row.get("store") or '',
            "price": round(effective_price, 2),
            "oldPrice": round(previous_price, 2) if previous_price else None,
            "url": product_link,
            "image": final_image_url, # Now uses the best available URL
            "tags": (row.get("Tags") or row.get("tags") or '').split(',') if row.get("Tags") or row.get("tags") else []
        }

        row_id = make_id_for_row(row)
        with lock:
            if row_id in posted:
                print("Skipping duplicate:", title)
                return
            posted.add(row_id)
            posted_changed = True

        # Post to backend and send notification
        post_to_backend_and_log(deal)

    except Exception as e:
        print("Error processing product:", e)

def process_chunk(chunk):
    threads = []
    for index, row in chunk.iterrows():
        t = threading.Thread(target=process_product, args=(row,))
        threads.append(t)
        t.start()
        if len(threads) >= THREAD_COUNT:
            for th in threads:
                th.join()
            threads = []
    for th in threads:
        th.join()

def monitor_prices_once():
    try:
        df = pd.read_excel(EXCEL_FILE_PATH, engine='openpyxl')
        if df.empty:
            print("No rows in excel.")
            return
        process_chunk(df)
    except Exception as e:
        print("Error reading Excel:", e)

if __name__ == "__main__":
    print("Tracker starting. Reading:", EXCEL_FILE_PATH)
    start_time = time.time()
    monitor_prices_once()
    end_time = time.time()
    
    if posted_changed:
        save_posted_cache(posted)
        print("Saved posted cache.")
        
    print(f"Tracker finished in {end_time - start_time:.2f} seconds.")