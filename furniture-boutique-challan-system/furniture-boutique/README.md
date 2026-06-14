# Furniture Boutique — Challan Management System

A complete, production-ready desktop application for managing furniture sales challans, built with React, Tailwind CSS, and SQLite (via sql.js).

---

## Features

- **Challan Creation** — Fast data entry with auto-calculation of totals, discounts, delivery charges, and outstanding balance
- **Customer Management** — Auto-saves customers, search by name/phone/address
- **PDF Generation** — Professional A4 challans with company branding
- **Print Support** — Direct browser/window printing
- **Role-Based Access** — Employee and Administrator roles
- **Reports** — Daily, Weekly, Monthly sales reports and Outstanding Payments report
- **Settings** — Company info, GST number, signature, all editable by admin
- **Backup & Restore** — One-click database backup download and restore
- **User Management** — Admin can create/edit/deactivate users
- **Fully Offline** — All data stored locally, no internet required for core features

---

## Default Login Credentials

| Role | Username | Password |
|------|----------|----------|
| Administrator | `admin` | `admin123` |
| Employee | `employee` | `emp123` |

> **Change these immediately** after first login via Settings → User Management.

---

## Quick Start (Web / Development)

### Prerequisites
- Node.js 18+ 
- npm 9+

### Install & Run

```bash
# Clone or extract the project
cd furniture-boutique-challan-system

# Install dependencies
npm install

# Start development server
npm run dev

# Open http://localhost:5173 in your browser
```

### Build for Production (Web)

```bash
npm run build
# Output in /dist folder
# Serve with any static file server
```

---

## Electron Desktop App (Windows)

For a true desktop `.exe`, add Electron:

### Setup Electron

```bash
npm install --save-dev electron electron-builder

# Add to package.json scripts:
# "electron": "electron electron/main.js"
# "electron:build": "npm run build && electron-builder"
```

### Build Windows Installer

```bash
# Install
npm install --save-dev electron electron-builder

# Add electron-builder config to package.json:
```

```json
"build": {
  "appId": "com.furnitureboutique.cms",
  "productName": "Furniture Boutique CMS",
  "win": {
    "target": ["nsis"],
    "icon": "public/icon.ico"
  },
  "nsis": {
    "oneClick": false,
    "allowToChangeInstallationDirectory": true
  },
  "files": ["dist/**/*", "electron/**/*"],
  "directories": {
    "output": "release"
  }
}
```

```bash
npm run electron:build
# Installer in /release folder
```

---

## Project Structure

```
furniture-boutique-challan-system/
├── src/
│   ├── components/
│   │   └── common/
│   │       ├── AppLayout.jsx       # Main layout with sidebar
│   │       └── Sidebar.jsx         # Navigation sidebar
│   ├── contexts/
│   │   ├── AuthContext.jsx         # Authentication state
│   │   └── DbContext.jsx           # Database initialization
│   ├── pages/
│   │   ├── LoginPage.jsx           # Login screen
│   │   ├── DashboardPage.jsx       # Home dashboard with stats
│   │   ├── ChallanFormPage.jsx     # Create/Edit challan
│   │   ├── ChallanDetailPage.jsx   # View challan details
│   │   ├── ChallanHistoryPage.jsx  # Search all challans
│   │   ├── CustomerSearchPage.jsx  # Customer search
│   │   ├── CustomerDetailPage.jsx  # Customer profile & history
│   │   ├── ReportsPage.jsx         # Business reports
│   │   ├── SettingsPage.jsx        # Company settings & backup
│   │   └── UsersPage.jsx           # User management (admin)
│   ├── services/
│   │   ├── database.js             # SQLite via sql.js — all DB ops
│   │   └── pdfGenerator.js         # Challan & report PDF generation
│   ├── styles/
│   │   └── index.css               # Tailwind + custom styles
│   ├── App.jsx                     # Router and app entry
│   └── main.jsx                    # React root mount
├── electron/
│   └── main.js                     # Electron main process
├── public/                         # Static assets
├── dist/                           # Production build output
├── index.html
├── vite.config.js
├── tailwind.config.js
└── package.json
```

---

## Database

Uses **sql.js** (WebAssembly SQLite) — runs entirely in the browser with no native dependencies.  
Data is persisted to `localStorage` (browser) or optionally to a `.db` file (Electron).

### Tables

| Table | Purpose |
|-------|---------|
| `users` | Authentication, roles (Employee/Administrator) |
| `company_settings` | Brand name, GST, address, challan config |
| `customers` | Customer name, phone, address |
| `challans` | Challan header — bill number, dates, totals |
| `challan_items` | Line items — products, qty, price |
| `payments` | Payment transactions against challans |

### Resetting the Database

Clear `localStorage` in your browser DevTools (`Application → Local Storage → Clear`), then refresh.

---

## Technology Stack

| Component | Technology |
|-----------|-----------|
| Desktop Framework | Electron (optional) |
| Frontend | React 18 |
| Styling | Tailwind CSS 3 |
| Database | sql.js (SQLite via WebAssembly) |
| PDF Generation | jsPDF |
| Routing | React Router v6 |
| Auth | bcryptjs (password hashing) |
| Date Utils | date-fns |
| Icons | Lucide React |
| Build Tool | Vite |

---

## User Roles

### Employee
- Create new challans
- Edit challans created within last 24 hours
- Search customers
- Print and export challan PDFs

### Administrator
- All Employee permissions
- Edit any challan at any time
- Delete challans
- Access all reports
- Manage users (create, edit, deactivate)
- Edit company settings
- Backup and restore database
- Record additional payments

---

## Challan PDF

Each generated challan includes:
- **Header** — Company name, tagline, GST number, address, contact
- **Bill Info** — Bill number, date
- **Customer** — Name, phone, delivery address
- **Product Table** — S.No., Product name, Description, Qty, Unit Price, Total
- **Pricing Summary** — Sub Total, Discount, Delivery, Final Amount, Amount Paid, Outstanding Balance
- **Signature Area** — Customer & Authorized Signatory lines
- **Footer** — Customizable footer text

---

## Configuration

All company details are configurable via **Settings** (Admin only):

- Company Name
- Tagline  
- GST Number
- Business Address
- Phone & Email
- Authorized Signature Name
- Challan Footer Text
- Bill Number Prefix (default: `FB`)

---

## Backup Strategy

1. Go to **Settings → Backup & Restore**
2. Click **Download Backup** — downloads a `.db` file
3. Store on USB drive or external location
4. To restore: Click **Restore from Backup** and select your `.db` file

**Recommended:** Backup weekly minimum, daily during heavy use.

---

## Support & Maintenance

- Database file: stored in browser `localStorage` (key: `furniture_boutique_db`)
- Logs: Browser console (F12 → Console)
- Reset: Clear localStorage to start fresh (will lose all data)
- Update: Replace application files, data is preserved in localStorage

---

© 2024 Furniture Boutique. All rights reserved.
