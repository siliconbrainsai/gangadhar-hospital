# G. Gangadhar · Sunstar Hospitals, Rajahmundry

End-to-end digital profile and hospital enquiry web application for **G. Gangadhar**, Marketing Executive at **Sunstar Hospitals, Rajahmundry**.

## Features

- **Digital Profile & Quick Stats**: Highlights G. Gangadhar's role, direct phone numbers (`77997 70357`, `95423 17751`), location, and hospital overview.
- **10 Medical Specialities**: Interactive, searchable list of departments (`Neuro Surgery`, `Gynecology`, `Orthopedics`, `Urology`, `Clinical Cardiology`, `General Surgery`, `General Medicine`, `Nephrology`, `Vascular Surgery`, `Emergency & Critical Care`) with one-click enquiry pre-fill.
- **WhatsApp Enquiry Form + Backend API**: Validates enquiries, logs submissions to `data/enquiries.json` via `POST /api/enquiries`, and opens a pre-filled WhatsApp chat (`https://wa.me/917799770357`).
- **vCard Download**: One-click `.vcf` contact card download for mobile phones.
- **Zero External Runtime Dependencies**: Built with semantic HTML5, modern CSS3, vanilla ES6+ JavaScript, and Node.js built-in modules (`node:http`, `node:fs`, `node:path`).

## Project Structure

```text
├── index.html          # Main responsive landing page
├── css/
│   └── styles.css      # Healthcare design system & responsive styles
├── js/
│   └── app.js          # Client-side filtering, vCard, & WhatsApp form logic
├── server.js           # Node.js static + API server
├── tests/
│   └── app.test.js     # Automated end-to-end tests (node:test)
├── package.json        # Project scripts & metadata
└── README.md           # Documentation
```

## Getting Started

### Prerequisites

- Node.js 20+ (tested on Node.js 24)

### Run Locally

```powershell
node server.js
```

Then open `http://localhost:3000` in your browser.

### Run Automated Tests

```powershell
node --test tests/app.test.js
```

## API Endpoints

- `GET /api/health` — Health check endpoint.
- `POST /api/enquiries` — Validates and logs `{ name, department, message }` and returns a formatted `whatsappUrl`.
