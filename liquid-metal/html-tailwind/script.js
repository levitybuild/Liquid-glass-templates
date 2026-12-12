import { attachLiquidMetal } from './effect.js';

const stageEl = document.querySelector('[data-metal-stage]');
if (stageEl) {
  attachLiquidMetal(stageEl);
}
