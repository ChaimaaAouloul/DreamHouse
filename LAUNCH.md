# Publishing DreamHouse

## Deployment status

The target address is https://chaimaaaouloul.github.io/DreamHouse/. The latest direct HTTP check returned 404. Enabling Pages with the connected GitHub integration returned 403. The repository owner can select **GitHub Actions** under **Settings → Pages → Build and deployment → Source**. [Open repository settings](https://github.com/ChaimaaAouloul/DreamHouse/settings/pages)

## Release procedure

1. Run the production build and Playwright suite using the [quick start](README.md#quick-start).
2. Push the reviewed changes to main. To publish an existing commit after enabling Pages, run **Verify and publish DreamHouse** manually on main. [Workflow runs](https://github.com/ChaimaaAouloul/DreamHouse/actions/workflows/pages.yml)
3. Confirm that CI builds the Vite site, tests the production preview in Chromium, Firefox and WebKit and uploads the dist artifact. The deploy job uses the github-pages environment.
4. Open the deployment URL in a fresh browser profile. Check the app title, draw a room, reopen the page, and switch to 3D. Verify a shared link in another profile.
5. Record the deployed commit and date in the progress log. If a release regresses, revert the offending change with a new commit and rerun the checks.

## Hosting and data

Static hosting needs the contents of dist at a single origin. The build uses relative asset paths, including when hosted at a project subpath. WebGL 2 is required for 3D. Camera controls and procedural geometry run on the client. Browser storage is origin-specific. Export JSON backups before changing domain, browser profile or device.

## Latest CI diagnosis

GitHub Actions passed verification on Ubuntu 24.04. Pages configuration returned **Not Found**. The workflow checks the Pages publishing source and explicitly skips deployment with a warning while it is disabled. A successful verification job alone never establishes that the site is public. [First successful verification](https://github.com/ChaimaaAouloul/DreamHouse/actions/runs/52077739100)
