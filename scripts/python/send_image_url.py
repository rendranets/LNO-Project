#!/usr/bin/env python3
"""
Python Helper Script: Send Image from Web URL via wa-bot API
Target URL: http://localhost:3001/send
"""

import json
import sys
import urllib.request

DEFAULT_API_URL = "http://localhost:3001/send"

def send_image_url(to, image_url, caption="", api_url=DEFAULT_API_URL):
    payload = {
        "to": to,
        "imageUrl": image_url,
        "message": caption
    }
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        api_url,
        data=data,
        headers={"Content-Type": "application/json"}
    )
    
    try:
        with urllib.request.urlopen(req) as response:
            result = json.loads(response.read().decode("utf-8"))
            print("✅ Image URL Sent Successfully!")
            print(json.dumps(result, indent=2))
            return result
    except urllib.error.HTTPError as e:
        error_body = e.read().decode("utf-8")
        print(f"❌ HTTP Error ({e.code}): {error_body}")
    except Exception as e:
        print(f"❌ Error sending image URL: {e}")

if __name__ == "__main__":
    if len(sys.argv) > 2:
        recipient = sys.argv[1]
        img_url = sys.argv[2]
        cap = " ".join(sys.argv[3:]) if len(sys.argv) > 3 else ""
        send_image_url(recipient, img_url, cap)
    else:
        print("Usage: python send_image_url.py <phone_or_group> <image_url> [caption]")
        print("Example: python send_image_url.py 081388852539 https://example.com/banner.png 'Check this out!'")
