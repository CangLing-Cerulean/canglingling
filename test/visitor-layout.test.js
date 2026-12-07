import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const readPublicFile = (name) =>
  readFile(new URL(`../public/${name}`, import.meta.url), "utf8");

test("keeps the visitor message form behind a separate entry", async () => {
  const html = await readPublicFile("index.html");
  const dialogStart = html.indexOf('id="comment-dialog"');
  const formStart = html.indexOf('id="comment-form"', dialogStart);
  const dialogEnd = html.indexOf("</dialog>", formStart);

  assert.match(html, /id="open-comment-form"/);
  assert.ok(dialogStart >= 0);
  assert.ok(formStart > dialogStart);
  assert.ok(dialogEnd > formStart);
});

test("uses the supplied dragon art for the brand and administrator surfaces", async () => {
  const html = await readPublicFile("index.html");
  assert.equal(
    [...html.matchAll(/src="\.\/dragon-secret\.png"/g)].length,
    3,
  );
  assert.match(
    html,
    /class="brand-mark"[\s\S]*?<img src="\.\/dragon-secret\.png"/,
  );
});

test("places gallery names last at the bottom of each image", async () => {
  const [script, styles] = await Promise.all([
    readPublicFile("app.js"),
    readPublicFile("styles.css"),
  ]);
  assert.ok(
    script.indexOf("caption.append(description)") <
      script.indexOf("caption.append(title)"),
  );

  const captionRule = styles.slice(
    styles.indexOf(".carousel-caption {"),
    styles.indexOf(".carousel-caption strong"),
  );
  assert.match(captionRule, /bottom:\s*0/);
  assert.match(captionRule, /width:\s*100%/);
});

test("shows complete gallery images over a blurred image extension", async () => {
  const [script, styles] = await Promise.all([
    readPublicFile("app.js"),
    readPublicFile("styles.css"),
  ]);

  assert.match(script, /backdrop\.className = "carousel-backdrop"/);
  assert.match(script, /figure\.append\(backdrop, image, caption\)/);

  const imageRule = styles.slice(
    styles.indexOf(".carousel-slide .carousel-image {"),
    styles.indexOf(".carousel-caption {"),
  );
  assert.match(imageRule, /object-fit:\s*contain/);
  assert.match(imageRule, /inset:\s*16px/);

  const backdropRule = styles.slice(
    styles.indexOf(".carousel-slide .carousel-backdrop {"),
    styles.indexOf(".carousel-slide .carousel-image {"),
  );
  assert.match(backdropRule, /object-fit:\s*cover/);
  assert.match(backdropRule, /filter:\s*blur\(30px\)/);
});

test("uses the shared light theme on the fourth page", async () => {
  const styles = await readPublicFile("styles.css");
  const nowRule = styles.slice(
    styles.indexOf(".now-section {"),
    styles.indexOf(".label-light"),
  );
  assert.match(nowRule, /var\(--paper\)/);
  assert.doesNotMatch(nowRule, /#16243e/);
});

test("visitor navigation uses continuous scrolling without wheel interception", async () => {
  const [script, styles] = await Promise.all([readPublicFile("app.js"), readPublicFile("journey.css")]);
  assert.match(script, /page\.scrollIntoView/);
  assert.match(script, /IntersectionObserver/);
  assert.doesNotMatch(script, /pageTouchGesture|pageTransitionLockedUntil/);
  assert.match(styles, /height: auto; opacity: 1; visibility: visible/);
});

test("mobile navigation and theme controls expose accessible state", async () => {
  const html = await readPublicFile("index.html");
  assert.match(html, /id="theme-toggle"[^>]*aria-pressed="false"/);
  assert.match(html, /id="menu-toggle"[^>]*aria-expanded="false"[^>]*aria-controls="main-navigation"/);
  assert.match(html, /src="\.\/avatar\.png"/);
});

test("homepage assets resolve at the origin root and under a GitHub Pages project path", async () => {
  const [html, css, script] = await Promise.all([
    readPublicFile("index.html"),
    readPublicFile("journey.css"),
    readPublicFile("app.js"),
  ]);
  const assets = new Set([
    ...Array.from(html.matchAll(/<(?:link|script|img)\b[^>]*?\b(?:src|href)="([^"]+)"/g), match => match[1]),
    ...Array.from(css.matchAll(/url\("([^"]+)"\)/g), match => match[1]),
    ...Array.from(script.matchAll(/from "(\.\/[^"]+)"/g), match => match[1]),
  ]);
  assert.ok(assets.size >= 7, "expected stylesheet, script and image references");
  for (const base of ["https://example.com/", "https://example.com/canglingling/public/index.html"]) {
    const directory = new URL(".", base);
    for (const asset of assets) {
      const url = new URL(asset, base);
      assert.ok(url.href.startsWith(directory.href), asset);
      assert.ok((await readPublicFile(url.pathname.slice(directory.pathname.length))).length > 0, asset);
    }
  }
});

test("carousel only scrolls its own track on a continuous page", async () => {
  const script = await readPublicFile("app.js");
  const carousel = script.slice(script.indexOf("function updateCarousel"), script.indexOf("function renderCarousel"));
  assert.match(carousel, /track\.scrollTo/);
  assert.doesNotMatch(carousel, /scrollIntoView/);
  assert.match(carousel, /document\.visibilityState/);
});
