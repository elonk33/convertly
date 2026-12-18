# Hyrule Converter

A browser-based converter for common image, text-document, and audio formats. Files are processed locally in your browser and are not uploaded.

## Supported conversions

- Images: JPG, PNG, and WebP
- Documents: TXT, Markdown, JSON, CSV, and plain-text PDF export
- Audio: common browser-decodable audio formats to WAV
- PDF tools: merge PDFs and re-save PDFs with object-stream compression

PDF features use the bundled [pdf-lib](https://github.com/Hopding/pdf-lib) library (MIT licensed). No uploaded file is sent to a server.

## Run locally

Run `npm start` and open http://localhost:4173.

## Deployment

The site is published with GitHub Pages from the `main` branch using the workflow in `.github/workflows/deploy.yml`.
