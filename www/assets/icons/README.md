# Chip App Icons

Run `npm run build:icons` to regenerate the logo and icons from `chip-savage-art.png`.

- `chip-savage-art.png`: source illustration used by the icon generator.
- `chip-savage-logo.svg`: full-color illustration with exact CHIP SAVAGE lettering and a title-safe fade.
- `chip-play-store-512.png`: opaque 512x512 PNG for the Google Play store listing, rendered from the SVG logo.
- `chip-maskable-192.png`, `chip-maskable-512.png`, `chip-maskable-1024.png`: web icons with the logo inside the centered 80%-diameter maskable safe circle.
- `app.webmanifest`: browser icon declarations, copied with the assets into the web bundle.
- Android adaptive foregrounds and legacy square/round launcher PNGs are generated into all five `android/app/src/main/res/mipmap-*` density folders.

Android adaptive icons use a transparent foreground with the logo inside the centered 66dp-diameter safe circle on a 108dp canvas. The background color is defined in `android/app/src/main/res/values/ic_launcher_background.xml` and must match the generator's background color.

After generation, run `npm run cap:sync:android` and `npm run cap:build:aab` to package the icons into the signed release bundle.