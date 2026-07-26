#!/usr/bin/env python3
"""
Python Helper Script: Send Text Message via wa-bot API
Target URL: http://localhost:3001/send (or http://localhost:3000/send)
"""

import json
import sys
import urllib.request

DEFAULT_API_URL = "http://localhost:3001/send"

def send_message(to, message, api_url=DEFAULT_API_URL):
    payload = {
        "to": to,
        "message": message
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
            print("✅ Message Sent Successfully!")
            print(json.dumps(result, indent=2))
            return result
    except urllib.error.HTTPError as e:
        error_body = e.read().decode("utf-8")
        print(f"❌ HTTP Error ({e.code}): {error_body}")
    except Exception as e:
        print(f"❌ Error sending message: {e}")

if __name__ == "__main__":
    if len(sys.argv) > 2:
        recipient = sys.argv[1]
        msg_text = " ".join(sys.argv[2:])
        send_message(recipient, msg_text)
    else:
        print("Usage: python send_message.py <phone_number_or_group_jid> <message_text>")
        print("Example: python send_message.py 081388852539 'Hello from Python script!'")
        print("Example: python send_message.py 120363024849645229@g.us '📢 Group Announcement'")
