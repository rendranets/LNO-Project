# LNO Project - Microservices API Documentation

Complete technical specification and API documentation for all 4 microservices in the `LNO-Project` ecosystem.

---

## System Architecture & Port Mapping

| Service Name | Container Name | Technology Stack | Internal Port | Host Port | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`db`** | `database` | MySQL 8.0 | `3306` | `3306` | Primary relational database for handover data persistence. |
| **`api-backend`** | `dashboard-api` | Express.js + Prisma ORM | `3000` | `3000` | Core REST API backend executing type-safe CRUD logic. |
| **`web-dashboard`** | `dashboard` | Express + Alpine.js | `8080` | `8080` | Reactive Web UI & transparent `/api` proxy. |
| **`wa-bot`** | `wa-api` | `whatsapp-web.js` + Chromium | `3000` | `3001` | WhatsApp client, QR scanner UI & interactive chat bot. |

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

## 2. `wa-api` WhatsApp Bot Specification

Base URL: `http://localhost:3001`

### Endpoints Overview

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/status` | Client status JSON (`READY`, `QR_READY`, `INITIALIZING`) & QR payload |
| `GET` | `/qr` | HTML Web View displaying live QR code interface |
| `POST` | `/send` | Send text message or media attachment to WhatsApp numbers or groups |
| `POST` | `/broadcast` | Bulk send messages to multiple WhatsApp recipients with delay |
| `GET` | `/groups` | List all joined WhatsApp groups |

---

### Endpoint Details & Examples

#### 2.1 Check Client Status (`GET /status`)

- **cURL Request**:
  ```bash
  curl -X GET http://localhost:3001/status
  ```
- **Response Example**:
  ```json
  {
    "status": "READY",
    "error": null,
    "authenticated": true,
    "qrCode": null
  }
  ```

#### 2.2 QR Code Web View (`GET /qr`)

Open `http://localhost:3001/qr` in any browser to display the live QR code and scan using WhatsApp on your phone (**Linked Devices** ➔ **Link a Device**).

#### 2.3 Send Message (`POST /send`)

- **cURL Request**:
  ```bash
  curl -X POST http://localhost:3001/send \
    -H "Content-Type: application/json" \
    -d '{
      "to": "6281388852539",
      "message": "Handover Alert: Deployment scheduled for 19:15 WIB"
    }'
  ```

---

### In-Chat WhatsApp Commands

Users messaging the connected WhatsApp account can trigger interactive handover workflows:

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

## 3. `dashboard` Web Frontend & Proxy Specification

Base URL: `http://localhost:8080`

### Routes & Proxying

| Route | Handler / Proxy Target | Description |
| :--- | :--- | :--- |
| `GET /` | `public/index.html` | Renders Alpine.js Handover Management Dashboard UI. |
| `ALL /api/*` | Proxied to `http://dashboard-api:3000/api/*` | Transparent proxy middleware forwarding all REST requests. |

---

## 4. `database` MySQL Schema Specification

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
