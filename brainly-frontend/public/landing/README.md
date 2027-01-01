# Landing-page assets

Loaded by the components in `src/components/landing/`:

- `brain-expo-launch-film-v2-web.mp4`, `launch-film-poster.jpg` — the hero film
  (1600x900, about 3 Mbps) and its first frame.
- `dashboard.webp` — the dashboard screenshot (banner, library section, FAQ card).
  The highlight boxes in `LibrarySection.tsx` are measured against this image, so
  re-measure them if it changes.
- `logo.png` — the folder mark, also the favicon (`index.html`).
- `card-video.png`, `card-post.png`, `card-podcast.png`, `card-profile.png` — the
  cards in the closing folder; some are reused as thumbnails.

`brainexpo-dashboard.png` — an older full-resolution dashboard screenshot. The
page does not load it.

`Brain_Expo_Launch_Film_v2.mp4` — the full-quality 1080p master the hero film was
compressed from. The page does not load it.
