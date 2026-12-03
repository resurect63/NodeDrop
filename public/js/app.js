const fileInput = document.getElementById("fileInput");
const fileName = document.getElementById("fileName");
const uploadBtn = document.getElementById("uploadBtn");
const uploadStatus = document.getElementById("uploadStatus");
const languageBtn = document.getElementById("languageBtn");
const themeBtn = document.getElementById("themeBtn");
const uploadCard = document.querySelector(".upload-card");

let currentLanguage = "en";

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

  try {
    localStorage.setItem("nodedrop-theme", theme);
  } catch (error) {
    // Continue without saving the preference.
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

  if (event.dataTransfer.files.length > 0) {
    fileInput.files = event.dataTransfer.files;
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

  const formData = new FormData();
  formData.append("file", file);

  uploadBtn.disabled = true;

  showStatus(
    currentLanguage === "fa"
      ? "در حال آپلود فایل..."
      : "Uploading file..."
  );

  try {
    const response = await fetch("/api/upload", {
      method: "POST",
      body: formData
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Upload failed.");
    }

    const shareUrl = result.file.url;

    uploadStatus.innerHTML = "";

    const successMessage = document.createElement("p");
    successMessage.textContent =
      currentLanguage === "fa"
        ? "فایل با موفقیت آپلود شد."
        : "File uploaded successfully.";

    const link = document.createElement("a");
    link.href = shareUrl;
    link.textContent = shareUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.textContent =
      currentLanguage === "fa" ? "کپی لینک" : "Copy link";

    copyButton.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(shareUrl);
        copyButton.textContent =
          currentLanguage === "fa" ? "کپی شد" : "Copied";
      } catch {
        showStatus(
          currentLanguage === "fa"
            ? "کپی لینک ممکن نبود."
            : "Could not copy the link.",
          true
        );
      }
    });

    uploadStatus.append(
      successMessage,
      document.createElement("br"),
      link,
      document.createElement("br"),
      copyButton
    );

    fileInput.value = "";
    updateFileName();

  } catch (error) {
    showStatus(
      error.message ||
        (currentLanguage === "fa"
          ? "آپلود انجام نشد."
          : "Upload failed."),
      true
    );
  } finally {
    uploadBtn.disabled = false;
  }
});

setLanguage("en");

let savedTheme = "light";

try {
  savedTheme = localStorage.getItem("nodedrop-theme") || "light";
} catch (error) {
  // Use the default theme.
}

setTheme(savedTheme);
