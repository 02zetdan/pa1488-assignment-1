# Browser page for Part 2

The QuoteFinder page, already converted from socket.io to plain HTTP requests against `API.md`. It calls `GET /api/texts`, `GET /api/search?q=` and `POST /api/texts`, with relative URLs, so it must be served from the same origin as the API. It loads no external scripts.

Serve the files as they are, with `index.html` at `/`. The footer contains `__VERSION__`; replace it with your version when you serve the page, or leave it.

MIT licence, see `LICENSE`. Copyright (c) 2022 Mikael Svahnberg.
