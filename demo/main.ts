import { create3DBook } from '3dbook';
import type { Book3DController } from '3dbook';

const container = document.getElementById('container') as HTMLElement;
const coinSelect = document.getElementById('coin-select') as HTMLSelectElement;
const bidColorInput = document.getElementById('bid-color') as HTMLInputElement;
const askColorInput = document.getElementById('ask-color') as HTMLInputElement;
const heightScaleInput = document.getElementById('height-scale') as HTMLInputElement;
const heightValSpan = document.getElementById('height-val') as HTMLElement;
const toggleBtn = document.getElementById('toggle-btn') as HTMLButtonElement;

let book: Book3DController | null = null;
let paused = false;

function createBook(): void {
  book?.destroy();
  book = create3DBook(container, {
    coin: coinSelect.value,
    bidColor: bidColorInput.value,
    askColor: askColorInput.value,
    heightScale: parseFloat(heightScaleInput.value),
    maxRows: 60,
    maxLevels: 20,
  });
}

// Initial creation
createBook();

// Coin change requires full recreation (new WS subscription)
coinSelect.addEventListener('change', createBook);
bidColorInput.addEventListener('change', createBook);
askColorInput.addEventListener('change', createBook);

// Height scale change
heightScaleInput.addEventListener('input', () => {
  const val = parseFloat(heightScaleInput.value);
  heightValSpan.textContent = val.toFixed(1);
  // Note: height scale change requires recreation since it affects BlockBuilder
  createBook();
});

// Pause/resume toggle
toggleBtn.addEventListener('click', () => {
  paused = !paused;
  if (paused) {
    book?.pause();
    toggleBtn.textContent = 'Resume';
  } else {
    book?.resume();
    toggleBtn.textContent = 'Pause';
  }
});
