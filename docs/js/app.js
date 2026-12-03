const API_BASE_URL = "https://nodedrop-8981.onrender.com";

const $ = (selector) => document.querySelector(selector);
const byId = (id) => document.getElementById(id);

const fileInput = byId("fileInput");
const uploadButton = byId("uploadButton");
const dropZone = byId("dropZone");
const fileList = byId("fileList");
const resultArea = byId("resultArea");
const uploadStatus = byId("uploadStatus");
const themeToggle = byId("themeToggle");
const languageToggle = byId("languageToggle");

let selectedFiles = [];
let currentLanguage = "en";

const translations = {
  en: {
    title: "Upload. Share. Done.",
    subtitle: "Upload images, videos and files. Get a link and share it anywhere.",
    select: "Select your files",
    description: "Drag and drop files here or choose from your device.",
    choose: "Choose Files",
    upload: "Upload Files",
    uploading: "Uploading...",
    share: "Share Link",
    direct: "Direct Link",
    copyShare: "Copy Share Link",
    copyDirect: "Copy Direct Link",
    open: "Open Share Page",
    remove: "Remove",
    success: "Upload completed successfully.",
    empty: "Please select at least one file.",
    language: "Finglish",
    copied: "Copied",
    copyFailed: "Copy failed. Please copy the link manually.",
    failed: "Upload failed. Please try again.",
    tooMany: "Maximum 5 files allowed.",
    tooLarge: "File exceeds the 25 MB limit.",
    dark: "Dark Theme",
    light: "Light Theme",
    connection: "Cannot connect to the upload server. Please try again.",
    invalidResponse: "The server returned an invalid response."
  },

  finglish: {
    title: "Upload kon. Share kon. Tamoom!",
    subtitle: "Ax, video va file upload kon va linkesh ro harja mikhay share kon.",
    select: "File haye khodet ro entekhab kon",
    description: "File ro inja bendaz ya az device entekhab kon.",
    choose: "Entekhab File",
    upload: "Upload File Ha",
    uploading: "Dar hale upload...",
    share: "Share Link",
    direct: "Direct Link",
    copyShare: "Copy Share Link",
    copyDirect: "Copy Direct Link",
    open: "Baz kardan Safhe",
    remove: "Hazf",
    success: "Upload ba movafaghiyat anjam shod.",
    empty: "Aval ye file entekhab kon.",
    language: "English",
    copied: "Copy shod",
    copyFailed: "Copy nashod. Link ro manual copy kon.",
    failed: "Upload anjam nashod. Dobare talash kon.",
    tooMany: "Hadaksar 5 file mojaz ast.",
    tooLarge: "Hajm file bishtar az 25 MB ast.",
    dark: "Dark Theme",
    light: "Light Theme",
    connection: "Etesal be server bargharar nashod. Dobare talash kon.",
    invalidResponse: "Pasokh server motabar nist."
  }
};

function t(key) {
  return translations[currentLanguage][key] || key;
}

