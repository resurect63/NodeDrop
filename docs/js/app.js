
const fileInput = document.getElementById("fileInput");
const fileName = document.getElementById("fileName");
const uploadBtn = document.getElementById("uploadBtn");
const uploadStatus = document.getElementById("uploadStatus");
const languageBtn = document.getElementById("languageBtn");
const themeBtn = document.getElementById("themeBtn");
const uploadCard = document.querySelector(".upload-card");

let currentLanguage = "fa";

function setLanguage(language) {
  currentLanguage = language;

  document.documentElement.lang = language;
  document.documentElement.dir = language === "fa" ? "rtl" : "ltr";
  document.body.dir = language === "fa" ? "rtl" : "ltr";

  document.querySelectorAll("[data-fa][data-en]").forEach((element) => {
    element.textContent =
      language === "fa"
        ? element.dataset.fa
        : element.dataset.en;
  });

  languageBtn.textContent = language === "fa" ? "EN" : "FA";

  updateFileName();
}

function setTheme(theme) {
  const isDark = theme === "dark";

  document.body.classList.toggle("dark", isDark);
  themeBtn.textContent = isDark ? "☀" : "☾";
  themeBtn.setAttribute(
    "aria-label",
    isDark ? "Switch to light theme" : "Switch to dark theme"
  );

  try {
    localStorage.setItem("nodedrop-theme", theme);
  } catch (error) {
    // Theme still works if browser storage is unavailable.
  }
}

function updateFileName() {
  const file = fileInput.files[0];

  if (!file) {
    fileName.textContent =
      currentLanguage === "fa"
        ? "هنوز فایلی انتخاب نشده"
        : "No file selected";
    return;
  }

  fileName.textContent = file.name;
}

function showStatus(message, isError = false) {
  uploadStatus.textContent = message;
  uploadStatus.style.color = isError ? "#d9534f" : "var(--primary-dark)";
}

languageBtn.addEventListener("click", () => {
  setLanguage(currentLanguage === "fa" ? "en" : "fa");
});

themeBtn.addEventListener("click", () => {
  const isDark = document.body.classList.contains("dark");
  setTheme(isDark ? "light" : "dark");
});

fileInput.addEventListener("change", () => {
  updateFileName();
  showStatus("");
});

uploadCard.addEventListener("dragover", (event) => {
  event.preventDefault();
  uploadCard.classList.add("drag-over");
});

uploadCard.addEventListener("dragleave", (event) => {
  if (!uploadCard.contains(event.relatedTarget)) {
    uploadCard.classList.remove("drag-over");
  }
});

uploadCard.addEventListener("drop", (event) => {
  event.preventDefault();
  uploadCard.classList.remove("drag-over");

  const files = event.dataTransfer.files;

  if (files.length > 0) {
    fileInput.files = files;
    updateFileName();
    showStatus("");
  }
});

uploadBtn.addEventListener("click", async () => {
  const file = fileInput.files[0];

  if (!file) {
    showStatus(
      currentLanguage === "fa"
        ? "لطفاً اول یک فایل انتخاب کن."
        : "Please select a file first.",
      true
    );
    return;
  }

  showStatus(
    currentLanguage === "fa"
      ? "بخش آپلود هنوز به سرور متصل نشده است."
      : "The upload service is not connected yet.",
    true
  );
});

setLanguage("fa");

let savedTheme = "light";

try {
  savedTheme = localStorage.getItem("nodedrop-theme") || "light";
} catch (error) {
  // Use the default theme.
}

setTheme(savedTheme);
