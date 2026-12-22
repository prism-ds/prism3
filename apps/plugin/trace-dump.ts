/** TRACE BRANCH ONLY (#5789). Writes what the stand-in was asked to do, the file it ended with and the run's result to argv[2]. */
import { writeFileSync } from 'node:fs';
import { runBannerUpdate } from './trace-world';
const r = await runBannerUpdate();
(await import("./src/slot-trace").catch(() => null))?.slotTrace.end();
writeFileSync(process.argv[2], [`== ${r.log.length} host writes`, ...r.log, `== ${r.file.length} nodes`, ...r.file, '== result', r.result].join('\n') + '\n');
console.log(`${r.log.length} host writes, ${r.file.length} nodes, verdict: ${r.verdict.headline}`);
