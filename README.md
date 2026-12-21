# WATCH

Use the arrow keys to move between posters, Enter to open details and Tab to reach secondary controls. Press **/** to search by title, IMDb ID or IMDb URL. Select any poster to see more information before playing or saving a title. **Escape** closes the active dialog. The featured **Play Now** shortcut still opens the player directly.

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
- **Browse** shows the full loaded catalog in pages of 36. Sort by year, runtime, rating or name, jump to a page or use **Load more titles** to request additional batches. Home combines 18 curated picks, an included index and the current popular feeds. Search checks the index first and then queries the live catalog. Search results sometimes omit genres, scores and runtimes. The app retrieves missing metadata on demand, with up to four background filter lookups at once.

## Continue Watching

After the active player reports at least five seconds of progress, Home shows the most recent 80 unfinished titles or next episodes. Choose a card to resume. Its **…** menu opens details, including **Start over** and **Remove from Continue Watching**. A series remembers one current episode. Finishing it queues the next catalog episode when available, excluding future release dates.

Progress stays in local storage in the current browser. WATCH checks the source window and origin before using player events. The first update is saved immediately. Later updates are saved every four seconds and on close or page hide. Providers control whether they report progress and honor a requested start time. Previously opened titles without progress stay in Watch History. Clearing history also clears resume points and leaves My List intact.

## Refresh the index

Run `node scripts/catalog.mjs` from the repository root with Node.js 20 or later and internet access. Review `catalog.json` and run the tests before committing. This is optional for local use. The index contains compact metadata from Cinemeta. Artwork and full descriptions are loaded on demand. The page also refreshes the leading popular results on each visit.

## Files

- `index.html` and `watch.css` define the navigation, responsive poster rows, filter controls, results grid and accessible dialogs.
- `discovery.js` normalizes catalog fields, matches filters, ranks related titles and chooses random picks.
- `player.js` validates events, constructs player URLs and handles episode transitions.
- `navigation.js` manages directional focus and back-to-top behavior.
- `watch.js` loads data, renders the current view, manages saves and history, and routes playback to the selected provider.

## Data and playback

- Search queries go to [Cinemeta](https://v3-cinemeta.strem.io/manifest.json), a third-party IMDb-indexed catalog. Movies and series are searched separately, then combined by IMDb ID. The direct IMDb suggestion endpoint disallows cross-origin browser requests. Posters and backgrounds come from MetaHub. The featured titles and Top Picks are curated.
- [CineSrc](https://cinesrc.st/docs) is the default player. The site resolves the title's IMDb ID to the corresponding TMDB ID through Cinemeta. Episodes use the series ID and season and episode numbers.
- [VidSrc](https://vidsrc.sh/vidsrc/docs/) uses the IMDb ID directly. Selecting VidSrc in the player menu keeps the iframe sandbox enabled. The provider may refuse embedded playback.
- **Alternative viewing → Open VidSrc** opens the selected movie or episode in a separate tab on vidsrc.sh and closes the embedded player. WATCH includes the last reported position for the current episode or movie when available. The new tab has no opener and receives no referrer. WATCH’s sandbox and progress tracking do not apply there. Pop-ups and redirects are possible.
- The browser sandbox denies embedded player pop-ups, top-level navigation, external protocol launches, form submission and downloads. A content security policy limits the immediate frame to the two player domains. Third-party ads, tracking and messages inside the frame can still appear. WATCH never opens an external player automatically.
- Stream availability, access rights, provider restrictions and regional availability vary. Use only content you are authorized to view. No video files are hosted in this repository.
- My List and the last 60 opened titles are saved in local storage per browser. History records the last selected episode, even if playback failed. Clear it with **Watch History → Clear history**.

The catalog filters titles flagged as adult and excludes known IDs when a search preview omits those flags. Provider metadata can be incomplete.

## Test

Run the discovery and playback tests with Node.js 20 or newer from the repository root.

```sh
node --test tests/*.test.js
```

For a browser smoke test on desktop and mobile, try the following.

1. Select Comedy and Action, Movies, 1999, 8 and up, and 2h to under 2h 30m. The Matrix should match. Check **Surprise me**, change the year to 1888 for an empty state, then clear filters and try **Pick another**.
2. Save a title with **+**, reload, and verify My List and the related row on Home. Confirm the saved title is excluded from that row. Test scrolling and **View all**.
3. Search by title, then paste `https://www.imdb.com/title/tt0903747/`. Open the details and choose **Play Now**. Change the season and episode and check the iframe URL.
4. Switch players and inspect the iframe sandbox. Neither player should have popup or top navigation permissions. Closing the dialog removes the iframe. Reopen the series through Watch History and verify the episode.
5. Open a title and close it before starting playback. Check Watch History. Play for at least 10 seconds with a provider that sends time updates, reload, and try Continue Watching, Start over, and Remove. Confirm a different episode does not inherit the previous timestamp.
6. Use Browse, change sort order and page, then check the focus returns to the poster after closing details. Try the keyboard, phone layout and landscape playback.
7. Expand **Alternative viewing**. Check the VidSrc link for a movie and a series, switch episodes and verify the URL updates. Check that opening the link leaves WATCH in its original tab and removes the iframe. Reopen a different title and verify the section starts collapsed.
