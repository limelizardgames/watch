# WATCH

Browse recommendations or press **/** to search by title, IMDb ID or IMDb URL. Select any poster to see more information before playing or saving a title. **Escape** closes the active dialog. The featured **Play Now** shortcut still opens the player directly.

## Run locally

Serve the repository root with Python 3 and open [localhost:8080](http://localhost:8080/).

```sh
python3 -m http.server 8080
```

There is no build step, package installation or API key. Network access supplies live catalog data, artwork and embeds. GitHub Pages serves the root of `main` using the existing CNAME.

## Discover something to watch

- **Trending now** alternates movies and TV shows in Cinemeta's popular feed order. **Highest rated** orders the loaded titles rated 8 or higher. Neither measures changes over a fixed time period. **90 minutes or less** includes movies only. **View all** expands each row to its own grid.
- **Because you saved** uses the most recently saved title with known genres. It skips titles in My List, ranks by shared genres and breaks ties by type and IMDb rating. Preferences stay in this browser.
- Select any number of genre chips. A match needs at least one selected genre and must also satisfy the chosen type, release year, minimum IMDb rating and runtime. A series uses its first year and approximate episode length. Unknown values cannot satisfy an active filter.
- **Surprise me** chooses from the current view's matching titles. On Home it uses the full loaded catalog, including titles beyond the row previews. During search it uses the matches available so far. **Pick another** avoids an immediate repeat. The button is disabled when nothing matches.
- Home combines 18 curated picks with the current popular feeds. Search reaches beyond that collection. If the live feeds fail, the curated entries remain usable. Search results sometimes omit genres, scores and runtimes. The app retrieves missing metadata on demand, with up to four background filter lookups at once.

## Files

- `index.html` and `watch.css` define the navigation, responsive poster rows, filter controls, results grid and accessible dialogs.
- `discovery.js` normalizes catalog fields, matches filters, ranks related titles and chooses random picks.
- `watch.js` loads data, renders the current view, manages saves and history, and routes playback to the selected provider.

## Data and playback

- Search queries go to [Cinemeta](https://v3-cinemeta.strem.io/manifest.json), a third-party IMDb-indexed catalog. Movies and series are searched separately, then combined by IMDb ID. The direct IMDb suggestion endpoint disallows cross-origin browser requests. Posters and backgrounds come from MetaHub. The featured titles and Top Picks are curated.
- [CineSrc](https://cinesrc.st/docs) is the default player. The site resolves the title's IMDb ID to the corresponding TMDB ID through Cinemeta. Episodes use the series ID and season and episode numbers.
- [VidSrc](https://vidsrc.sh/vidsrc/docs/) uses the IMDb ID directly. It rejected sandboxed embeds during testing. Selecting VidSrc keeps all browser protections enabled, so the provider may display its refusal instead of a video.
- The browser sandbox denies player pop-ups, top-level navigation, external protocol launches, form submission and downloads. A content security policy limits the immediate frame to the two player domains. Third-party ads, tracking and messages inside the frame can still appear. The site never opens a fallback tab.
- Stream availability, access rights, provider restrictions and regional availability vary. Use only content you are authorized to view. No video files are hosted in this repository.
- My List and the last 60 opened titles are saved in local storage per browser. History records the last selected episode, even if playback failed. Clear it with **Watch History → Clear history**.

## Test

Run the discovery tests with Node.js 20 or newer from the repository root.

```sh
node --test tests/*.test.js
```

For a browser smoke test on desktop and mobile, try the following.

1. Select Comedy and Action, Movies, 1999, 8 and up, and 2h to under 2h 30m. The Matrix should match. Check **Surprise me**, change the year to 1888 for an empty state, then clear filters and try **Pick another**.
2. Save a title with **+**, reload, and verify My List and the related row on Home. Confirm the saved title is excluded from that row. Test scrolling and **View all**.
3. Search by title, then paste `https://www.imdb.com/title/tt0903747/`. Open the details and choose **Play Now**. Change the season and episode and check the iframe URL.
4. Switch players and inspect the iframe sandbox. Neither player should have popup or top navigation permissions. Closing the dialog removes the iframe. Reopen the series through Watch History and verify the episode.

## Separate collection

The optional collection uses a browser-side lock. Its encrypted data and application code are public on GitHub Pages. A short password is vulnerable to offline guessing. This convenience feature cannot enforce age or provide server-side authorization. Do not reuse sensitive credentials.

On sign-in, a dedicated worker fetches TMDB's public daily movie ID export and merges the matching collection with the encrypted starter records by TMDB ID. It tries earlier dates if the latest file is missing. An offline feed leaves the original titles and a retry button. Modern browser support for Web Crypto, Web Workers and DecompressionStream is required. See [TMDB daily ID exports](https://developer.themoviedb.org/docs/daily-id-exports).

The export contains original titles and IDs. Runtime, year and IMDb IDs are only available on enriched records. Search by title, use # followed by a TMDB number, or submit an IMDb ID for a Cinemeta lookup. The featured order starts with the curated entries. Highest TMDB ID is an ID sort and does not indicate release date.

A catalog entry does not guarantee an available stream. Selecting a card sends the TMDB ID to the sandboxed CineSrc frame. JustWatch opens a US search in a separate tab only on request. Local file playback uses a temporary browser object URL. The video is never uploaded. Closing or locking removes the player and releases the object URL.

The private page never adds entries to WATCH's My List or history. Locking, navigating away, reloading or spending ten idle minutes outside the player clears the collection and terminates the worker. Browsers and third-party services can retain their own records.

The public catalog filters the starter collection's ID fingerprints and entries flagged as adult by its provider. The public side does not download the private feed. Incomplete metadata can leave other mature titles visible. Never commit passwords or unencrypted starter records.
