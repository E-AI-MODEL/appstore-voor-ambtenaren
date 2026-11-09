# Appstore voor ambtenaren

A static store of offline apps. Each app builds to one HTML file with its JavaScript, CSS, and WASM inlined. Someone can download that file and open it via `file://`. `dist/` is the site you publish.

## Setup

```bash
npm install
```

Set the store name and public URL in `site.json` before you publish. Every app footer links there. The URL must start with `http://` or `https://`. `github` is an optional `owner/repo`. When it is set, the store shows a form that opens a prefilled GitHub issue. Leave it empty to hide the form.

```json
{
  "name": "Appstore voor ambtenaren",
  "url": "https://example.com/",
  "github": ""
}
```

## Commands

```bash
npm run dev
npm run create-app -- <slug> --title "Name" --description "One sentence."
npm run build
```

`npm run dev` serves the store at http://localhost:5173/. Each app is at `/apps/<slug>/`. The component gallery is at `/style.html`.

`npm run create-app` adds `apps/<slug>/`. The slug matches `[a-z0-9-]+`. `--title` and `--description` are optional.

`npm run build` writes `dist/` and checks that every page is self-contained. It also writes `dist/apps/<slug>.html.sha256`. The store lists the same SHA-256. Check a download with:

```bash
shasum -a 256 -c add.html.sha256
```

Run that from the folder that contains the HTML file.

## Add an app

Put the app in `apps/<slug>/`. The folder name is the download filename. `app.json` needs a `title`, a `description`, and a `tags` array. `version` is optional.

`bootstrap` wraps every app in the same page: title, description, a Help & voorbeelden button when you pass help content, and a footer with the store link, the version, and the build date. Put the tool itself in `App.tsx`. Pass how-to and examples as the third argument. Shared controls live in `src/base.css` (`panel`, `field`, `button`, `button secondary`, `actions`, `status info`, `status success`, `status warning`, `status error`) and in `src/_components` (`DropZone`, `FileButton`, `Status`, and the download helpers).

Import anything the app needs, including `.wasm`. The build inlines those imports. A saved file cannot `fetch` other files.

Agents working in this repo should follow `AGENTS.md`.

## Publish

Upload the contents of `dist/`. `index.html` is the store. `apps/<slug>.html` is a downloadable app. `store.zip` is that index plus every app and its SHA-256 file. “Download alle apps” opens a list. Leaving every app ticked downloads `store.zip`. Unticking apps packs a smaller zip in the browser, and the index in that zip lists only those apps. No server routes are required. The store page may read its own files. Each app still cannot.
