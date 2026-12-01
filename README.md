# Poat

An open source Canva replacement you run on your own server. Make social posts, slides, posters, cards and logos in the browser, then download them as PNG, JPG or PDF.

## Running it

### Docker

```sh
docker compose up -d
```

Open http://localhost:3000 and create an account. Data lives in the `poat-data` volume.

Once your accounts exist, set `ALLOW_SIGNUP: "false"` in `compose.yaml` and restart to stop anyone else signing up.

### Without Docker

Needs Node 22.18 or newer.

```sh
npm install
npm run build
npm start
```

## Configuration

Set these as environment variables or in a `.env` file (see `.env.example`).

| Variable         | Default  | What it does                                   |
| ---------------- | -------- | ---------------------------------------------- |
| `PORT`           | `3000`   | Port to listen on                              |
| `DATA_DIR`       | `./data` | Where the database, uploads and fonts are kept |
| `ALLOW_SIGNUP`   | `true`   | Set to `false` to turn off new accounts        |
| `SECURE_COOKIES` | `false`  | Set to `true` when serving over HTTPS          |
| `MAX_UPLOAD_MB`  | `25`     | Largest image, font or 3D model accepted       |

### Admin commands

```sh
npm run poat -- users                              # list accounts
npm run poat -- reset-password you@example.com     # prints a new password
npm run poat -- reset-password you@example.com hunter22-but-longer
```

With Docker: `docker compose exec poat node server/cli.ts reset-password you@example.com`

Resetting a password also signs that person out everywhere.

Put Poat behind a reverse proxy (Caddy, nginx, Traefik) for HTTPS. To back it up, copy the `DATA_DIR` folder.

Fonts in the font picker load from Google Fonts. Fonts you upload are served by your own server.

## What's in the editor

- Multi-page designs with page titles, reordering and duplication
- Text with any font, size, colour, spacing, alignment and case; edit text in place
- Shapes, lines and arrows, with fills, borders and rounded corners
- Image uploads (drag in, paste, or pick a file) with cropping, brightness, contrast, saturation, blur, black and white, flip and rounded corners
- 3D: built-in shapes with colour and a matte, glossy or metal finish, plus your own GLB/glTF uploads. Drag a model to turn it, or set the angle and zoom exactly
- Move, resize and rotate with snapping to the page and to other elements
- Multi-select, marquee select, grouping, locking, layer order and alignment
- Layers panel with drag to reorder
- Brand kit: colours, heading and body fonts, logos, uploaded fonts
- Templates, resize to any preset or custom size, undo and redo
- View-only share links you can turn on and off per design
- Autosave, plus a right-click menu and keyboard shortcuts (File -> Keyboard shortcuts)

## Development

```sh
npm install
npm run dev
```

This starts the API on port 3000 and Vite on http://localhost:5173 with hot reload.

```
server/            API: Hono on Node, built-in node:sqlite
  routes/          accounts, designs, uploads, fonts, brand kit, templates
  templates/       starter templates as JSON
src/
  editor/          the editor UI
    canvas/        Konva rendering, used for editing, previews and export
    panels/        side panels
  home/            home screen, projects, sign in
  lib/             document model, shapes, fonts, API client
  ui/              shared components
```

The server runs TypeScript directly through Node's type stripping, so it has no build step.

### Adding a template

Drop a JSON file in `server/templates/`. Any field you leave out of an element uses its default value, so templates stay short:

```json
{
  "title": "Bake sale",
  "category": "Events",
  "width": 1080,
  "height": 1350,
  "doc": {
    "pages": [
      {
        "background": "#fff4b8",
        "elements": [
          { "type": "shape", "shape": "ellipse", "x": 140, "y": 300, "width": 800, "height": 800, "fill": "#f76b15" },
          { "type": "text", "text": "Bake sale", "x": 90, "y": 120, "width": 900, "fontSize": 140, "fontFamily": "Fraunces", "bold": true, "align": "center" }
        ]
      }
    ]
  }
}
```

Element types are `text`, `shape`, `line`, `image` and `model`. See `src/lib/types.ts` for every field.

## Licence

MIT. See [LICENSE](LICENSE).
