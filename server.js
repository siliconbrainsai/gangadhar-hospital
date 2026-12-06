const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const ROOT_DIR = path.resolve(__dirname);
const DEFAULT_DATA_FILE = path.join(ROOT_DIR, "data", "enquiries.json");
const WHATSAPP_NUMBER = "917799770357";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "X-Content-Type-Options": "nosniff",
  });
  res.end(body);
}

function buildWhatsAppUrl(name, department, message) {
  const text = [
    "Hello G. Gangadhar,",
    `Name: ${name}`,
    `Department: ${department}`,
    `Enquiry: ${message}`,
  ].join("\n");
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

function readJsonBody(req, maxBytes = 16 * 1024) {
  return new Promise((resolve, reject) => {
    let totalBytes = 0;
    const chunks = [];

    req.on("data", (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > maxBytes) {
        reject(new Error("PAYLOAD_TOO_LARGE"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf-8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error("INVALID_JSON"));
      }
    });

    req.on("error", reject);
  });
}

function appendEnquiry(dataFile, record) {
  const dir = path.dirname(dataFile);
  fs.mkdirSync(dir, { recursive: true });

  let existing = [];
  if (fs.existsSync(dataFile)) {
    try {
      const content = fs.readFileSync(dataFile, "utf-8");
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) {
        existing = parsed;
      }
    } catch {
      existing = [];
    }
  }

  existing.push(record);
  fs.writeFileSync(dataFile, JSON.stringify(existing, null, 2), "utf-8");
}

function serveStaticFile(reqPath, res) {
  const normalizedPath = reqPath === "/" ? "/index.html" : reqPath;
  const safePath = path.normalize(normalizedPath).replace(/^(\.\.[/\\])+/, "");
  const fullPath = path.resolve(ROOT_DIR, `.${safePath}`);

  if (fullPath !== ROOT_DIR && !fullPath.startsWith(ROOT_DIR + path.sep)) {
    sendJson(res, 403, { error: "Forbidden" });
    return;
  }

  // Do not expose server/test/data files over static HTTP
  const relative = path.relative(ROOT_DIR, fullPath).replace(/\\/g, "/");
  if (
    relative.startsWith("data/") ||
    relative.startsWith("tests/") ||
    relative === "server.js" ||
    relative === "package.json"
  ) {
    sendJson(res, 404, { error: "Not found" });
    return;
  }

  fs.readFile(fullPath, (err, content) => {
    if (err) {
      sendJson(res, 404, { error: "Not found" });
      return;
    }

    const ext = path.extname(fullPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    res.writeHead(200, {
      "Content-Type": contentType,
      "Content-Length": content.length,
      "X-Content-Type-Options": "nosniff",
    });
    res.end(content);
  });
}

function createAppServer(options = {}) {
  const dataFile = options.dataFile || DEFAULT_DATA_FILE;

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const pathname = decodeURIComponent(url.pathname);

    if (req.method === "GET" && pathname === "/api/health") {
      sendJson(res, 200, {
        status: "ok",
        service: "sunstar-hospitals-connect",
        contact: "G. Gangadhar",
      });
      return;
    }

    if (req.method === "POST" && pathname === "/api/enquiries") {
      try {
        const body = await readJsonBody(req);
        const name = typeof body.name === "string" ? body.name.trim() : "";
        const department =
          typeof body.department === "string" && body.department.trim()
            ? body.department.trim()
            : "General Enquiry";
        const message = typeof body.message === "string" ? body.message.trim() : "";

        if (!name || !message) {
          sendJson(res, 400, {
            error: "Both 'name' and 'message' are required.",
          });
          return;
        }

        const enquiry = {
          id: `enq_${Date.now()}`,
          name,
          department,
          message,
          createdAt: new Date().toISOString(),
        };

        appendEnquiry(dataFile, enquiry);

        sendJson(res, 201, {
          success: true,
          enquiry,
          whatsappUrl: buildWhatsAppUrl(name, department, message),
        });
      } catch (err) {
        if (err.message === "PAYLOAD_TOO_LARGE") {
          sendJson(res, 413, { error: "Payload too large" });
          return;
        }
        sendJson(res, 400, { error: "Invalid JSON request body" });
      }
      return;
    }

    if (req.method === "GET") {
      serveStaticFile(pathname, res);
      return;
    }

    sendJson(res, 405, { error: "Method not allowed" });
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  const server = createAppServer();
  server.listen(port, () => {
    console.log(`Sunstar Hospitals Connect running at http://localhost:${port}`);
  });
}

module.exports = { createAppServer, buildWhatsAppUrl };
