const fileInput = document.getElementById("fileInput");
const uploadButton = document.getElementById("uploadButton");
const dropZone = document.getElementById("dropZone");
const fileList = document.getElementById("fileList");
const resultArea = document.getElementById("resultArea");
const uploadStatus = document.getElementById("uploadStatus");

let selectedFiles = [];

const allowedExtensions = [
  "jpg", "jpeg", "png", "gif", "webp",
  "mp4", "webm", "pdf", "zip"
];

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function showStatus(message, isError = false) {
  if (!uploadStatus) return;

  uploadStatus.textContent = message;
  uploadStatus.style.color = isError ? "#ff7070" : "inherit";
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
    remove.textContent = "Remove";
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
  const incoming = Array.from(files);

  for (const file of incoming) {
    const extension = file.name.split(".").pop().toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      showStatus(`Unsupported file: ${file.name}`, true);
      continue;
    }

    if (file.size > 25 * 1024 * 1024) {
      showStatus(`${file.name} exceeds the 25 MB limit.`, true);
      continue;
    }

    if (selectedFiles.length >= 5) {
      showStatus("You can upload up to 5 files at a time.", true);
      break;
    }

    selectedFiles.push(file);
  }

  renderFiles();
}

if (fileInput) {
  fileInput.addEventListener("change", (event) => {
    addFiles(event.target.files);
    fileInput.value = "";
  });
}

if (dropZone) {
  dropZone.addEventListener("dragover", (event) => {
    event.preventDefault();
    dropZone.classList.add("drag-over");
  });

  dropZone.addEventListener("dragleave", () => {
    dropZone.classList.remove("drag-over");
  });

  dropZone.addEventListener("drop", (event) => {
    event.preventDefault();
    dropZone.classList.remove("drag-over");
    addFiles(event.dataTransfer.files);
  });
}

function createResultCard(file) {
  const card = document.createElement("div");
  card.className = "result-card";

  const heading = document.createElement("h3");
  heading.textContent = file.name;

  const shareLabel = document.createElement("p");
  shareLabel.textContent = "Share Link";

  const shareInput = document.createElement("input");
  shareInput.type = "text";
  shareInput.readOnly = true;
  shareInput.value = file.pageUrl;

  const shareCopy = document.createElement("button");
  shareCopy.type = "button";
  shareCopy.textContent = "Copy Share Link";
  shareCopy.addEventListener("click", () => {
    copyText(file.pageUrl, shareCopy);
  });

  const directLabel = document.createElement("p");
  directLabel.textContent = "Direct Link";

  const directInput = document.createElement("input");
  directInput.type = "text";
  directInput.readOnly = true;
  directInput.value = file.url;

  const directCopy = document.createElement("button");
  directCopy.type = "button";
  directCopy.textContent = "Copy Direct Link";
  directCopy.addEventListener("click", () => {
    copyText(file.url, directCopy);
  });

  const openLink = document.createElement("a");
  openLink.href = file.pageUrl;
  openLink.target = "_blank";
  openLink.rel = "noopener noreferrer";
  openLink.textContent = "Open Share Page";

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

async function copyText(value, button) {
  try {
    await navigator.clipboard.writeText(value);
    const previous = button.textContent;
    button.textContent = "Copied";
    setTimeout(() => {
      button.textContent = previous;
    }, 1500);
  } catch {
    showStatus("Could not copy automatically. Select and copy the link.", true);
  }
}

async function uploadFiles() {
  if (selectedFiles.length === 0) {
    showStatus("Please select at least one file.", true);
    return;
  }

  const formData = new FormData();

  selectedFiles.forEach((file) => {
    formData.append("files", file);
  });

  uploadButton.disabled = true;
  uploadButton.textContent = "Uploading...";
  showStatus("Uploading your files...");

  try {
    const response = await fetch("/api/upload", {
      method: "POST",
      body: formData
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Upload failed.");
    }

    if (resultArea) {
      resultArea.innerHTML = "";

      data.files.forEach((file) => {
        resultArea.appendChild(createResultCard(file));
      });
    }

    selectedFiles = [];
    renderFiles();
    showStatus("Upload completed successfully.");
  } catch (error) {
    showStatus(error.message || "Something went wrong.", true);
  } finally {
    uploadButton.disabled = false;
    uploadButton.textContent = "Upload Files";
  }
}

if (uploadButton) {
  uploadButton.addEventListener("click", uploadFiles);
}
