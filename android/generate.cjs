const fs = require('node:fs/promises');
const path = require('node:path');
const { ConsoleLog, TwaGenerator, TwaManifest, fetchUtils } = require('@bubblewrap/core');
const settings = require('./candidate.json');
const webManifest = require('../manifest.json');

async function generate() {
  const manifestUrl = new URL('manifest.json', settings.launchUrl);
  const androidManifest = structuredClone(webManifest);
  // Bubblewrap requires a larger icon than the 48px web shortcut icon.
  for (const shortcut of androidManifest.shortcuts ?? []) {
    shortcut.icons.push(...webManifest.icons);
  }
  const defaults = TwaManifest.fromWebManifestJson(manifestUrl, androidManifest).toJson();
  const manifest = new TwaManifest({
    ...defaults,
    themeColorDark: settings.themeColorDark,
    navigationColor: defaults.themeColor,
    navigationColorDark: settings.themeColorDark,
    navigationDividerColor: defaults.themeColor,
    navigationDividerColorDark: settings.themeColorDark,
  });
  if (new URL(manifest.startUrl, manifestUrl).href !== settings.launchUrl) {
    throw new Error('The PWA start_url differs from the Android launch URL.');
  }
  manifest.packageId = settings.packageId;
  manifest.minSdkVersion = settings.minSdkVersion;
  manifest.appVersionCode = settings.appVersionCode;
  manifest.appVersionName = settings.appVersion;

  // Resolve generator inputs from this checkout while preserving public URLs in Android.
  const assets = new Map([['manifest.json', 'application/json'], ['icon.svg', 'image/svg+xml']]);
  for (const size of [48, 192, 512]) assets.set(`icon-${size}.png`, 'image/png');
  const inputs = new Map([...assets].map(([name, type]) => [new URL(name, manifestUrl).href, { name, type }]));
  fetchUtils.fetch = async (url) => {
    const input = inputs.get(String(url));
    if (!input) throw new Error(`Unknown PWA build input: ${url}`);
    const bytes = await fs.readFile(path.join(__dirname, '..', input.name));
    return new Response(bytes, { headers: { 'content-type': input.type } });
  };

  const output = path.join(__dirname, 'generated');
  await fs.mkdir(output); // Require a fresh directory to avoid retaining stale generated files.
  await new TwaGenerator().createTwaProject(output, manifest, new ConsoleLog());
  const gradleFile = path.join(output, 'build.gradle');
  const template = await fs.readFile(gradleFile, 'utf8');
  await fs.writeFile(gradleFile, template.replaceAll('jcenter()', 'mavenCentral()'));
}

generate().catch(error => { console.error(error); process.exitCode = 1; });
