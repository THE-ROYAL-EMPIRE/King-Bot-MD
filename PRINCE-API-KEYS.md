# King Bot search, anime, ePhoto and AI commands

These plugins are loaded automatically from `plugins/` when King Bot starts.

## AI environment variables

Add these variables in Railway:

- `GROQ_API_KEY` — powers `.ask`, `.ai`, `.gpt`, `.chatbot`, `.codeai`, `.codegen`, `.summarize`, `.summary`, `.tldr`, `.rewrite`, `.explain`, and image understanding with `.gemini-vision` / `.vision`.
- `POLLINATIONS_API_KEY` — powers image generation commands including `.imagine`, `.flux`, `.genimage`, and `.nanobananapro`.

Optional model overrides:

- `GROQ_MODEL` — chat model; defaults to `llama-3.3-70b-versatile`.
- `GROQ_VISION_MODEL` — vision model; defaults to `meta-llama/llama-4-scout-17b-16e-instruct`.
- `POLLINATIONS_IMAGE_MODEL` — image model; defaults to `flux`.

Get a Groq API key from https://console.groq.com/keys.
Get a Pollinations API key from https://enter.pollinations.ai/keys.

**Billing note:** Groq has a free usage tier subject to its current limits. Pollinations requires an API key and image generation may consume Pollen/credits depending on your account and model. Having an API key does not guarantee unlimited free generation; check your Pollinations balance and model permissions.

No OpenAI or Gemini API key is required for King Bot AI after this switch.

## Optional search providers

- `OMDB_API_KEY` — richer movie search for `.moviesearch`, `.movieinfo`, `.imdb`, and `.moviedb`. Without it, movie search uses Wikipedia.
- `AUDD_API_TOKEN` — enables audio-track recognition for `.shazam`.
- `PIXABAY_API_KEY` — enables Pixabay image search for `.pixabay`.

## Notes

- ePhoto graphics are generated locally with Sharp; they do not need a paid ePhoto website/API.
- Anime lookup, reaction images, weather, dictionary, recipes, NASA APOD, and other public-data commands use public services and may be rate-limited or temporarily unavailable.
- `.google`, `.gimage`, `.pinterest`, and `.wallpaper` provide direct search links.
- Social-profile commands open public profile/search links. They do not scrape private accounts or bypass platform restrictions.
- `.ero` is intentionally disabled; `.shazam` needs the AudD token above.
- After adding or changing Railway variables, redeploy/restart the service so Node can read them.
