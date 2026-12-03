<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#101322">
  <meta name="description" content="NodeDrop - Upload and share images, videos and files.">
  <title>NodeDrop - File Sharing</title>
  <link rel="stylesheet" href="./css/style.css">
</head>
<body>
  <header class="site-header">
    <a class="logo" href="./">NodeDrop</a>
    <nav>
      <button id="themeToggle" type="button">Toggle Theme</button>
      <button id="languageToggle" type="button">English / Finglish</button>
    </nav>
  </header>

  <main class="container">
    <section class="hero">
      <p class="eyebrow">SIMPLE FILE SHARING</p>
      <h1>Upload. Share. Done.</h1>
      <p>Upload images, videos and files. Get a link and share it anywhere.</p>
    </section>

    <section class="upload-panel">
      <div id="dropZone" class="drop-zone">
        <div class="upload-icon">+</div>
        <h2>Select your files</h2>
        <p>Drag and drop files here or choose from your device.</p>

        <label class="choose-button" for="fileInput">
          Choose Files
        </label>

        <input
          id="fileInput"
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm,application/pdf,application/zip"
          multiple
          hidden
        >

        <p class="file-limits">
          Maximum 5 files · 25 MB per file
        </p>
      </div>

      <div id="fileList" class="file-list"></div>

      <button id="uploadButton" class="upload-button" type="button">
        Upload Files
      </button>

      <p id="uploadStatus" role="status" aria-live="polite"></p>
    </section>

    <section class="results-section">
      <h2>Your links</h2>
      <div id="resultArea" class="result-area"></div>
    </section>

    <section class="features">
      <article>
        <h3>Image Sharing</h3>
        <p>Share direct image links and preview pages.</p>
      </article>

      <article>
        <h3>Video Support</h3>
        <p>Upload MP4 and WebM videos.</p>
      </article>

      <article>
        <h3>Easy Sharing</h3>
        <p>Copy your links and share them with others.</p>
      </article>
    </section>
  </main>

  <footer>
    <p>NodeDrop - Simple file sharing.</p>
  </footer>

  <script src="./js/app.js" defer></script>
</body>
</html>
