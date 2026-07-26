# LNO Project - Microservices API Documentation

Complete technical specification and API documentation for all 4 microservices in the `LNO-Project` ecosystem.

---

## System Architecture & Port Mapping

| Service Name | Container Name | Technology Stack | Internal Port | Host Port | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`db`** | `database` | MySQL 8.0 | `3306` | `3306` | Primary relational database for handover data persistence. |
| **`api-backend`** | `dashboard-api` | Express.js + Prisma ORM | `3000` | `3000` | Core REST API backend executing type-safe CRUD logic. |
| **`web-dashboard`** | `dashboard` | Express + Alpine.js | `8080` | `8080` | Reactive Web UI & transparent `/api` proxy. |
| **`wa-bot`** | `wa-api` | `whatsapp-web.js` + Chromium | `3000` | `3001` | WhatsApp client, QR scanner UI, REST API & interactive bot. |

---

## 1. `dashboard-api` REST API Specification

Base URL: `http://localhost:3000` (or `http://localhost:8080/api` via dashboard proxy)

### Endpoints Overview

| Method | Endpoint | Description | Query / Body Params |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Service health check | None |
| `GET` | `/api/handovers` | List handovers by date | Query: `date=YYYY-MM-DD` (Optional, defaults to Today) |
| `GET` | `/api/handovers/:id` | Fetch single handover by ID | Path: `:id` (Integer) |
| `POST` | `/api/handovers` | Create new handover entry | Body: Handover JSON payload |
| `PUT` | `/api/handovers/:id` | Update existing handover | Path: `:id`, Body: Partial/Full JSON payload |
| `DELETE` | `/api/handovers/:id` | Delete handover entry | Path: `:id` (Integer) |

---

### Endpoint Details & cURL Examples

#### 1.1 Health Check (`GET /health`)

- **Response (`200 OK`)**:
  ```json
  {
    "status": "UP",
    "service": "dashboard-api",
    "ORM": "Prisma"
  }
  ```

#### 1.2 List Handovers (`GET /api/handovers`)

- **Query Parameters**:
  - `date` (string, optional): Format `YYYY-MM-DD`. Defaults to current date in UTC/local.
- **cURL Request**:
  ```bash
  curl -X GET "http://localhost:3000/api/handovers?date=2026-07-26"
  ```
- **Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "date": "2026-07-26",
    "data": [
      {
        "id": 1,
        "handover_date": "2026-07-26T00:00:00.000Z",
        "category": "Deployment",
        "name": "20260716 - NCM - BRISPOT - Admin Akad Digital Briguna",
        "sop_mop_link": "https://confluence.co.id/x/8oYtdQ",
        "activity_link": null,
        "environment": "Production",
        "pic_phone": "6281388852539",
        "description": "Deployment dijam 19.15 WIB",
        "teams_link": "https://bbri.id/Deployment1",
        "shift": "Shift 1",
        "status": "pending",
        "created_at": "2026-07-26T16:00:00.000Z",
        "updated_at": "2026-07-26T16:00:00.000Z"
      }
    ]
  }
  ```

#### 1.3 Create Handover (`POST /api/handovers`)

- **Headers**: `Content-Type: application/json`
- **Body Parameters**:
  - `handover_date` (string, **required**): `YYYY-MM-DD`
  - `category` (string, **required**): `"Deployment"`, `"NCM OPS"`, `"Service Request"`, or `"Other"`
  - `name` (string, **required**): Handover title/name
  - `sop_mop_link` (string, optional): SOP/MOP Confluence URL
  - `activity_link` (string, optional): Activity link
  - `environment` (string, optional): `"Production"` or `"Piloting"`
  - `pic_phone` (string, **required**): Phone number (e.g. `081388852539`, automatically normalized to `6281388852539`)
  - `description` (string, **required**): Detailed description
  - `teams_link` (string, optional): MS Teams meeting URL
  - `shift` (string, **required**): `"Shift 1"`, `"Shift 2"`, or `"Shift 3"`
  - `status` (string, optional): `"pending"`, `"onprogress"`, `"done"`, or `"cancel"` (defaults to `"pending"`)

- **cURL Request**:
  ```bash
  curl -X POST http://localhost:3000/api/handovers \
    -H "Content-Type: application/json" \
    -d '{
      "handover_date": "2026-07-26",
      "category": "Deployment",
      "name": "20260716 - NCM - BRISPOT - Admin Akad Digital Briguna",
      "sop_mop_link": "https://confluence.co.id/x/8oYtdQ",
      "environment": "Production",
      "pic_phone": "081388852539",
      "description": "Deployment dijam 19.15 WIB",
      "teams_link": "https://bbri.id/Deployment1",
      "shift": "Shift 1",
      "status": "pending"
    }'
  ```

- **Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Handover created",
    "data": {
      "id": 2,
      "handover_date": "2026-07-26T00:00:00.000Z",
      "category": "Deployment",
      "name": "20260716 - NCM - BRISPOT - Admin Akad Digital Briguna",
      "pic_phone": "6281388852539",
      "status": "pending"
    }
  }
  ```

