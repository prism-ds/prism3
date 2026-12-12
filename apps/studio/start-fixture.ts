/**
 * The file facts report the chrome suite's Start section reviews (#2075 S2): the engine's multi-page fixture
 * (`factsPagesSnapshot`, #2853), scanned with the engine's own scanner, printed as JSON. `test-chrome.mjs` runs it once
 * (`npx tsx start-fixture.ts`) and imports the text on the web, and posts it as the plugin's `scan-result`.
 */
import { factsPagesSnapshot, scanFileFacts, sourceFromSnapshot } from '@prism3/engine/harness';

process.stdout.write(JSON.stringify(await scanFileFacts(sourceFromSnapshot(factsPagesSnapshot()))));
