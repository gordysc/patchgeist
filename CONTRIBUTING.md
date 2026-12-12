# Add a project

Open a pull request against `main`. Include the public GitHub URL and a sentence about who would find its updates useful.

1. Append an entry to [projects.json](src/data/projects.json). Use a unique, permanent lowercase identifier, the display name, the GitHub owner and repository, and one plain-language description.

   ```json
   {
     "id": "example-app",
     "name": "Example App",
     "repo": "example/example-app",
     "description": "A desktop tool for keeping notes offline."
   }
   ```

   By default Patchgeist reads commits on the default branch. Add `"source": "releases"` for projects that publish updates through stable GitHub Releases. Include a link to an example release with bulleted notes in your pull request.

2. Optionally add a square `public/example-app.png` or `.webp` you have permission to use. Without artwork, the site uses the project’s initial.
3. With Node.js 26, run `npm ci`, `npm test`, `npm run check` and `npm run build`. Run `npm run dev` to inspect the project directory, `/example/example-app/` and `/orgs/example/`. The project URL follows the owner and repository name. The organization comes from the GitHub owner, including personal accounts.
4. Leave history files alone when adding a project. Its first highlights appear after the next daily run with eligible changes.

The read-only **Verify site** check builds your pull request. Its Actions summary lists the tracked repositories. Download the **site-preview** artifact and serve the extracted folder locally with `python3 -m http.server 8000` to inspect it at http://localhost:8000. Preview artifacts contain the contributor’s code. Review changes before running them.

To correct an inaccurate summary, edit the corresponding file under `src/data/days` and cite the source commit or release. Keep the change brief, describe what a reader can do, and avoid claiming that unreleased code has shipped.
