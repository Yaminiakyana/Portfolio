# Yamini Akyana — Portfolio

An interactive, static portfolio. The browser renders the planet and portal, synthesizes optional ambient audio, and opens detail panels. The introduction uses a white backdrop. Completing the orbit fly-through switches the scene to black, and scrolling back restores the white backdrop. One continuous orbit scene zooms behind the page. Projects open in a laptop with typed details. Scroll and typing animations respect reduced-motion settings. The optional soundtrack is synthesized in the browser. The site needs no API key, package install, build command, account sign-in for visitors, or external runtime services.

## Personalize the portfolio

Update your biography, experience, education, skills, projects, and contact information in `profile.js`. Empty optional links are hidden. To share a public copy of your résumé, place it in `assets/` and set `resume` to `assets/resume.pdf`.

You can also customize the page description in `index.html` and the theme colors at the top of `styles.css`.

## Preview locally

Open `index.html` directly in a browser, or run the following command from the project folder and visit `http://localhost:8000`.

```sh
python3 -m http.server 8000
```

## Deploy to Vercel

From this folder, run `npx vercel --prod` and follow the Vercel login and project setup prompts. Alternatively, push this folder to a Git repository and import it in Vercel. Select **Other** as the framework preset and leave the build command blank. Use the project root for the site files. Share the production domain shown in your Vercel dashboard and check it in a signed-out browser.

[Vercel static build settings](https://vercel.com/docs/builds#skipping-the-build-step) · [Vercel production deployments](https://vercel.com/docs/deployments)

## Artwork

The glass aperture is bundled as `assets/aperture.webp`. It was created with the built-in image generator using this brief:

> Use case: stylized-concept. High-end cinematic 3D product render of one floating circular optical aperture, isolated on a true transparent background. A complete symmetrical circular torus assembly, viewed directly straight on through the center like a camera lens mount but with a genuinely empty, fully transparent center hole. The center hole must be about 65 percent of the outer diameter, absolutely no glass, light source, particles or background inside the center hole. Wide outer ring made of thick faceted pale mint optical glass and dark gunmetal, elegant ridges and a few small warm copper accents, faint luminous jade edges. Strong contrast, strategic mini highlights and luminous interior bevel, elegant precision machining. Square composition, object centered and entire circular silhouette within frame with 8 percent margin. No lettering, no shadow outside object, no background, no additional objects. This will be used as a graphic in a web scroll effect whose camera zooms through the empty opening.
