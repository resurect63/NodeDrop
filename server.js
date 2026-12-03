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

const UPLOAD_DIR = path.join(__dirname, "uploads");
const DATA_DIR = path.join(__dirname, "data");
const DB_FILE = path.join(DATA_DIR, "files.json");

const MAX_FILE_SIZE = 25 * 1024 * 1024;

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, "[]");
}

app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false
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

const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    callback(null, UPLOAD_DIR);
  },
  filename: (req, file, callback) => {
    callback(null, crypto.randomBytes(24).toString("hex"));
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1
  }
});

const allowedExtensions = new Set([
  ".png", ".jpg", ".jpeg", ".gif", ".webp",
  ".pdf", ".txt", ".zip",
  ".mp3", ".mp4", ".webm",
  ".doc", ".docx", ".xls", ".xlsx"
]);

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    service: "NodeDrop",
    status: "online"
  });
});

app.post(
  "/api/upload",
  uploadLimiter,
  upload.single("file"),
  async (req, res) => {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file selected."
      });
    }

    try {
      const ext = path.extname(req.file.originalname).toLowerCase();

      if (!allowedExtensions.has(ext)) {
        fs.unlinkSync(req.file.path);

        return res.status(400).json({
          success: false,
          message: "This file type is not allowed."
        });
      }

      const id = crypto.randomBytes(12).toString("hex");

      const record = {
        id,
        filename: req.file.filename,
        originalName: path.basename(req.file.originalname),
        size: req.file.size,
        extension: ext,
        uploadedAt: new Date().toISOString()
      };

      const files = readFiles();
      files.push(record);
      saveFiles(files);

      const baseUrl = process.env.BASE_URL || `${req.protocol}://${req.get("host")}`;

      res.status(201).json({
        success: true,
        file: {
          id,
          name: record.originalName,
          size: record.size,
          url: `${baseUrl}/f/${id}`,
          downloadUrl: `${baseUrl}/raw/${id}`
        }
      });
    } catch (error) {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      console.error("Upload error:", error);

      res.status(500).json({
        success: false,
        message: "Upload failed."
      });
    }
  }
);

app.get("/api/files/:id", (req, res) => {
  const file = readFiles().find(item => item.id === req.params.id);

  if (!file) {
    return res.status(404).json({
      success: false,
      message: "File not found."
    });
  }

  res.json({
    success: true,
    file: {
      id: file.id,
      name: file.originalName,
      size: file.size,
      uploadedAt: file.uploadedAt
    }
  });
});

app.get("/raw/:id", (req, res) => {
  const file = readFiles().find(item => item.id === req.params.id);

  if (!file) {
    return res.status(404).send("File not found.");
  }

  const filePath = path.join(UPLOAD_DIR, file.filename);

  if (!fs.existsSync(filePath)) {
    return res.status(404).send("File data is missing.");
  }

  res.download(filePath, file.originalName);
});

app.get("/f/:id", (req, res) => {
  const file = readFiles().find(item => item.id === req.params.id);

  if (!file) {
    return res.status(404).send("File not found.");
  }

  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Download - NodeDrop</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          background: #f5f6f1;
          color: #252b25;
          display: grid;
          place-items: center;
          min-height: 100vh;
          margin: 0;
        }
        .card {
          background: white;
          padding: 35px;
          border-radius: 20px;
          text-align: center;
          width: min(400px, 85%);
          overflow-wrap: anywhere;
        }
        a {
          display: inline-block;
          background: #829b83;
          color: white;
          text-decoration: none;
          padding: 13px 25px;
          border-radius: 10px;
          margin-top: 20px;
        }
      </style>
    </head>
    <body>
      <main class="card">
        <h1>NodeDrop</h1>
        <h2>${escapeHtml(file.originalName)}</h2>
        <p>File size: ${file.size} bytes</p>
        <a href="/raw/${encodeURIComponent(file.id)}">Download file</a>
      </main>
    </body>
    </html>
  `);
});

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    const message = error.code === "LIMIT_FILE_SIZE"
      ? "File is too large. Maximum size is 25 MB."
      : "Upload could not be completed.";

    return res.status(400).json({
      success: false,
      message
    });
  }

  console.error(error);

  res.status(500).json({
    success: false,
    message: "Internal server error."
  });
});

app.listen(PORT, () => {
  console.log(`NodeDrop is running on port ${PORT}`);
});
