const API_BASE_URL = "https://nodedrop-8981.onrender.com";

const fileInput = document.getElementById("fileInput");
const uploadButton = document.getElementById("uploadButton");
const dropZone = document.getElementById("dropZone");
const fileList = document.getElementById("fileList");
const resultArea = document.getElementById("resultArea");
const uploadStatus = document.getElementById("uploadStatus");
const themeToggle = document.getElementById("themeToggle");
const languageToggle = document.getElementById("languageToggle");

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
    light: "Light Theme"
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
    light: "Light Theme"
  }
};

function t(key) {
  return translations[currentLanguage][key] || key;
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(2)} MB`;
}

function showStatus(message, isError = false) {
  uploadStatus.textContent = message;
  uploadStatus.style.color = isError ? "#ff7070" : "";
}

function renderFiles() {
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

    const alreadySelected = selectedFiles.some(
      (item) => item.name === file.name && item.size === file.size
    );

    if (!alreadySelected) {
      selectedFiles.push(file);
    }
  }

  renderFiles();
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

async function copyText(value, button) {
  try {
    await navigator.clipboard.writeText(value);

    const previous = button.textContent;
    button.textContent = t("copied");

    setTimeout(() => {
      button.textContent = previous;
    }, 1500);
  } catch {
    showStatus(t("copyFailed"), true);
  }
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
  shareInput.value = file.pageUrl;

  const shareCopy = document.createElement("button");
  shareCopy.textContent = t("copyShare");
  shareCopy.addEventListener("click", () => {
    copyText(file.pageUrl, shareCopy);
  });

  const directLabel = document.createElement("p");
  directLabel.textContent = t("direct");

  const directInput = document.createElement("input");
  directInput.readOnly = true;
  directInput.value = file.url;

  const directCopy = document.createElement("button");
  directCopy.textContent = t("copyDirect");
  directCopy.addEventListener("click", () => {
    copyText(file.url, directCopy);
  });

  const openLink = document.createElement("a");
  openLink.href = file.pageUrl;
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
  if (selectedFiles.length === 0) {
    showStatus(t("empty"), true);
    return;
  }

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

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || t("failed"));
    }

    data.files.forEach((file) => {
      resultArea.appendChild(createResultCard(file));
    });

    selectedFiles = [];
    renderFiles();
    showStatus(t("success"));
  } catch (error) {
    console.error("NodeDrop upload error:", error);
    showStatus(error.message || t("failed"), true);
  } finally {
    uploadButton.disabled = false;
    uploadButton.textContent = t("upload");
  }
}

uploadButton.addEventListener("click", uploadFiles);

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("light-theme");

  themeToggle.textContent =
    document.body.classList.contains("light-theme")
      ? t("dark")
      : t("light");
});

function updateLanguage() {
  document.documentElement.lang = "en";

  document.querySelector(".hero h1").textContent = t("title");
  document.querySelector(".hero > p:last-child").textContent = t("subtitle");
  document.querySelector(".drop-zone h2").textContent = t("select");
  document.querySelector(".drop-zone > p").textContent = t("description");
  document.querySelector(".choose-button").textContent = t("choose");
  uploadButton.textContent = t("upload");
  languageToggle.textContent = t("language");

  themeToggle.textContent =
    document.body.classList.contains("light-theme")
      ? t("dark")
      : t("light");

  renderFiles();
}

languageToggle.addEventListener("click", () => {
  currentLanguage = currentLanguage === "en" ? "finglish" : "en";
  updateLanguage();
});

updateLanguage();
