# Kami · Sanctuary as Care

Projector and mobile display for the Sanctuary as Care Symposium.
Scanning the QR code opens [Kami chat](https://kami.opensilicon.sg/chat/) directly on a visitor’s phone.
The display respects the browser’s reduced-motion setting.

## Run locally

```sh
python3 -m http.server 8916 --bind 127.0.0.1
```

Open http://127.0.0.1:8916/ in the playback browser. For the museum screen, extend the desktop to the display and open the browser in full screen at 3328 × 2560. If the AV system scales the signal, preserve the 13:10 aspect ratio.

The browser can install the display as a standalone web app. The service worker caches the poster and its assets after the first successful visit. Kami chat runs separately and needs a working connection to the public gateway.

## Hosting

The live site is served from `/var/www/html` by nginx, with TLS and `/chat/` reverse-proxied to the Kami chat gateway.
