const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createAppServer } = require("../server");
const vercelHealthHandler = require("../api/health");
const vercelEnquiriesHandler = require("../api/enquiries");

function startTestServer() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "sunstar-test-"));
  const dataFile = path.join(tempDir, "enquiries.json");
  const server = createAppServer({ dataFile });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${address.port}`,
        dataFile,
        cleanup: () =>
          new Promise((done) => {
            server.close(() => {
              fs.rmSync(tempDir, { recursive: true, force: true });
              done();
            });
          }),
      });
    });
  });
}

test("GET / serves index.html with profile and all 10 departments", async () => {
  const ctx = await startTestServer();
  try {
    const res = await fetch(`${ctx.baseUrl}/`);
    assert.equal(res.status, 200);
    const html = await res.text();

    assert.match(html, /G\. Gangadhar/);
    assert.match(html, /Sunstar Hospitals/);
    assert.match(html, /77997 70357/);
    assert.match(html, /95423 17751/);

    const expectedDepartments = [
      "Neuro Surgery",
      "Gynecology",
      "Orthopedics",
      "Urology",
      "Clinical Cardiology",
      "General Surgery",
      "General Medicine",
      "Nephrology",
      "Vascular Surgery",
      "Emergency &amp; Critical Care",
    ];

    for (const dept of expectedDepartments) {
      assert.ok(html.includes(dept), `Missing department: ${dept}`);
    }
  } finally {
    await ctx.cleanup();
  }
});

test("GET /api/health returns service status", async () => {
  const ctx = await startTestServer();
  try {
    const res = await fetch(`${ctx.baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, "ok");
    assert.equal(body.service, "sunstar-hospitals-connect");
  } finally {
    await ctx.cleanup();
  }
});

test("POST /api/enquiries validates input, persists enquiry, and returns WhatsApp URL", async () => {
  const ctx = await startTestServer();
  try {
    const res = await fetch(`${ctx.baseUrl}/api/enquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Ravi Kumar",
        department: "Clinical Cardiology",
        message: "Looking for OPD consultation timings.",
      }),
    });

    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.enquiry.name, "Ravi Kumar");
    assert.equal(body.enquiry.department, "Clinical Cardiology");
    assert.ok(body.whatsappUrl.startsWith("https://wa.me/917799770357?text="));

    const saved = JSON.parse(fs.readFileSync(ctx.dataFile, "utf-8"));
    assert.equal(saved.length, 1);
    assert.equal(saved[0].name, "Ravi Kumar");
  } finally {
    await ctx.cleanup();
  }
});

test("POST /api/enquiries rejects missing required fields", async () => {
  const ctx = await startTestServer();
  try {
    const res = await fetch(`${ctx.baseUrl}/api/enquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "", message: "" }),
    });

    assert.equal(res.status, 400);
    const body = await res.json();
    assert.match(body.error, /required/i);
  } finally {
    await ctx.cleanup();
  }
});

test("Static server blocks access to internal server.js and missing routes", async () => {
  const ctx = await startTestServer();
  try {
    const serverJsRes = await fetch(`${ctx.baseUrl}/server.js`);
    assert.equal(serverJsRes.status, 404);

    const missingRes = await fetch(`${ctx.baseUrl}/non-existent-page`);
    assert.equal(missingRes.status, 404);
  } finally {
    await ctx.cleanup();
  }
});

test("Static server serves Sunstar logo (.webp) and WhatsApp profile image (.jpeg)", async () => {
  const ctx = await startTestServer();
  try {
    const logoRes = await fetch(`${ctx.baseUrl}/Sunstar-Hospitals-Logo.webp`);
    assert.equal(logoRes.status, 200);
    assert.equal(logoRes.headers.get("content-type"), "image/webp");

    const posterRes = await fetch(
      `${ctx.baseUrl}/WhatsApp%20Image%202026-11-29%20at%207.48.31%20PM.jpeg`
    );
    assert.equal(posterRes.status, 200);
    assert.equal(posterRes.headers.get("content-type"), "image/jpeg");
  } finally {
    await ctx.cleanup();
  }
});

test("Vercel serverless handlers /api/health and /api/enquiries work properly", () => {
  const createMockRes = () => {
    const res = { statusCode: 200, body: null };
    res.status = (code) => {
      res.statusCode = code;
      return res;
    };
    res.json = (payload) => {
      res.body = payload;
      return res;
    };
    return res;
  };

  const healthRes = createMockRes();
  vercelHealthHandler({ method: "GET" }, healthRes);
  assert.equal(healthRes.statusCode, 200);
  assert.equal(healthRes.body.status, "ok");

  const enquiryRes = createMockRes();
  vercelEnquiriesHandler(
    {
      method: "POST",
      body: {
        name: "Sita Devi",
        department: "Gynecology",
        message: "OPD timings enquiry",
      },
    },
    enquiryRes
  );
  assert.equal(enquiryRes.statusCode, 201);
  assert.equal(enquiryRes.body.success, true);
  assert.ok(enquiryRes.body.whatsappUrl.startsWith("https://wa.me/917799770357?text="));
});
