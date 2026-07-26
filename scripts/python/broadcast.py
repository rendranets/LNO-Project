#!/usr/bin/env python3
"""
Python Helper Script: Send Bulk Broadcast Message via wa-bot API
Target URL: http://localhost:3001/broadcast
"""

import json
import sys
import urllib.request

DEFAULT_API_URL = "http://localhost:3001/broadcast"

def send_broadcast(recipients, message, delay_ms=2000, api_url=DEFAULT_API_URL):
    payload = {
        "recipients": recipients,
        "message": message,
        "delayMs": delay_ms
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
            print("✅ Broadcast Sent Successfully!")
            print(json.dumps(result, indent=2))
            return result
    except urllib.error.HTTPError as e:
        error_body = e.read().decode("utf-8")
        print(f"❌ HTTP Error ({e.code}): {error_body}")
    except Exception as e:
        print(f"❌ Error sending broadcast: {e}")

if __name__ == "__main__":
    if len(sys.argv) > 2:
        # Comma-separated list of recipients
        recipient_list = [r.strip() for r in sys.argv[1].split(",") if r.strip()]
        msg_text = " ".join(sys.argv[2:])
        send_broadcast(recipient_list, msg_text)
    else:
        print("Usage: python broadcast.py <recipient1,recipient2,...> <message_text>")
        print("Example: python broadcast.py '081388852539,628987654321,120363024849645229@g.us' '📢 Important System Notification!'")
