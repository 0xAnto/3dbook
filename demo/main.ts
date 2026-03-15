import { create3DBook } from '3dbook';
import type { Book3DController } from '3dbook';

const container = document.getElementById('container') as HTMLElement;
const coinSelect = document.getElementById('coin-select') as HTMLSelectElement;
const customCoinInput = document.getElementById('custom-coin') as HTMLInputElement;
const bidColorInput = document.getElementById('bid-color') as HTMLInputElement;
const askColorInput = document.getElementById('ask-color') as HTMLInputElement;
const heightScaleInput = document.getElementById('height-scale') as HTMLInputElement;
const heightValSpan = document.getElementById('height-val') as HTMLElement;
const toggleBtn = document.getElementById('toggle-btn') as HTMLButtonElement;
const resetBtn = document.getElementById('reset-btn') as HTMLButtonElement;
const hideBtn = document.getElementById('hide-btn') as HTMLButtonElement;
const controls = document.getElementById('controls') as HTMLElement;

let book: Book3DController | null = null;
let paused = false;

const LS = {
  coin:     '3dbook.coin',
  bidColor: '3dbook.bidColor',
  askColor: '3dbook.askColor',
  scale:    (coin: string) => `3dbook.scale.${coin}`,
};

function activeCoin(): string {
  return customCoinInput.value.trim().toUpperCase() || coinSelect.value;
}

function createBook(): void {
  book?.destroy();
  book = create3DBook(container, {
    coin: activeCoin(),
    bidColor: bidColorInput.value,
    askColor: askColorInput.value,
    heightScale: parseFloat(heightScaleInput.value),
    maxRows: 60,
    maxLevels: 20,
  });
}

// Load global prefs
const savedBidColor = localStorage.getItem(LS.bidColor);
if (savedBidColor) bidColorInput.value = savedBidColor;

const savedAskColor = localStorage.getItem(LS.askColor);
if (savedAskColor) askColorInput.value = savedAskColor;

// Load last coin
const savedCoin = localStorage.getItem(LS.coin);
if (savedCoin) coinSelect.value = savedCoin;

// Load scale for the (possibly restored) coin
const savedScale = localStorage.getItem(LS.scale(coinSelect.value));
if (savedScale) {
  heightScaleInput.value = savedScale;
  heightValSpan.textContent = parseFloat(savedScale).toFixed(1);
}

// Initial creation
createBook();

// Coin change requires full recreation (new WS subscription)
coinSelect.addEventListener('change', () => {
  customCoinInput.value = '';
  localStorage.setItem(LS.coin, coinSelect.value);
  // Restore scale for the newly selected coin
  const coinScale = localStorage.getItem(LS.scale(coinSelect.value));
  if (coinScale) {
    heightScaleInput.value = coinScale;
    heightValSpan.textContent = parseFloat(coinScale).toFixed(1);
  }
  createBook();
});

// Custom coin input — confirm with Enter
customCoinInput.addEventListener('keydown', (e: KeyboardEvent) => {
  if (e.key !== 'Enter') return;
  const coin = customCoinInput.value.trim().toUpperCase();
  if (!coin) return;
  const coinScale = localStorage.getItem(LS.scale(coin));
  if (coinScale) {
    heightScaleInput.value = coinScale;
    heightValSpan.textContent = parseFloat(coinScale).toFixed(1);
  }
  createBook();
  customCoinInput.blur();
});

bidColorInput.addEventListener('change', () => {
  localStorage.setItem(LS.bidColor, bidColorInput.value);
  createBook();
});

askColorInput.addEventListener('change', () => {
  localStorage.setItem(LS.askColor, askColorInput.value);
  createBook();
});

// Height scale change
heightScaleInput.addEventListener('input', () => {
  const val = parseFloat(heightScaleInput.value);
  heightValSpan.textContent = val.toFixed(1);
  localStorage.setItem(LS.scale(activeCoin()), heightScaleInput.value);
  // Note: height scale change requires recreation since it affects BlockBuilder
  createBook();
});

// Hide/show navbar
hideBtn.addEventListener('click', () => {
  const hidden = controls.classList.toggle('hidden');
  hideBtn.textContent = hidden ? 'show' : 'controls';
});

// Pause/resume toggle
toggleBtn.addEventListener('click', () => {
  paused = !paused;
  if (paused) {
    book?.pause();
    toggleBtn.textContent = 'Resume';
    toggleBtn.classList.add('active');
  } else {
    book?.resume();
    toggleBtn.textContent = 'Pause';
    toggleBtn.classList.remove('active');
  }
});

// Reset View button
resetBtn.addEventListener('click', () => {
  book?.resetView();
});
