# ReelFixHub – Fresh Research Rebuild

A fresh static implementation focused on practical creator workflow and clear limitations.

## Differentiators
- Multi-file image compression queue with per-file progress and download.
- Browser-only processing; no image upload endpoint.
- Honest PNG behaviour: lossless PNG encoding does not promise a target size. If re-encoding is larger, the original is retained.
- Social size presets, YouTube thumbnail canvas, safe-zone preview and video aspect preview.
- No external runtime libraries or WASM codec dependency.

## Requirements
Node.js 20+ (22 LTS recommended). No npm packages are required.

## Local development
```bash
npm install
npm run build
npm run preview
```
Open http://localhost:4321

You can also open `index.html` directly, but the worker should be tested over localhost/HTTPS.

## Cloudflare Pages
- Connect GitHub repository.
- Build command: `npm run build`
- Build output directory: `dist`
- Root directory: `/`
- Node version: 22 (environment variable `NODE_VERSION=22`)

## Functional scope / limitations
- Compressor: JPG/WebP lossy quality tuning; PNG lossless re-encode and keep-original-if-larger. A 200 KB target is not guaranteed for PNG.
- Batch processing: one file at a time in a worker, with per-file progress; the UI remains responsive.
- Resizer: common canvas presets; verify platform dimensions before publishing because platforms can change specs.
- Thumbnail maker: basic image + headline canvas; not a full layer editor.
- Safe-zone preview: approximate visual guides, not official platform UI measurements.
- Video tool: preview only. No full video export/transcoding in this release.
- Privacy, terms and copyright pages are starter notices, not legal advice. Have them reviewed for your business and jurisdiction; ensure the contact address is kept current.
- The tool directory includes a client-side search field.

## Verification
The build script copies static files into `dist`. It does not require Astro or external packages. Run `npm run build` and check the `dist` folder. Browser tests are still required on Chrome, Firefox and Safari with representative JPG, transparent PNG, WebP, large images and video files.


### PNG compression
PNG files are optimised in the image Web Worker using adaptive PNG row filters and browser zlib/deflate compression. This preserves decoded pixel values and alpha, while metadata and original ancillary chunks are not retained. Lossless optimisation cannot guarantee a smaller output or a target size. Modern browsers with `CompressionStream` support are required for this path.


## Launch release note (v4.5)
- Experimental PNG compression has been disabled to prevent stalled processing.
- PNG files selected with “Keep each original format” are passed through unchanged.
- PNG images can still be converted to WebP or JPG using the compressor.
- PNG export remains available in the Social Image Resizer and other image tools.
- JPG/WebP compression remains available. Video Aspect Preview is preview-only.