function showStatus(message, isError = false) {
  if (!uploadStatus) return;

  uploadStatus.textContent = message;
  uploadStatus.style.color = isError ? "#ff7070" : "";
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(2)} MB`;
}

function renderFiles() {
  if (!fileList) return;

  fileList.innerHTML = "";

  selectedFiles.forEach((file, index) => {
    const item = document.createElement("div");
    item.className = "file-item";

    const details = document.createElement("div");
    details.className = "file-details";

    const name = document.createElement("strong");
    name.textContent = file.name;

    const size = document.createElement("span");
    size.textContent = formatSize(file.size);

    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = t("remove");

    remove.addEventListener("click", () => {
      selectedFiles.splice(index, 1);
      renderFiles();
    });

    details.append(name, size);
    item.append(details, remove);
    fileList.appendChild(item);
  });
}

function addFiles(files) {
  for (const file of Array.from(files || [])) {
    if (selectedFiles.length >= 5) {
      showStatus(t("tooMany"), true);
      break;
    }

    if (file.size > 25 * 1024 * 1024) {
      showStatus(`${file.name}: ${t("tooLarge")}`, true);
      continue;
    }

    const exists = selectedFiles.some(
      (item) => item.name === file.name && item.size === file.size
    );

    if (!exists) selectedFiles.push(file);
  }

  renderFiles();
}

function copyText(value, button) {
  if (!value) return;

  navigator.clipboard.writeText(value)
    .then(() => {
      const previous = button.textContent;
      button.textContent = t("copied");

      setTimeout(() => {
        button.textContent = previous;
      }, 1500);
    })
    .catch(() => showStatus(t("copyFailed"), true));
}

function createResultCard(file) {
  const card = document.createElement("div");
  card.className = "result-card";

  const heading = document.createElement("h3");
  heading.textContent = file.name;

  const shareLabel = document.createElement("p");
  shareLabel.textContent = t("share");

  const shareInput = document.createElement("input");
  shareInput.readOnly = true;
  shareInput.value = file.pageUrl || "";

  const shareCopy = document.createElement("button");
  shareCopy.type = "button";
  shareCopy.textContent = t("copyShare");
  shareCopy.addEventListener("click", () => {
    copyText(file.pageUrl, shareCopy);
  });

  const directLabel = document.createElement("p");
  directLabel.textContent = t("direct");

  const directInput = document.createElement("input");
  directInput.readOnly = true;
  directInput.value = file.url || "";

  const directCopy = document.createElement("button");
  directCopy.type = "button";
  directCopy.textContent = t("copyDirect");
  directCopy.addEventListener("click", () => {
    copyText(file.url, directCopy);
  });

  const openLink = document.createElement("a");
  openLink.href = file.pageUrl || file.url || "#";
  openLink.target = "_blank";
  openLink.rel = "noopener noreferrer";
  openLink.textContent = t("open");

  card.append(
    heading,
    shareLabel,
    shareInput,
    shareCopy,
    directLabel,
    directInput,
    directCopy,
    openLink
  );

  return card;
}

async function uploadFiles() {
  if (!selectedFiles.length) {
    showStatus(t("empty"), true);
    return;
  }

  if (!uploadButton) return;

  const formData = new FormData();

  selectedFiles.forEach((file) => {
    formData.append("files", file);
  });

  uploadButton.disabled = true;
  uploadButton.textContent = t("uploading");
  showStatus(t("uploading"));

  try {
    const response = await fetch(`${API_BASE_URL}/api/upload`, {
      method: "POST",
      body: formData
    });

    let data;

    try {
      data = await response.json();
    } catch {
      throw new Error(t("invalidResponse"));
    }

    if (!response.ok || !data.success) {
      throw new Error(data.error || t("failed"));
    }

    if (!Array.isArray(data.files) || !data.files.length) {
      throw new Error(t("invalidResponse"));
    }

    data.files.forEach((file) => {
      if (resultArea) {
        resultArea.appendChild(createResultCard(file));
      }
    });

    selectedFiles = [];
    renderFiles();
    showStatus(t("success"));

  } catch (error) {
    console.error("NodeDrop upload error:", error);

    const message = error instanceof TypeError
      ? t("connection")
      : error.message || t("failed");

    showStatus(message, true);

  } finally {
    uploadButton.disabled = false;
    uploadButton.textContent = t("upload");
  }
}

function updateLanguage() {
  const heroTitle = $(".hero h1");
  const heroSubtitle = $(".hero > p:last-child");
  const dropTitle = $(".drop-zone h2");
  const dropDescription = $(".drop-zone > p");
  const chooseButton = $(".choose-button");

  if (heroTitle) heroTitle.textContent = t("title");
  if (heroSubtitle) heroSubtitle.textContent = t("subtitle");
  if (dropTitle) dropTitle.textContent = t("select");
  if (dropDescription) dropDescription.textContent = t("description");
  if (chooseButton) chooseButton.textContent = t("choose");

  if (uploadButton && !uploadButton.disabled) {
    uploadButton.textContent = t("upload");
  }

  if (languageToggle) {
    languageToggle.textContent = t("language");
  }

  if (themeToggle) {
    themeToggle.textContent = document.body.classList.contains("light-theme")
      ? t("dark")
      : t("light");
  }

  renderFiles();
}

function initialize() {
  if (!fileInput || !uploadButton || !dropZone ||
      !fileList || !resultArea || !uploadStatus ||
      !themeToggle || !languageToggle) {
    console.error("NodeDrop: One or more required HTML elements are missing.");
    showStatus("Site initialization failed. Please check the HTML elements.", true);
    return;
  }

  fileInput.addEventListener("change", (event) => {
    addFiles(event.target.files);
    fileInput.value = "";
  });

  ["dragenter", "dragover"].forEach((eventName) => {
    dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      dropZone.classList.add("drag-over");
    });
  });

  ["dragleave", "drop"].forEach((eventName) => {
    dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      dropZone.classList.remove("drag-over");
    });
  });

  dropZone.addEventListener("drop", (event) => {
    event.preventDefault();
    addFiles(event.dataTransfer.files);
  });

  uploadButton.addEventListener("click", uploadFiles);

  themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("light-theme");
    updateLanguage();
  });

  languageToggle.addEventListener("click", () => {
    currentLanguage = currentLanguage === "en" ? "finglish" : "en";
    updateLanguage();
  });

  updateLanguage();
}

initialize();
