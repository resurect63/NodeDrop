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
    choose: "Choose files",
    upload: "Start uploading",
    empty: "Maximum file size: 25 MB",
    selected: (count) => `${count} file(s) selected`,
    noFile: "Please choose a file first.",
    tooLarge: "One or more files exceed the 25 MB limit.",
    backend: "Upload service is not connected yet.",
    theme: "Theme",
    dark: "Dark mode",
    light: "Light mode"
  },
  finglish: {
    choose: "Entekhab file",
    upload: "Upload ro shoro kon",
    empty: "Hadaksar size: 25 MB",
    selected: (count) => `${count} file entekhab shod`,
    noFile: "Aval ye file entekhab kon.",
    tooLarge: "Hajm yek ya chand file bishtar az 25 MB ast.",
    backend: "Upload service hanooz vasl nashode.",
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

  if (selectedFiles.length === 0) {
    fileName.textContent = t.empty;
  } else {
    fileName.textContent = t.selected(selectedFiles.length);
  }
}

function selectFiles(files) {
  selectedFiles = Array.from(files || []);
  updateFileName();
  uploadStatus.textContent = "";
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
  setLanguage(
    currentLanguage === "en" ? "finglish" : "en"
  );
});

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("light-theme");

  const isLight = document.body.classList.contains("light-theme");

  themeToggle.textContent = isLight
    ? translations[currentLanguage].dark
    : translations[currentLanguage].light;
});

uploadBtn.addEventListener("click", () => {
  const t = translations[currentLanguage];

  if (selectedFiles.length === 0) {
    uploadStatus.textContent = t.noFile;
    return;
  }

  const maxSize = 25 * 1024 * 1024;

  if (selectedFiles.some((file) => file.size > maxSize)) {
    uploadStatus.textContent = t.tooLarge;
    return;
  }

  uploadStatus.textContent = t.backend;
});

setLanguage("en");
