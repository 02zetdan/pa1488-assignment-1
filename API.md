# QuoteFinder API

This is the contract for the rebuilt QuoteFinder in Part 2. It defines only what is visible from outside the cluster, through the Ingress. How you build it behind the Ingress is up to you.

The load generator (`MODE=rest`) and the comparison in ticket 6 use this API, so keep to it exactly.

All request and response bodies are JSON (`Content-Type: application/json`), except `GET /`.

## `GET /`

The web page. In the browser, a user can add a text, see the list of texts and search. The page talks only to the endpoints below, on the same origin.

## `GET /api/search?q=<text>`

Searches all texts for sentences in which the words of `q` appear near each other, as QuoteFinder does today.

**`200 OK`**
```json
{
  "query": "prince",
  "matches": [
    { "title": "War and Peace", "quote": "With these words she greeted Prince Vasíli Kurágin, a man of high rank and importance, who was the first to arrive at her reception." }
  ]
}
```

- `query`: the `q` that was searched for.
- `matches`: one entry per match, in no particular order. An empty list if nothing matches.
  - `title`: the title of the text the match is in.
  - `quote`: the sentence that contains the match, with line breaks replaced by spaces.

The answer comes within 20 seconds.

**Errors**
- `400`: `q` is missing or empty.
- `503`: the search could not be answered within 20 seconds, or a service it needs is unavailable.

## `POST /api/texts`

Adds a text.

Request:
```json
{ "title": "War and Peace", "url": "https://gutenberg.org/cache/epub/2600/pg2600.txt" }
```

If gutenberg.org does not respond, use `https://mirror.csclub.uwaterloo.ca/gutenberg/2/6/0/2600/2600-0.txt` instead.

**`202 Accepted`**
```json
{ "id": "6566b7c2a1f0c3e4d5a6b7c8" }
```

- `id`: an identifier for the new text, as a string. Clients must not assume anything about its format.
- The text has been downloaded when this answer is sent, so for a large text on a slow server the answer can take a few minutes. Storing it may still be in progress: the text appears in `GET /api/texts` and in search results when it is fully stored.
- Adding a title that already exists adds a second text with a new `id`.

**Errors**
- `400`: the body is not JSON, or `title` or `url` is missing or empty.
- `502`: the text could not be downloaded from `url`, for example because the server answered with an error status. Nothing is stored.

## `GET /api/texts`

Lists the texts that are fully stored.

**`200 OK`**
```json
{
  "texts": [
    { "id": "6566b7c2a1f0c3e4d5a6b7c8", "title": "War and Peace" }
  ]
}
```

**Errors**
- `503`: the texts cannot be read, for example because the database is unavailable.

## Errors

Every error response has the same body:
```json
{ "error": "a short explanation" }
```

## `GET /healthz` and `GET /readyz`

Every service has both, on its own port. They are for Kubernetes probes and are **not** routed through the Ingress.
- `GET /healthz`: `200` while the process is alive.
- `GET /readyz`: `200` when the service is ready to take requests; `503` otherwise, for example while it is starting or shutting down.

The bodies are short plain text.