#### 1.4 Update Handover (`PUT /api/handovers/:id`)

- **cURL Request**:
  ```bash
  curl -X PUT http://localhost:3000/api/handovers/2 \
    -H "Content-Type: application/json" \
    -d '{
      "status": "done"
    }'
  ```

- **Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Handover updated",
    "data": {
      "id": 2,
      "status": "done"
    }
  }
  ```

#### 1.5 Delete Handover (`DELETE /api/handovers/:id`)

- **cURL Request**:
  ```bash
  curl -X DELETE http://localhost:3000/api/handovers/2
  ```

- **Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Handover deleted"
  }
  ```

---

## 2. `wa-bot` WhatsApp Client API Specification

Base Host: `http://localhost:3001` (Port 3001 on Host -> Port 3000 inside `wa-api` container)

### Endpoints Overview

| Endpoint | Method | Required Client Status | Description |
| :--- | :--- | :--- | :--- |
| [`/status`](#21-check-client-status-get-status) | `GET` | None | Returns JSON client state (`READY`, `QR_READY`, `INITIALIZING`) & QR payload |
| [`/qr`](#22-qr-code-web-view-get-qr) | `GET` | Web View | Interactive glassmorphism HTML view displaying live QR code interface |
| [`/send`](#23-send-message--media--document-post-send) | `POST` | `READY` / `AUTHENTICATED` | Unified endpoint for sending text, image URL, local file, or Base64 document to personal numbers or group chats |
| [`/broadcast`](#24-bulk-broadcast-post-broadcast) | `POST` | `READY` / `AUTHENTICATED` | Bulk message dispatcher to multiple recipients (personal/group) with delay |
| [`/groups`](#25-fetch-joined-groups-get-groups) | `GET` | `READY` / `AUTHENTICATED` | Fetch list of all joined WhatsApp groups with JID IDs (`...@g.us`) |

---

### 2.1 Check Client Status (`GET /status`)

Verify connection status, authentication state, and current QR code string.

- **URL:** `http://localhost:3001/status`
- **Method:** `GET`
- **cURL Request:**
  ```bash
  curl -X GET http://localhost:3001/status
  ```
- **Response (`200 OK` - Authenticated):**
  ```json
  {
    "status": "READY",
    "error": null,
    "authenticated": true,
    "qrCode": null
  }
  ```
- **Response (`200 OK` - Awaiting Scan):**
  ```json
  {
    "status": "QR_READY",
    "error": null,
    "authenticated": false,
    "qrCode": "2@..."
  }
  ```

---

### 2.2 QR Code Web View (`GET /qr`)

Open `http://localhost:3001/qr` in any web browser to render the interactive live QR code scanning page.

- **URL:** `http://localhost:3001/qr`
- **Method:** `GET`
- **Response:** `200 OK` (HTML interface with auto-refresh script).

---

### 2.3 Send Message / Media / Document (`POST /send`)

Send text messages, images from web URLs, local files, or Base64 attachments to personal contacts or group chats.

- **URL:** `http://localhost:3001/send`
- **Method:** `POST`
- **Headers:** `Content-Type: application/json`
- **Body Parameters**:
  - `to` (string, **required**): Phone number or Group JID.
    - **Personal Chat**: `"081388852539"` or `"6281388852539"` or `"6281388852539@c.us"` (automatically cleans formatting and appends `@c.us`).
    - **Group Chat**: `"120363024849645229@g.us"` (ends with `@g.us`).
  - `message` / `caption` (string, optional): Text message body or attachment caption.
  - `imageUrl` / `mediaUrl` (string, optional): Public image/file URL.
  - `filePath` / `localPath` (string, optional): File path on server filesystem.
  - `mediaBase64` (string, optional): Base64-encoded file string.
  - `mimetype` (string, required if `mediaBase64` is provided): e.g. `"image/jpeg"`, `"application/pdf"`.
  - `filename` (string, optional): Attachment filename (defaults to `"image.jpg"`).
  - `sendAsDocument` (boolean, optional): Send media attachment as uncompressed document file.

#### cURL Examples:

##### A. Personal Text Message
```bash
curl -X POST http://localhost:3001/send \
  -H "Content-Type: application/json" \
  -d '{
    "to": "081388852539",
    "message": "Hello! Shifting handover alert for Shift 1."
  }'
```

##### B. Send Message to Group Chat
```bash
curl -X POST http://localhost:3001/send \
  -H "Content-Type: application/json" \
  -d '{
    "to": "120363024849645229@g.us",
    "message": "📢 Handover LNO Team: Shift 1 activity update completed."
  }'
```

##### C. Send Image from Web URL
```bash
curl -X POST http://localhost:3001/send \
  -H "Content-Type: application/json" \
  -d '{
    "to": "6281388852539@c.us",
    "imageUrl": "https://example.com/status-dashboard.png",
    "message": "Current Deployment Architecture Diagram"
  }'
```

##### D. Send Base64 PDF Document Attachment
```bash
curl -X POST http://localhost:3001/send \
  -H "Content-Type: application/json" \
  -d '{
    "to": "6281388852539@c.us",
    "mediaBase64": "JVBERi0xLjQKJ...",
    "mimetype": "application/pdf",
    "filename": "Handover_Report_20260726.pdf",
    "message": "Attached daily handover PDF report",
    "sendAsDocument": true
  }'
```

- **JSON Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "chatType": "PERSONAL",
    "messageId": "false_6281388852539@c.us_3EB0...",
    "to": "6281388852539@c.us",
    "body": "Handover Alert: Deployment scheduled for 19:15 WIB"
  }
  ```

---

### 2.4 Bulk Broadcast (`POST /broadcast`)

Send bulk text or media messages to an array of recipients with custom inter-message delay.

- **URL:** `http://localhost:3001/broadcast`
- **Method:** `POST`
- **Headers:** `Content-Type: application/json`
- **Body Parameters**:
  - `recipients` (array of strings, **required**): List of phone numbers or group IDs.
  - `message` / `caption` (string, optional): Message content.
  - `delayMs` (number, optional): Inter-message delay in milliseconds (default: `1000`, min: `300`).
  - Supports all media parameters (`imageUrl`, `filePath`, `mediaBase64`, `sendAsDocument`).

- **cURL Request**:
  ```bash
  curl -X POST http://localhost:3001/broadcast \
    -H "Content-Type: application/json" \
    -d '{
      "recipients": ["081388852539", "628987654321@c.us", "120363024849645229@g.us"],
      "message": "📢 Handover Alert: Please review today'\''s shift handover entries.",
      "delayMs": 2000
    }'
  ```

- **JSON Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "total": 3,
    "sentCount": 3,
    "failedCount": 0,
    "results": [
      { "to": "6281388852539@c.us", "chatType": "PERSONAL", "status": "SUCCESS", "messageId": "..." },
      { "to": "628987654321@c.us", "chatType": "PERSONAL", "status": "SUCCESS", "messageId": "..." },
      { "to": "120363024849645229@g.us", "chatType": "GROUP", "status": "SUCCESS", "messageId": "..." }
    ]
  }
  ```

---

### 2.5 Fetch Joined Groups (`GET /groups`)

Fetch all WhatsApp groups where the bot account is currently a participant.

- **URL:** `http://localhost:3001/groups`
- **Method:** `GET`
- **cURL Request**:
  ```bash
  curl -X GET http://localhost:3001/groups
  ```
- **JSON Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "groups": [
      {
        "id": "120363024849645229@g.us",
        "name": "LNO Deployment Team"
      },
      {
        "id": "120363098765432100@g.us",
        "name": "NCM OPS Shift 1"
      }
    ]
  }
  ```

---

## 3. Python Helper Client Scripts

Python code snippets using `urllib` (built-in standard library, zero dependencies) to interact with `wa-bot` API:

### 3.1 Send Text Message (`send_text.py`)
```python
import json
import urllib.request

def send_whatsapp_message(to, message):
    url = "http://localhost:3001/send"
    payload = {
        "to": to,
        "message": message
    }
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
    
    try:
        with urllib.request.urlopen(req) as response:
            res_data = json.loads(response.read().decode("utf-8"))
            print("✅ Sent successfully:", res_data)
            return res_data
    except Exception as e:
        print("❌ Failed to send message:", e)
        return None

# Send to Personal Phone Number
send_whatsapp_message("081388852539", "Hello from Python script!")

# Send to Group Chat JID
send_whatsapp_message("120363024849645229@g.us", "📢 Group Notification from Python!")
```

### 3.2 Send Image from Web URL (`send_image_url.py`)
```python
import json
import urllib.request

def send_whatsapp_image(to, image_url, caption=""):
    url = "http://localhost:3001/send"
    payload = {
        "to": to,
        "imageUrl": image_url,
        "message": caption
    }
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
    
    with urllib.request.urlopen(req) as response:
        return json.loads(response.read().decode("utf-8"))

send_whatsapp_image(
    to="081388852539",
    image_url="https://example.com/diagram.png",
    caption="Architecture Diagram Attachment"
)
```

### 3.3 Send Local PDF Document File (`send_document_base64.py`)
```python
import base64
import json
import urllib.request

def send_whatsapp_document(to, file_path, filename, caption=""):
    url = "http://localhost:3001/send"
    
    # Read local file and encode as Base64
    with open(file_path, "rb") as f:
        file_bytes = f.read()
        media_b64 = base64.b64encode(file_bytes).decode("utf-8")

    payload = {
        "to": to,
        "mediaBase64": media_b64,
        "mimetype": "application/pdf",
        "filename": filename,
        "message": caption,
        "sendAsDocument": True
    }
    
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
    
    with urllib.request.urlopen(req) as response:
        return json.loads(response.read().decode("utf-8"))

send_whatsapp_document(
    to="6281388852539",
    file_path="./Handover_Report.pdf",
    filename="Handover_Report.pdf",
    caption="Attached PDF handover summary report"
)
```

### 3.4 Bulk Broadcast Helper (`broadcast.py`)
```python
import json
import urllib.request

def send_whatsapp_broadcast(recipients, message, delay_ms=2000):
    url = "http://localhost:3001/broadcast"
    payload = {
        "recipients": recipients,
        "message": message,
        "delayMs": delay_ms
    }
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
    
    with urllib.request.urlopen(req) as response:
        return json.loads(response.read().decode("utf-8"))

# Broadcast to multiple personal numbers and groups
recipients_list = [
    "081388852539",
    "628987654321",
    "120363024849645229@g.us"
]

res = send_whatsapp_broadcast(
    recipients=recipients_list,
    message="📢 Handover System Alert: Shift 2 handover review required.",
    delay_ms=1500
)
print("Broadcast Results:", json.dumps(res, indent=2))
```

---

## 4. In-Chat WhatsApp Interactive Commands

Users messaging the connected WhatsApp account directly trigger interactive handover steps:

| Command | Action | Flow |
| :--- | :--- | :--- |
| `/handover` | View Handovers | Select 1 (Today) or 2 (Tomorrow) to display formatted handover list. |
| `/input handover` | Create Handover | Interactive multi-step prompt (Date ➔ Type ➔ Title ➔ Links ➔ PIC ➔ Shift). |
| `/review handover` | Update Status | Displays item list and prompts status update (`done`, `onprogress`, `pending`, `cancel`). |
| `/edit handover` | Edit Description | Select item number and reply with new description text. |
| `/remove handover` | Delete Handover | Select item number to delete. |

#### Formatted Output Template:
```text
━━━━━━:📢 Handover LNO pada tanggal 2026-07-26 📢:━━━━━━

1) 20260716 - NCM - BRISPOT - Admin Akad Digital Briguna
	SOP/MOP : https://confluence.co.id/x/8oYtdQ
	Environment : Production
	PIC : 6281388852539
	Description : Deployment dijam 19.15 WIB
	Link Teams : https://bbri.id/Deployment1
	Waktu : Shift 1

------------━━━💡 Please review and take action as needed 💡━━━------------
```

---

## 5. `dashboard` Web Frontend & Proxy Specification

Base URL: `http://localhost:8080`

### Routes & Proxying

| Route | Handler / Proxy Target | Description |
| :--- | :--- | :--- |
| `GET /` | `public/index.html` | Renders Alpine.js Handover Management Dashboard UI. |
| `ALL /api/*` | Proxied to `http://dashboard-api:3000/api/*` | Transparent proxy middleware forwarding all REST requests. |

---

## 6. `database` MySQL Schema Specification

Database Name: `handover_db`  
Primary Table: `handovers`

```sql
CREATE TABLE `handovers` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `handover_date` DATE NOT NULL,
  `category` VARCHAR(191) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `sop_mop_link` TEXT NULL,
  `activity_link` TEXT NULL,
  `environment` VARCHAR(191) NULL,
  `pic_phone` VARCHAR(191) NOT NULL,
  `description` TEXT NOT NULL,
  `teams_link` VARCHAR(191) NULL,
  `shift` VARCHAR(191) NOT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'pending',
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```
