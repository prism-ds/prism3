## (2026-12-23) — The Update check asks each component its type once, and Add all stops waiting on pages it already loaded (#6123, #6128)

**What changed.** The Update check looked each set up by asking every component in the file its type, once per set, and read each
variant's paints again after taking a snapshot of them. It now keeps each type, and works out how a variant draws from the
snapshot. In Add all, each build paused once for every page of the file though all were loaded, then searched the whole file to
tell the panel its set is there. It now pauses by the run's 50 ms pace, and asks for the set it built by id.

**Why / what a diff cannot show.** On the large-file stand-in the check over 76 sets goes from 1,229,389 host calls to 229,830, and
from 2,836,438 to 1,831,559 when nothing is kept from the read at open, with the same answer and hash. `CHECK_CAP` comes down
from 1,300,000 to 350,000 to hold it. A build in a file of 60 loaded pages goes from 61 pauses to 1.

**What stays live.** A variable still resolves for the live layer, since the answer depends on the layer's modes. An instance's
vectors are still read off the file. The set a build made is asked for as it is now, and one that is gone or renamed falls back to
the full search, so the panel is never told of a set that isn't there.

**A page's mode, found in review.** The read kept from open holds the colors of the mode the page stood in, and Figma reports no change
on a set when the page above it is switched. Taking the paints from that read then set light colors against dark values, and every
colored layer read as damaged. A kept read is now used only while its set stands in the modes it was read in. The sizes in a kept
read had the same fault before this change, with nothing to show it.
