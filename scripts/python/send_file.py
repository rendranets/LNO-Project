#!/usr/bin/env python3
"""
Python Helper Script: Send Local File Attachment (PDF, Image, Doc) via Base64 to wa-bot API
Target URL: http://localhost:3001/send
"""

import base64
import json
import mimetypes
import os
import sys
import urllib.request

DEFAULT_API_URL = "http://localhost:3001/send"

def send_local_file(to, file_path, caption="", send_as_document=True, api_url=DEFAULT_API_URL):
    if not os.path.exists(file_path):
        print(f"❌ File not found at path: {file_path}")
        return

    filename = os.path.basename(file_path)
    mime_type, _ = mimetypes.guess_type(file_path)
    if not mime_type:
        mime_type = "application/octet-stream"

    print(f"Reading and encoding {filename} ({mime_type})...")
    with open(file_path, "rb") as f:
        file_b64 = base64.b64encode(f.read()).decode("utf-8")

    payload = {
        "to": to,
        "mediaBase64": file_b64,
        "mimetype": mime_type,
        "filename": filename,
        "message": caption,
        "sendAsDocument": send_as_document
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
            print("✅ File Sent Successfully!")
            print(json.dumps(result, indent=2))
            return result
    except urllib.error.HTTPError as e:
        error_body = e.read().decode("utf-8")
        print(f"❌ HTTP Error ({e.code}): {error_body}")
    except Exception as e:
        print(f"❌ Error sending file: {e}")

if __name__ == "__main__":
    if len(sys.argv) > 2:
        recipient = sys.argv[1]
        path = sys.argv[2]
        cap = " ".join(sys.argv[3:]) if len(sys.argv) > 3 else ""
        send_local_file(recipient, path, cap)
    else:
        print("Usage: python send_file.py <phone_or_group> <file_path> [caption]")
        print("Example: python send_file.py 081388852539 ./Handover_Report.pdf 'Shift 1 Handover PDF'")
