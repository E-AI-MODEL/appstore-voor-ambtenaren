# App store

Each folder in `apps/<slug>/` builds to one self-contained `dist/apps/<slug>.html`. That file runs from `file://` with no sibling files. `dist/index.html` is the store: an app list, an about tab, open, and download.

When someone asks to add an app, run `npm run create-app -- <slug>` and follow `.cursor/skills/create-app/SKILL.md`.

## Rules

- Mount the app with `bootstrap` from `@shared/bootstrap`, and pass `app.json` as the second argument. The shell draws the title and description, a Help & voorbeelden button when help content is passed to `bootstrap`, and a footer with the store link, the version, and the build date on one line. `App.tsx` returns only the tool. Do not copy the header, help, or footer into the app.
- Use the classes in `src/base.css`. Shared controls live in `src/_components` and are imported from `@shared/_components`: `DropZone`, `FileButton`, `Status`, `downloadBlob`, `downloadUrl`, and `previewDownload`. `style/StyleGuide.tsx` is the gallery, built to `dist/style.html`. When you add a shared style, add a specimen there.
- Put `title`, `description`, and `tags` in `apps/<slug>/app.json`. `tags` is an array of strings. `version` is an optional string. The folder name is the slug and must match `[a-z0-9-]+`.
- Import data, CSS, `.wasm`, and `.onnx` from the app folder so the build can inline them. A `.wasm` or `.onnx` import is a base64 string. Start a `.wasm` module with `loadModule` from `@shared/wasm/load`.
- Do not `fetch`, do not call `WebAssembly.instantiateStreaming`, and do not dynamic-`import()` from an app. A saved app cannot load anything else. The store page may `fetch` its own published files to pack a chosen set of apps.
- Do not add a content-policy meta tag or a `<base>` tag to source HTML. The production build adds the policy. Dev needs Vite's own scripts.
- The store address lives only in `site.json`. `url` must start with `http://` or `https://`. `github` is an optional `owner/repo`. The idea form is shown only when it is set.
- Do not write a SHA-256 into an app. `npm run build` hashes the finished HTML and publishes the digest on the store page and in `dist/apps/<slug>.html.sha256`.

## Commands

- `npm run create-app -- <slug>` creates `apps/<slug>/` with `app.json`, `index.html`, `main.tsx`, and `App.tsx`. Add `--title` and `--description` to set those fields. The slug must match `[a-z0-9-]+`, and the folder must not already exist.
- `npm run dev` serves the store at `/` and each app at `/apps/<slug>/`.
- `npm run build` writes `dist/` and fails if a page still points at an external file or a hash does not match. It also writes `dist/store.zip` with the store index, each app, and the SHA-256 sidecars.
