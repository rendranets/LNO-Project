# LNO Project - Work Handover Management System

A decoupled 4-microservice production system for managing shift handovers (`Deployment`, `NCM OPS`, `Service Request`, `Other`) via **WhatsApp Web.js Bot**, **Express + Prisma REST API**, **Alpine.js Web Dashboard**, and **MySQL 8 Database**.

---

## Quick Start

### Prerequisites
- [Docker](https://www.docker.com/) & [Docker Compose](https://docs.docker.com/compose/)

### Launch All Services
```bash
cd LNO-Project
docker-compose up -d --build
```

### Access Points
- **Web Dashboard UI**: [http://localhost:8080](http://localhost:8080) (`container: dashboard`)
- **REST API Backend**: [http://localhost:3000/api/handovers](http://localhost:3000/api/handovers) (`container: dashboard-api`)
- **WhatsApp QR Scanner**: [http://localhost:3001/qr](http://localhost:3001/qr) (`container: wa-api`)
- **MySQL Database**: `localhost:3306` (`container: database`)

---

## Microservices Architecture

```text
LNO-Project/
├── docker-compose.yml              # Central multi-container composition
├── goals.txt                       # Business & shift handover specifications
├── docs/                           # Architecture Decision Records (ADRs) & documentation
│   └── decisions/
│       ├── 0001-decoupled-4-microservices-architecture.md
│       ├── 0002-express-and-prisma-orm-for-api-backend.md
│       └── 0003-alpine-js-for-web-dashboard-frontend.md
│
├── api-backend/                    # REST API Backend Service (Port 3000)
│   ├── Dockerfile
│   ├── package.json
│   ├── server.js                   # Express REST API
│   └── prisma/
│       └── schema.prisma           # Prisma ORM Database Model
│
├── web-dashboard/                  # Frontend Web App Service (Port 8080)
│   ├── Dockerfile
│   ├── package.json
│   ├── server.js                   # Static Express server & API proxy
│   └── public/
│       ├── index.html              # Alpine.js reactive UI
│       ├── style.css               # Glassmorphism dark-mode styling
│       └── app.js                  # Alpine.js frontend controller
│
└── wa-bot/                         # WhatsApp Bot Client Service (Port 3001)
    ├── Dockerfile
    ├── package.json
    ├── index.js                    # WhatsApp bot client
    ├── handoverHandler.js          # Interactive WhatsApp chat state machine
    ├── views.js                    # QR Code status HTML views
    └── db.js                       # Database connection pool helper
```

---

## WhatsApp Commands & Formatting

### Interactive Commands
- `/handover` - View handovers for Today or Tomorrow.
- `/input handover` - Step-by-step interactive form to create a handover entry.
- `/review handover` - Review and update status flags (`done 🟢`, `onprogress 🔵`, `pending 🟡`, `cancel 🔴`).
- `/edit handover` - Update handover descriptions.
- `/remove handover` - Delete handover entries.

### Required Template Formatting
- **Header Template**: `━━━━━━:📢 Handover LNO pada tanggal YYYY-MM-DD 📢:━━━━━━`
- **Footer Template**: `------------━━━💡 Please review and take action as needed 💡━━━------------`
- **Phone Normalization**: Automatically converts `081388852539` to `6281388852539`.

---

## Architecture Decision Records (ADRs)

See the [`docs/decisions/`](file:///c:/Users/rendr/Documents/DevOps/LNO-Project/docs/decisions) directory for detailed architectural decision rationale:
- [ADR-0001: Decoupled 4-Microservice Architecture](file:///c:/Users/rendr/Documents/DevOps/LNO-Project/docs/decisions/0001-decoupled-4-microservices-architecture.md)
- [ADR-0002: Express + Prisma ORM for API Backend](file:///c:/Users/rendr/Documents/DevOps/LNO-Project/docs/decisions/0002-express-and-prisma-orm-for-api-backend.md)
- [ADR-0003: Alpine.js for Web Dashboard Frontend](file:///c:/Users/rendr/Documents/DevOps/LNO-Project/docs/decisions/0003-alpine-js-for-web-dashboard-frontend.md)
