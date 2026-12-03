# NodeDrop

A simple and modern file upload and sharing platform built with Node.js.

## Features

- Persian and English interface
- Light and dark themes
- Responsive design
- File upload system
- Unique sharing links
- File downloads
- Upload size limits
- Rate limiting

## Technologies

- HTML
- CSS
- JavaScript
- Node.js
- Express
- Multer

## Project Structure

```text
NodeDrop/
├── docs/
│   ├── index.html
│   ├── css/
│   │   └── style.css
│   └── js/
│       └── app.js
├── package.json
├── server.js
├── .env.example
├── .gitignore
└── README.md
```

## Installation

Make sure Node.js 20 or newer is installed.

Clone the repository:

```bash
git clone YOUR_REPOSITORY_URL
cd NodeDrop
```

Install dependencies:

```bash
npm install
```

Create the environment file:

```bash
cp .env.example .env
```

Start the server:

```bash
npm start
```

Open the following address:

```text
http://localhost:3000
```

## Configuration

Configure your `.env` file:

```env
PORT=3000
BASE_URL=http://localhost:3000
MAX_FILE_SIZE=26214400
```

## Deployment

The `docs/` directory contains the static frontend and can be deployed using GitHub Pages.

The Node.js backend requires a Node.js hosting service with persistent file storage.

GitHub Pages cannot run the Node.js backend.

## Security

- Upload size limits
- Request rate limiting
- Random file identifiers
- Helmet security headers

Additional security checks are required before public production use.

## License

MIT License
