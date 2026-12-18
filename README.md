# Watch

A static, responsive movie and TV browser. Open the site, search by title, IMDb title ID, or IMDb title URL, then select a poster. Use the season and episode menus below the player to change episodes. Press / to focus search and Escape to close the player.

## Run

Serve this directory with any static server. For local testing use `python3 -m http.server 8080` and open http://localhost:8080/. For GitHub Pages select **Settings → Pages → Deploy from a branch → main → / (root)**. No build or API key is required.

## Data and playback

- Search queries go to [Cinemeta](https://v3-cinemeta.strem.io/manifest.json), a third-party IMDb-indexed catalog. Movies and series are searched separately, then combined by IMDb ID. The direct IMDb suggestion endpoint disallows cross-origin browser requests. Posters and backgrounds come from MetaHub. The featured titles and Top Picks are curated.
- [CineSrc](https://cinesrc.st/docs) is the default player. The site resolves the title's IMDb ID to the corresponding TMDB ID through Cinemeta. Episodes use the series ID and season and episode numbers.
- [VidSrc](https://vidsrc.sh/vidsrc/docs/) uses the IMDb ID directly. It rejected sandboxed embeds during testing. Selecting VidSrc keeps all browser protections enabled, so the provider may display its refusal instead of a video.
- The browser sandbox denies player pop-ups, top-level navigation, external protocol launches, form submission and downloads. A content security policy limits the immediate frame to the two player domains. Third-party ads, tracking and messages inside the frame can still appear. The site never opens a fallback tab.
- Stream availability, access rights, provider restrictions and regional availability vary. Use only content you are authorized to view. No video files are hosted in this repository.
- My List and the last 60 opened titles are saved in local storage per browser. History records the last selected episode, even if playback failed. Clear it with **Watch History → Clear history**.

## Smoke test

1. Search for a movie and a series, then filter by type. Paste an IMDb title URL and check that the correct ID appears under the player heading.
2. Select another season and episode. Confirm that the previous iframe is removed and that the new URL contains the selected numbers.
3. Switch players and verify that neither frame grants popup or top navigation permissions. Closing the dialog should remove the iframe completely.
4. Save a title, refresh and open My List. Reopen a series from Watch History and check the selected episode.

## Roku

The [`roku/`](roku/) folder holds the Lime Lizard Games Roku channel, whose Watch section streams the titles in [`roku/feed.json`](roku/feed.json). Roku can't open web pages or iframe players, so that feed lists direct HLS, DASH or MP4 streams instead of the web players above. See [`roku/README.md`](roku/README.md) to install the channel and add titles.
