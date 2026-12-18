# Lime Lizard Games for Roku

The Roku channel has four tiles in its library: Scoundrel, Build It, Texas 42 and **Watch**. Watch is a streaming section that plays the movies and shows listed in [`feed.json`](feed.json).

| Path | What it is |
| --- | --- |
| `feed.json` | The Watch catalog. The channel downloads it from `https://watch.limelizardgames.com/roku/feed.json`, or from this repository's `main` branch if that address is unavailable. |
| `images/` | Thumbnails and backdrops that the feed links to. |

The channel itself (`LimeLizardGames-Roku.zip`) isn't kept in this public repository.

## Install on a Roku

1. Turn on developer mode. On the remote press **Home ×3, Up ×2, Right, Left, Right, Left, Right**, then set a password.
2. Open the address the Roku shows (for example `http://192.168.1.20`) in a browser on the same network. Sign in as `rokudev`.
3. Upload `LimeLizardGames-Roku.zip` and select **Install with zip**.

## Adding titles

Edit `feed.json` and push it to `main`. GitHub Pages publishes it, and the channel picks it up the next time Watch opens. You don't need to rebuild the app. The app also carries a copy of the feed from when it was built, so Watch still shows those titles if the online feed can't be reached.

Every title needs a **direct stream URL** that a Roku can play: an HLS playlist (`.m3u8`), a DASH manifest (`.mpd`) or an MP4 file. Web page players and embeds (YouTube pages, iframes, sites like VidSrc) don't work on Roku. Only add videos you own or have the rights to stream.

```json
{
  "featured": ["my-movie"],
  "rows": [{"title": "New on Watch", "items": ["my-movie", "my-show"]}],
  "items": [
    {
      "id": "my-movie",
      "type": "movie",
      "title": "My Movie",
      "year": 2026,
      "duration": 5400,
      "rating": "PG",
      "genres": ["Comedy"],
      "description": "One or two sentences.",
      "credit": "Optional credit or license line",
      "image": "images/my-movie.jpg",
      "backdrop": "images/my-movie-wide.jpg",
      "stream": {"url": "https://example.com/my-movie/master.m3u8", "format": "hls"}
    },
    {
      "id": "my-show",
      "type": "series",
      "title": "My Show",
      "year": 2026,
      "genres": ["Kids"],
      "description": "What the show is about.",
      "image": "images/my-show.jpg",
      "seasons": [
        {"season": 1, "episodes": [
          {"episode": 1, "title": "Pilot", "description": "Optional.", "duration": 1320, "image": "images/my-show-s1e1.jpg",
           "stream": {"url": "https://example.com/my-show/s1e1.mp4", "format": "mp4"}}
        ]}
      ]
    }
  ]
}
```

- `id`, `title` and a stream are required. Everything else is optional.
- `type` is `movie` or `series`. Series need `seasons` with `episodes`.
- `format` is `hls`, `dash` or `mp4`. If it is left out, the channel works it out from the URL.
- `duration` is in seconds. It drives the runtime label and the progress bar.
- `image` is a 16:9 thumbnail, ideally 480×270. `backdrop` is a 16:9 picture, ideally 880×495. Without a backdrop the thumbnail is used, and without either a colored title card is shown.
- URLs that don't start with `https://` are read relative to the feed, so `images/x.jpg` means `roku/images/x.jpg` in this repository.
- `rows` sets the Home rows. If it is left out, Home shows All Titles plus one row per genre. The Movies and TV Shows tabs always group by genre.

The starter feed contains three Blender Foundation open movies (Sintel, Tears of Steel, Big Buck Bunny), which are licensed CC BY 3.0. Their streams are public test copies hosted by Google; replace them with your own titles whenever you like.

## Using Watch

- **Library:** Left and Right to the Watch tile, then OK.
- **Tabs:** Home, Movies, TV Shows, My List and Search. Up from the first row reaches the tabs.
- **OK** opens a title's details. **Play/Pause** starts it right away. **Star** adds it to My List or removes it. On a Continue Watching or Recently Watched tile, Star removes the title from history.
- **During playback:** OK pauses and resumes. Left and Right skip 10 seconds; Rewind and Fast Forward skip 30. Back saves your place and returns. Series play the next episode automatically.
- Each of the four players has their own My List, Continue Watching and history, saved on the Roku with their game progress.
