
require("dotenv").config();

const express = require("express");
const multer = require("multer");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const app = express();

const PORT = process.env.PORT || 3000;
const MAX_FILE_SIZE = Number(process.env.MAX_FILE_SIZE) || 25 * 1024 * 1024;
const MAX_FILES = 5;

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, "public");
const UPLOAD_DIR = path.join(ROOT, "uploads");
const DATA_DIR = path.join(ROOT, "data");
const DB_FILE = path.join(DATA_DIR, "files.json");

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, "[]");
}

app.use(helmet({
  contentSecurityPolicy: false
}));

app.use(express.static(PUBLIC_DIR));

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: "Too many upload requests. Please try again later."
  }
});

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: MAX_FILES
  }
});

const allowedTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "application/pdf",
  "application/zip"
]);

function readFiles() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
  } catch {
    return [];
  }
}

function writeFiles(files) {
  const tempFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(files, null, 2));
  fs.renameSync(tempFile, DB_FILE);
}

function safeId() {
  return crypto.randomBytes(16).toString("hex");
}

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "NodeDrop"
  });
});

app.post(
  "/api/upload",
  uploadLimiter,
  upload.array("files", MAX_FILES),
  async (req, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          error: "Please select at least one file."
        });
      }

      const { fileTypeFromBuffer } = await import("file-type");

      const detectedFiles = [];

      for (const file of req.files) {
        const detected = await fileTypeFromBuffer(file.buffer);

        if (!detected || !allowedTypes.has(detected.mime)) {
          return res.status(415).json({
            error: "One or more file types are not supported."
          });
        }

        detectedFiles.push({
          file,
          detected
        });
      }

      const records = readFiles();
      const uploadedFiles = [];

      for (const item of detectedFiles) {
        const id = safeId();
        const filename = `${id}.${item.detected.ext}`;
        const destination = path.join(UPLOAD_DIR, filename);

        fs.writeFileSync(destination, item.file.buffer, {
          flag: "wx"
        });

        const record = {
          id,
          filename,
          originalName: path.basename(item.file.originalname),
          mimeType: item.detected.mime,
          size: item.file.size,
          createdAt: new Date().toISOString()
        };

        records.push(record);

        uploadedFiles.push({
          id,
          name: record.originalName,
          size: record.size,
          url: `${req.protocol}://${req.get("host")}/f/${id}`
        });
      }

      writeFiles(records);

      res.status(201).json({
        success: true,
        files: uploadedFiles
      });

    } catch (error) {
      console.error("Upload error:", error);

      res.status(500).json({
        error: "Upload failed. Please try again."
      });
    }
  }
);

app.get("/api/files/:id", (req, res) => {
  const record = readFiles().find(
    file => file.id === req.params.id
  );

  if (!record) {
    return res.status(404).json({
      error: "File not found."
    });
  }

  res.json({
    id: record.id,
    name: record.originalName,
    size: record.size,
    mimeType: record.mimeType,
    createdAt: record.createdAt
  });
});

app.get("/raw/:id", (req, res) => {
  const record = readFiles().find(
    file => file.id === req.params.id
  );

  if (!record) {
    return res.status(404).send("File not found.");
  }

  const filePath = path.join(UPLOAD_DIR, record.filename);

  if (!fs.existsSync(filePath)) {
    return res.status(404).send("File is no longer available.");
  }

  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Type", record.mimeType);
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${record.id}.${path.extname(record.filename).slice(1)}"`
  );

  res.sendFile(filePath);
});

app.get("/f/:id", (req, res) => {
  const record = readFiles().find(
    file => file.id === req.params.id
  );

  if (!record) {
    return res.status(404).send("File not found.");
  }

  const safeName = record.originalName.replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);

  res.type("html").send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Shared file | NodeDrop</title>
      <style>
        body {
          margin: 0;
          min-height: 100vh;
          display: grid;
          place-items: center;
          background: #090914;
          color: #f7f7ff;
          font-family: Arial, sans-serif;
        }
        main {
          width: min(420px, calc(100% - 48px));
          padding: 32px;
          text-align: center;
          border: 1px solid #55418a;
          border-radius: 22px;
          background: #17172a;
        }
        h1 {
          background: linear-gradient(90deg, #a78bfa, #60a5fa, #f472b6);
          background-clip: text;
          color: transparent;
        }
        a {
          display: inline-block;
          margin-top: 20px;
          padding: 13px 22px;
          border-radius: 10px;
          background: linear-gradient(90deg, #8b5cf6, #3b82f6);
          color: white;
          text-decoration: none;
        }
        p { color: #aaa; overflow-wrap: anywhere; }
      </style>
    </head>
    <body>
      <main>
        <h1>NodeDrop</h1>
        <h2>Your file is ready</h2>
        <p>${safeName}</p>
        <a href="/raw/${record.id}">Download file</a>
      </main>
    </body>
    </html>
  `);
});

app.use((req, res) => {
  res.status(404).json({
    error: "Page not found."
  });
});

app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    return res.status(400).json({
      error: error.code === "LIMIT_FILE_SIZE"
        ? "File exceeds the upload size limit."
        : "Upload limit exceeded."
    });
  }

  console.error(error);

  res.status(500).json({
    error: "Internal server error."
  });
});

app.listen(PORT, () => {
  console.log(`NodeDrop server running on port ${PORT}`);
});
