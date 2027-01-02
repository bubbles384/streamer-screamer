# Asset tools

Run these commands from `app/`:

- `npm run assets:generate` rebuilds `src/assets/manifest.ts` from the document. Code drawn `VFX_` entries are excluded.
- `npm run assets:import` reads `art-inbox/` in the main checkout. Use `-- --inbox /path/to/inbox` or set `ASSET_INBOX` to choose another folder. Use `-- --id ENV_STUDIO` to import one ID. Existing outputs are protected unless `--replace` is supplied.
- `npm run assets:check` lists missing, malformed and oversized files. It exits with status 1 while any required files are missing.

Each source needs a matching row in `ORIGINS.csv` with all five columns from the guide. Name a single file `ID.ext`, or name separate animation frames `ID_1.ext`, `ID_2.ext`, and so on. A single animation file must already be a horizontal sheet. Images must have the exact aspect ratio specified in the manifest; SVG dimensions must match exactly. Fonts must be WOFF2. Audio must fit the specified duration; loops must match it within 100 ms. The importer writes both OGG and M4A for audio. Sources are never modified.

The tools use Sharp and the packaged FFmpeg binary. Importing files does not update the design documents or connect them to the game. Update the Bible, manifest document and generated manifest together when an asset is approved or its status changes.
