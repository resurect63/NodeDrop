
require("dotenv").config();

const express = require("express");
const multer = require("multer");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;

app.set("trust proxy", 1);

const BASE_URL = (
  process.env.BASE_URL || ""
).replace(/\/+$/, "");

const UPLOAD_DIR = path.join(__dirname, "uploads");
const DATA_DIR = path.join(__dirname, "data");
const DB_FILE = path.join(DATA_DIR, "files.json");

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, "[]");
}

app.use(
  helmet({
    contentSecurityPolicy: false
  })
);

// CORS configuration for GitHub Pages
const allowedOrigins = [
  "https://resurect63.github.io"
];

app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }

  if (req.method === "OPTIONS") {
    if (!allowedOrigins.includes(origin)) {
      return res.sendStatus(403);
    }

    res.setHeader(
      "Access-Control-Allow-Methods",
      "GET, POST, OPTIONS"
    );

    res.setHeader(
      "Access-Control-Allow-Headers",
      "Content-Type"
    );

    return res.sendStatus(204);
  }

  next();
});

app.use(express.static(path.join(__dirname, "public")));

app.use(
  "/api/",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 60,
    standardHeaders: "draft-8",
    legacyHeaders: false
  })
);

const allowedTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/gif", "gif"],
  ["image/webp", "webp"],
  ["video/mp4", "mp4"],
  ["video/webm", "webm"],
  ["application/pdf", "pdf"],
  ["application/zip", "zip"]
]);

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 25 * 1024 * 1024,
    files: 5
  }
});

function readFiles() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
  } catch {
    return [];
  }
}

function saveFiles(files) {
  fs.writeFileSync(DB_FILE, JSON.stringify(files, null, 2));
}

function getBaseUrl(req) {
  return BASE_URL || `${req.protocol}://${req.get("host")}`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };

    return entities[char];
  });
}

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    service: "NodeDrop"
  });
});

app.post(
  "/api/upload",
  upload.array("files", 5),
  async (req, res, next) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          error: "No files selected."
        });
      }

      const { fileTypeFromBuffer } = await import("file-type");
      const savedFiles = [];
      const existingFiles = readFiles();

      for (const file of req.files) {
        const detected = await fileTypeFromBuffer(file.buffer);

        if (!detected || !allowedTypes.has(detected.mime)) {
          return res.status(400).json({
            success: false,
            error: "Unsupported file type."
          });
        }

        const id = crypto.randomBytes(16).toString("hex");
        const extension = allowedTypes.get(detected.mime);
        const filename = `${id}.${extension}`;
        const filePath = path.join(UPLOAD_DIR, filename);

        fs.writeFileSync(filePath, file.buffer);

        const record = {
          id,
          filename,
          name: path.basename(file.originalname),
          mime: detected.mime,
          size: file.size,
          createdAt: new Date().toISOString()
        };

        existingFiles.push(record);

        savedFiles.push({
          id,
          name: record.name,
          size: record.size,
          mime: record.mime,
          url: `${getBaseUrl(req)}/raw/${id}`,
          pageUrl: `${getBaseUrl(req)}/f/${id}`
        });
      }

      saveFiles(existingFiles);

      res.status(201).json({
        success: true,
        files: savedFiles
      });
    } catch (error) {
      next(error);
    }
  }
);

app.get("/raw/:id", (req, res) => {
  const record = readFiles().find(
    (file) => file.id === req.params.id
  );

  if (!record) {
    return res.status(404).send("File not found.");
  }

  const filePath = path.join(UPLOAD_DIR, record.filename);

  if (!fs.existsSync(filePath)) {
    return res.status(404).send("File not found.");
  }

  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Type", record.mime);
  res.setHeader(
    "Content-Disposition",
    `inline; filename="${record.filename}"`
  );

  res.sendFile(filePath);
});

app.get("/f/:id", (req, res) => {
  const record = readFiles().find(
    (file) => file.id === req.params.id
  );

  if (!record) {
    return res.status(404).send("File not found.");
  }

  const base = getBaseUrl(req);
  const rawUrl = `${base}/raw/${record.id}`;
  const pageUrl = `${base}/f/${record.id}`;
  const name = escapeHtml(record.name);
  const isImage = record.mime.startsWith("image/");
  const isVideo = record.mime.startsWith("video/");

  const preview = isImage
    ? `<img src="${rawUrl}" alt="${name}" class="preview">`
    : isVideo
      ? `<video src="${rawUrl}" controls class="preview"></video>`
      : `<p>Preview is not available for this file type.</p>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name} - NodeDrop</title>
<meta property="og:title" content="${name}">
<meta property="og:description" content="Shared with NodeDrop">
<meta property="og:type" content="${isVideo ? "video.other" : "website"}">
<meta property="og:url" content="${pageUrl}">
${isImage ? `<meta property="og:image" content="${rawUrl}">` : ""}
${isVideo ? `<meta property="og:video" content="${rawUrl}">` : ""}
<meta name="twitter:card" content="${isImage ? "summary_large_image" : "summary"}">
<style>
body {
  margin: 0;
  padding: 32px 16px;
  background: #101322;
  color: #fff;
  font-family: Arial, sans-serif;
  text-align: center;
}
main {
  max-width: 850px;
  margin: auto;
}
.preview {
  display: block;
  max-width: 100%;
  max-height: 75vh;
  margin: 24px auto;
  border-radius: 14px;
}
a {
  display: inline-block;
  padding: 13px 22px;
  border-radius: 10px;
  background: #7c6cff;
  color: white;
  text-decoration: none;
}
</style>
</head>
<body>
<main>
<h1>NodeDrop</h1>
<h2>${name}</h2>
${preview}
<a href="${rawUrl}" target="_blank" rel="noopener">Open original file</a>
</main>
</body>
</html>`;

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(html);
});

app.get("/api/files/:id", (req, res) => {
  const record = readFiles().find(
    (file) => file.id === req.params.id
  );

  if (!record) {
    return res.status(404).json({
      success: false,
      error: "File not found."
    });
  }

  res.json({
    success: true,
    file: record
  });
});

app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      error: error.message
    });
  }

  console.error(error);

  res.status(500).json({
    success: false,
    error: "Internal server error."
  });
});

app.listen(PORT, () => {
  console.log(`NodeDrop is running on port ${PORT}`);
});
