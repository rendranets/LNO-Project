#!/usr/bin/env python3
"""
Python Helper Script: Fetch Joined WhatsApp Groups via wa-bot API
Target URL: http://localhost:3001/groups
"""

import json
import urllib.request

DEFAULT_API_URL = "http://localhost:3001/groups"

def get_joined_groups(api_url=DEFAULT_API_URL):
    req = urllib.request.Request(api_url)
    
    try:
        with urllib.request.urlopen(req) as response:
            result = json.loads(response.read().decode("utf-8"))
            print("✅ Fetched WhatsApp Groups Successfully!")
            print(json.dumps(result, indent=2))
            return result
    except urllib.error.HTTPError as e:
        error_body = e.read().decode("utf-8")
        print(f"❌ HTTP Error ({e.code}): {error_body}")
    except Exception as e:
        print(f"❌ Error fetching groups: {e}")

if __name__ == "__main__":
    get_joined_groups()
