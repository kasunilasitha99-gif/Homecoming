# Kasuni & Lasitha Homecoming Invitation

Separate Cloudflare Worker project for the Homecoming invitation. The invitation editor creates a short guest link and a private editor link. Guest responses and anonymous view counts are stored in D1.

## Included

- Red, gold, and ivory invitation and editor
- Generated couple illustration at `public/assets/homecoming-couple.png`
- Original wedding instrumental at `public/assets/homecoming-wedding-instrumental.mp3`
- Default event details for 27 January 2027, 6:00 PM onwards, at Ahas Pokuna Holiday Resort

## Deploy

Run these commands from this folder:

```bash
npm install
npx wrangler login --device
npx wrangler d1 create kasuni-lasitha-homecoming
```

Copy the database ID printed by Wrangler into `wrangler.toml`, replacing `REPLACE_WITH_YOUR_D1_DATABASE_ID`. Then run:

```bash
npm run migrate:remote
npm run deploy
```

The expected address is `https://kasuni-lasitha-homecoming.kasunilasitha.workers.dev/` if the account's `kasunilasitha.workers.dev` subdomain is active and that Worker name is available.

Open the address with `?edit=1` to load the editor. Click **Create Links** to get the short guest URL and private editor URL. Keep the editor link private.

## Local preview

After setting the D1 ID, run `npm run migrate:local`, then `npm run dev`. Wrangler shows a local preview address. Open it with `?edit=1` for the editor.
