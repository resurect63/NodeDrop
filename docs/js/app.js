const API_BASE_URL = "https://nodedrop-8981.onrender.com";

const fileInput = document.getElementById("fileInput");
const dropZone = document.getElementById("dropZone");
const fileName = document.getElementById("fileName");
const uploadBtn = document.getElementById("uploadBtn");
const uploadStatus = document.getElementById("uploadStatus");
const languageToggle = document.getElementById("languageToggle");
const themeToggle = document.getElementById("themeToggle");

let selectedFiles = [];
let currentLanguage = "en";

const translations = {
  en: {
    empty: "Maximum file size: 25 MB",
    selected: (count) => `${count} file(s) selected`,
    noFile: "Please choose a file first.",
    tooLarge: "One or more files exceed the 25 MB limit.",
    uploading: "Uploading files...",
    success: "Files uploaded successfully!",
    failed: "Upload failed. Please try again.",
    theme: "Theme",
    dark: "Dark mode",
    light: "Light mode"
  },
  finglish: {
    empty: "Hadaksar size: 25 MB",
    selected: (count) => `${count} file entekhab shod`,
    noFile: "Aval ye file entekhab kon.",
    tooLarge: "Hajm yek ya chand file bishtar az 25 MB ast.",
    uploading: "Dar hale upload...",
    success: "File ha ba movafaghiat upload shodand!",
    failed: "Upload anjam nashod. Dobare talash kon.",
    theme: "Theme",
    dark: "Dark mode",
    light: "Light mode"
  }
};

function setLanguage(language) {
  currentLanguage = language;

  document.documentElement.lang =
    language === "en" ? "en" : "x-finglish";

  document.querySelectorAll("[data-en]").forEach((element) => {
    const value = element.dataset[language];

    if (value) {
      element.textContent = value;
    }
  });

  languageToggle.textContent =
    language === "en" ? "Finglish" : "English";

  updateFileName();
}

function updateFileName() {
  const t = translations[currentLanguage];

  fileName.textContent = selectedFiles.length
    ? t.selected(selectedFiles.length)
    : t.empty;
}

function selectFiles(files) {
  selectedFiles = Array.from(files || []);
  updateFileName();
  uploadStatus.textContent = "";
}

function showResults(files) {
  let resultArea = document.getElementById("resultArea");

  if (!resultArea) {
    resultArea = document.createElement("div");
    resultArea.id = "resultArea";
    uploadStatus.insertAdjacentElement("afterend", resultArea);
  }

  resultArea.innerHTML = "";

  files.forEach((file) => {
    const card = document.createElement("div");
    card.className = "result-card";

    const title = document.createElement("p");
    title.textContent = file.name;

    const shareLabel = document.createElement("p");
    shareLabel.textContent = "Share link";

    const shareLink = document.createElement("a");
    shareLink.href = file.pageUrl;
    shareLink.textContent = file.pageUrl;
    shareLink.target = "_blank";
    shareLink.rel = "noopener noreferrer";

    const directLabel = document.createElement("p");
    directLabel.textContent = "Direct link";

    const directLink = document.createElement("a");
    directLink.href = file.url;
    directLink.textContent = file.url;
    directLink.target = "_blank";
    directLink.rel = "noopener noreferrer";

    card.append(
      title,
      shareLabel,
      shareLink,
      directLabel,
      directLink
    );

    resultArea.appendChild(card);
  });
}

fileInput.addEventListener("change", () => {
  selectFiles(fileInput.files);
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
  selectFiles(event.dataTransfer.files);
});

languageToggle.addEventListener("click", () => {
  setLanguage(currentLanguage === "en" ? "finglish" : "en");
});

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("light-theme");

  const isLight = document.body.classList.contains("light-theme");

  themeToggle.textContent = isLight
    ? translations[currentLanguage].dark
    : translations[currentLanguage].light;
});

uploadBtn.addEventListener("click", async () => {
  const t = translations[currentLanguage];

  if (selectedFiles.length === 0) {
    uploadStatus.textContent = t.noFile;
    return;
  }

  if (selectedFiles.length > 5) {
    uploadStatus.textContent = "Maximum 5 files per upload.";
    return;
  }

  const maxSize = 25 * 1024 * 1024;

  if (selectedFiles.some((file) => file.size > maxSize)) {
    uploadStatus.textContent = t.tooLarge;
    return;
  }

  const formData = new FormData();

  selectedFiles.forEach((file) => {
    formData.append("files", file);
  });

  uploadBtn.disabled = true;
  uploadStatus.textContent = t.uploading;

  try {
    const response = await fetch(`${API_BASE_URL}/api/upload`, {
      method: "POST",
      body: formData
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.error || "Upload failed");
    }

    showResults(result.files);
    uploadStatus.textContent = t.success;
    selectedFiles = [];
    fileInput.value = "";
    updateFileName();
  } catch (error) {
    console.error("Upload error:", error);
    uploadStatus.textContent = t.failed;
  } finally {
    uploadBtn.disabled = false;
  }
});

setLanguage("en");
