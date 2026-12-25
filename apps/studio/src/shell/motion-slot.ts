/** Where the frame finds Theme's Motion page (#4869): the plugin has it from the start, and the web fetches it once its page is idle. */
import { slot } from './on-demand-slot';

export const motionSlot = slot<typeof import('../domains/motion-page')>('Motion');
