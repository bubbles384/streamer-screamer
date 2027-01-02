# Asset tools

Run these commands from `app/`:

- `npm run assets:generate` rebuilds `src/assets/manifest.ts` from the document. Entries whose origin says "no file" are drawn in code and excluded.
- `npm run assets:import` reads `art-inbox/` in the main checkout. Use `-- --inbox /path/to/inbox` or set `ASSET_INBOX` to choose another folder. Use `-- --id ENV_STUDIO` to import one ID. Existing outputs are protected unless `--replace` is supplied.
- `npm run assets:placeholders` redraws the placeholder art from `tools/placeholders/`. It records a fingerprint of each file it writes in `tools/placeholders/record.json`. A file that no longer matches is real art and is never overwritten, and the importer replaces a placeholder without `--replace`.
- `npm run assets:check` lists missing, malformed and oversized files. It exits with status 1 while any required files are missing.

Each source needs a matching row in `ORIGINS.csv` with all five columns from the guide. Name a single file `ID.ext`, or name separate animation frames `ID_1.ext`, `ID_2.ext`, and so on. A single animation file must already be a horizontal sheet. Rooms (`ENV_`) and portraits (`EXP_`) may differ from the manifest shape by up to 12% and are trimmed at the edges, never stretched. Other images must match it. One picture for an animated asset is used as a still in every frame. SVG dimensions must match exactly. Fonts must be WOFF2. One-shot sounds lose their leading silence and are cut to the listed length with a short fade. Loops must already match their length within 100 ms. The importer writes both OGG and M4A for audio. Sources are never modified.

The tools use Sharp and the packaged FFmpeg binary. Importing files does not update the design documents or connect them to the game. Update the Bible, manifest document and generated manifest together when an asset is approved or its status changes.
