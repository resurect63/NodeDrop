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
    selected: count => `${count} file(s) selected`,
    noFile: "Please choose a file first.",
    tooLarge: "One or more files exceed the 25 MB limit.",
    uploading: "Uploading...",
    success: "Upload complete!",
    failed: "Upload failed. Please try again.",
    copy: "Copy link",
    copied: "Link copied!",
    theme: "Theme",
    dark: "Dark mode",
    light: "Light mode"
  },
  finglish: {
    empty: "Hadaksar size: 25 MB",
    selected: count => `${count} file entekhab shod`,
    noFile: "Aval ye file entekhab kon.",
    tooLarge: "Hajm file bishtar az 25 MB ast.",
    uploading: "Dar hale upload...",
    success: "Upload ba movafaghiat anjam shod!",
    failed: "Upload anjam nashod. Dobare talash kon.",
    copy: "Copy link",
    copied: "Link copy shod!",
    theme: "Theme",
    dark: "Dark mode",
    light: "Light mode"
  }
};

function setLanguage(language) {
  currentLanguage = language;

  document.documentElement.lang =
    language === "en" ? "en" : "x-finglish";

  document.querySelectorAll("[data-en]").forEach(element => {
    const value = element.dataset[language];

    if (value) element.textContent = value;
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

fileInput.addEventListener("change", () => {
  selectFiles(fileInput.files);
});

["dragenter", "dragover"].forEach(eventName => {
  dropZone.addEventListener(eventName, event => {
    event.preventDefault();
    dropZone.classList.add("drag-over");
  });
});

["dragleave", "drop"].forEach(eventName => {
  dropZone.addEventListener(eventName, event => {
    event.preventDefault();
    dropZone.classList.remove("drag-over");
  });
});

dropZone.addEventListener("drop", event => {
  selectFiles(event.dataTransfer.files);
});

languageToggle.addEventListener("click", () => {
  setLanguage(
    currentLanguage === "en" ? "finglish" : "en"
  );
});

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("light-theme");

  const t = translations[currentLanguage];

  themeToggle.textContent =
    document.body.classList.contains("light-theme")
      ? t.dark
      : t.light;
});

uploadBtn.addEventListener("click", async () => {
  const t = translations[currentLanguage];

  if (!selectedFiles.length) {
    uploadStatus.textContent = t.noFile;
    return;
  }

  const maxSize = 25 * 1024 * 1024;

  if (selectedFiles.some(file => file.size > maxSize)) {
    uploadStatus.textContent = t.tooLarge;
    return;
  }

  const formData = new FormData();

  selectedFiles.forEach(file => {
    formData.append("files", file);
  });

  uploadBtn.disabled = true;
  uploadStatus.textContent = t.uploading;

  try {
    const response = await fetch("/api/upload", {
      method: "POST",
      body: formData
    });

    const result = await response.json();

    if (!response.ok || !result.files?.length) {
      throw new Error(result.error || "Upload failed");
    }

    uploadStatus.textContent = t.success;

    result.files.forEach(file => {
      const link = document.createElement("a");
      link.href = file.url;
      link.textContent = file.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.className = "uploaded-file-link";

      const copyButton = document.createElement("button");
      copyButton.type = "button";
      copyButton.textContent = t.copy;

      copyButton.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(file.url);
          copyButton.textContent = t.copied;
        } catch {
          copyButton.textContent = "Copy unavailable";
        }
      });

      const item = document.createElement("div");
      item.className = "uploaded-file-result";
      item.append(link, copyButton);

      uploadStatus.appendChild(item);
    });

    selectedFiles = [];
    fileInput.value = "";
    updateFileName();

  } catch (error) {
    uploadStatus.textContent =
      `${t.failed} ${error.message}`;
  } finally {
    uploadBtn.disabled = false;
  }
});

setLanguage("en");
