// The extra themes, as data. `paletteCss` works out every interface color from a few, and keeps text readable on all of them. No DOM.

export const GROUPS = ['Nature', 'Space', 'Cute', 'Cozy', 'Retro', 'Dark', 'Holidays'];

/**
 * sky, glows, art: the background (see art.js). light: dark text on a pale background.
 * busy: art that small text needs a backing over. flat: no film grain.
 * accent: selection and buttons. mine, theirs: message bubbles. bubble: their shape (see BUBBLES). round: corner shape.
 * font is for reading, display is for names and headings. tones color the floating effect.
 */
/** `ink`, when given, is the interface's text color. */
export const PALETTES = [
  // ---------- Nature ----------
  { id: 'sakura', busy: true, name: 'Cherry Blossom', group: 'Nature', light: true, sky: ['#f9d3e0', '#fde9ef', '#e9f0f7'], glows: [[0.8, 0.15, 0.4, '#fff6e8b0']],
    art: [['orb', 0.78, 0.26, 0.075, '#fff8f2', '#ffffff'], ['ridge', 0.68, 0.12, '#d9c9dd', 3, 0.5], ['ridge', 0.8, 0.07, '#cbb3cc', 8, 0.2], ['scatter', 'flower', 46, 0.008, 0.018, ['#f7a8c2', '#fbc4d5', '#ffffff'], 4, 0.78, 1], ['scatter', 'flower', 22, 0.01, 0.02, ['#f7a8c2', '#fbc4d5'], 9, -0.04, 0.12]],
    accent: '#c43f70', mine: ['#f7a9c3', '#ee86aa'], theirs: '#ffffff', bubble: 'soft', round: 'soft', font: 'sans', display: 'playfair', effect: 'petals', tones: ['#f48fb1', '#ffffff'] },
  { id: 'autumn', busy: true, name: 'Autumn Woods', group: 'Nature', sky: ['#4a2418', '#7a3a1c', '#2a130c'], glows: [[0.6, 0.45, 0.45, '#f29a3f80']],
    art: [['ridge', 0.6, 0.1, '#5e2a16', 6, 0.3], ['row', 'tree', 26, 0.86, 0.03, 0.07, '#8f3f16', 3], ['row', 'tree', 20, 0.96, 0.04, 0.09, '#5a2410', 12], ['ridge', 0.93, 0.03, '#2a1109', 5]],
    accent: '#e8842c', mine: ['#f0a04a', '#dd6f24'], theirs: '#4b2a1c', bubble: 'soft', round: 'normal', font: 'lora', effect: 'leaves', tones: ['#e8842c', '#c9441c', '#f2bd4b'] },
  { id: 'desert', name: 'Desert Dusk', group: 'Nature', sky: ['#3a1f4d', '#a8485a', '#f0935a'], glows: [[0.7, 0.6, 0.4, '#ffd08080']],
    art: [['stars', 60, '#ffffffa0', 0.35], ['orb', 0.7, 0.56, 0.06, '#ffd9a0', '#ffb066'], ['ridge', 0.68, 0.1, '#8a3b4c', 4, 0.25], ['ridge', 0.8, 0.08, '#63283d', 9], ['row', 'cactus', 7, 0.95, 0.025, 0.06, '#33132a', 8], ['ridge', 0.93, 0.03, '#33132a', 2]],
    accent: '#f08a4b', mine: ['#f6a862', '#e5704a'], theirs: '#55293f', bubble: 'soft', round: 'normal', font: 'sans', effect: 'none' },
  { id: 'rainforest', busy: true, name: 'Rainforest', group: 'Nature', sky: ['#0d3b2c', '#14553a', '#06231a'], glows: [[0.4, 0.1, 0.5, '#9fe08a50']],
    art: [['ridge', 0.5, 0.14, '#0f4631', 7, 0.3], ['row', 'palm', 14, 0.9, 0.06, 0.12, '#0a3626', 5], ['row', 'palm', 10, 1.04, 0.08, 0.15, '#052118', 14]],
    accent: '#4fc46f', mine: ['#57c878', '#2fa35c'], theirs: '#17402f', bubble: 'leaf', round: 'soft', font: 'nunito', effect: 'rain', tones: ['#b8f0cf'] },
  { id: 'lavender', name: 'Lavender Field', group: 'Nature', light: true, sky: ['#cfc4f2', '#eadff8', '#fbe6e4'], glows: [[0.3, 0.5, 0.4, '#ffe3c0a0']],
    art: [['orb', 0.3, 0.5, 0.05, '#fff1dc', '#ffe0b8'], ['ridge', 0.62, 0.08, '#b9a9de', 5, 0.2], ['ridge', 0.72, 0.05, '#a48fd2', 8], ['ridge', 0.82, 0.05, '#8f78c4', 3], ['scatter', 'petal', 90, 0.004, 0.009, ['#c9b8f0', '#dccffa', '#b49fe6'], 6, 0.8, 1]],
    accent: '#7450bd', mine: ['#b79df0', '#9d80e2'], theirs: '#ffffff', bubble: 'soft', round: 'soft', font: 'sans', display: 'playfair', effect: 'petals', tones: ['#b79df0', '#ffffff'] },
  { id: 'storm', name: 'Thunderstorm', group: 'Nature', sky: ['#151a26', '#2c3446', '#10141d'], glows: [[0.68, 0.2, 0.35, '#a9b8ff60']],
    art: [['clouds', '#1b2130d0', [[0.15, 0.1, 0.12], [0.5, 0.04, 0.15], [0.88, 0.1, 0.13]]], ['bolt', 0.68, '#dfe6ff', 17], ['ridge', 0.8, 0.1, '#0d1119', 5, 0.5]],
    accent: '#f2d04b', mine: ['#f4d864', '#e2b632'], theirs: '#2f3749', bubble: 'sharp', round: 'sharp', font: 'grotesk', effect: 'rain', tones: ['#c3d2ff'] },
  { id: 'beach', name: 'Tropical Beach', group: 'Nature', light: true, sky: ['#8fdcf2', '#c6f1f5', '#fdf3d8'], glows: [[0.75, 0.15, 0.35, '#fffbe0c0']],
    art: [['orb', 0.76, 0.18, 0.05, '#fffbe6', '#fff3b0'], ['clouds', '#ffffffb0', [[0.25, 0.2, 0.05], [0.52, 0.3, 0.04]]], ['waves', 0.62, 0.008, '#4fc6d8', 5], ['waves', 0.7, 0.01, '#86dfe2', 4, 2], ['waves', 0.78, 0.014, '#fbe3b0', 2, 1], ['shape', 'palm', 0.93, 0.6, 0.15, '#4f7d4a', 0.1], ['shape', 'palm', 0.06, 0.7, 0.11, '#5c8c55', -0.1]],
    accent: '#0b7d8f', mine: ['#59d0d8', '#35b8c6'], theirs: '#ffffff', bubble: 'soft', round: 'soft', font: 'nunito', display: 'fredoka', effect: 'none' },
  { id: 'sunflower', busy: true, name: 'Sunflower Field', group: 'Nature', light: true, sky: ['#bfe3f7', '#e8f5f5', '#fff3c9'], glows: [[0.2, 0.2, 0.4, '#fffbd8b0']],
    art: [['clouds', '#ffffffc0', [[0.7, 0.2, 0.06], [0.3, 0.32, 0.045]]], ['ridge', 0.74, 0.05, '#b9cf7c', 4], ['ridge', 0.83, 0.04, '#96b55a', 9], ['scatter', 'sunflower', 44, 0.014, 0.032, ['#ffc928', '#ffb814'], 3, 0.82, 1.02]],
    accent: '#9a5b00', mine: ['#ffd24d', '#fdbb24'], theirs: '#ffffff', bubble: 'soft', round: 'soft', font: 'nunito', effect: 'petals', tones: ['#ffc928', '#ffe48a'] },
  { id: 'mist', name: 'Misty Mountains', group: 'Nature', light: true, sky: ['#c9d6da', '#dfe8e8', '#eef2ef'], glows: [],
    art: [['ridge', 0.42, 0.2, '#b7c8cc', 5, 1], ['ridge', 0.55, 0.18, '#a1b6bb', 12, 1], ['ridge', 0.7, 0.12, '#8ca5a9', 7, 0.7], ['row', 'tree', 40, 0.98, 0.02, 0.05, '#6f8c8c', 4], ['ridge', 0.95, 0.03, '#6f8c8c', 3]],
    accent: '#2f6468', mine: ['#427a80', '#2f636a'], theirs: '#ffffff', bubble: 'soft', round: 'normal', font: 'sans', effect: 'none' },
  { id: 'volcano', busy: true, name: 'Volcano', group: 'Nature', sky: ['#1a0c10', '#3d1216', '#14070a'], glows: [[0.5, 0.45, 0.35, '#ff5a1fa0'], [0.5, 1, 0.5, '#ff3a1070']],
    art: [['orb', 0.5, 0.5, 0.045, '#ffb03a', '#ff5a1f'], ['ridge', 0.5, 0.24, '#24100f', 13, 1], ['ridge', 0.8, 0.08, '#12070a', 6, 0.8], ['waves', 0.95, 0.008, '#ff5a1f', 4], ['waves', 0.97, 0.008, '#ffb03a', 5, 2]],
    accent: '#ff6a2b', mine: ['#ff8a3c', '#ee4f1e'], theirs: '#3a1a1a', bubble: 'sharp', round: 'sharp', font: 'sans', effect: 'embers' },

  // ---------- Space ----------
  { id: 'galaxy', name: 'Galaxy', group: 'Space', sky: ['#0a0820', '#1c1145', '#080616'], glows: [[0.35, 0.35, 0.4, '#b04be070'], [0.6, 0.55, 0.4, '#3f6bff70'], [0.48, 0.45, 0.15, '#ffd9f090']],
    art: [['stars', 340, '#ffffffc0'], ['scatter', 'spark', 18, 0.003, 0.009, ['#ffffff', '#ffd6fa', '#c5d8ff'], 8]],
    accent: '#a56bff', mine: ['#8a55f0', '#5b45d8'], theirs: '#2a2058', bubble: 'soft', round: 'soft', font: 'grotesk', effect: 'sparkles', tones: ['#ffffff', '#d9c2ff'] },
  { id: 'moonbase', busy: true, name: 'Moon Base', group: 'Space', sky: ['#05070c', '#0b0f18', '#151a24'], glows: [],
    art: [['stars', 220, '#ffffffb8', 0.75], ['planet', 0.76, 0.28, 0.07, '#8fd0ff', '#123c86'], ['clouds', '#ffffff50', [[0.75, 0.26, 0.016], [0.77, 0.33, 0.012]]], ['ridge', 0.76, 0.06, '#5b616d', 5, 0.3], ['ridge', 0.84, 0.03, '#7b828f', 9], ['craters', 0.86, 22, '#646b78', 6]],
    accent: '#9fc4ee', mine: ['#e4e9f2', '#bcc6d6'], theirs: '#2a303c', bubble: 'sharp', round: 'normal', font: 'grotesk', display: 'orbitron', effect: 'none' },
  { id: 'mars', name: 'Mars', group: 'Space', sky: ['#2a0f10', '#7a3020', '#c46a3c'], glows: [[0.25, 0.4, 0.3, '#ffd0a060']],
    art: [['stars', 70, '#ffffff90', 0.3], ['orb', 0.25, 0.28, 0.018, '#ffe9d2', '#ffd0a0'], ['orb', 0.36, 0.2, 0.008, '#e9c2a5'], ['ridge', 0.62, 0.14, '#8f3d25', 4, 0.7], ['ridge', 0.78, 0.06, '#6c2a1a', 8, 0.2], ['craters', 0.84, 18, '#54200f', 9]],
    accent: '#ff8355', mine: ['#ff9a6a', '#e8673c'], theirs: '#4f2019', bubble: 'sharp', round: 'normal', font: 'grotesk', display: 'orbitron', effect: 'embers', tones: ['#ffb48a', '#e0845a'] },
  { id: 'saturn', busy: true, name: 'Saturn', group: 'Space', sky: ['#0d0b1c', '#241c3c', '#0f0c1e'], glows: [[0.66, 0.4, 0.4, '#e8b86a50']],
    art: [['stars', 240, '#ffffffb0'], ['planet', 0.66, 0.4, 0.11, '#ffe2a8', '#9a6230', '#e9c88ac0'], ['orb', 0.2, 0.22, 0.014, '#cfd6ea'], ['orb', 0.87, 0.78, 0.022, '#8b7fb5']],
    accent: '#e9b765', mine: ['#f3cd86', '#dda24c'], theirs: '#322a4e', bubble: 'soft', round: 'soft', font: 'grotesk', effect: 'sparkles', tones: ['#ffe9c2'] },
  { id: 'supernova', busy: true, name: 'Supernova', group: 'Space', sky: ['#12041c', '#2d0a3a', '#0b0312'], glows: [[0.55, 0.42, 0.55, '#ff3d8b80'], [0.55, 0.42, 0.3, '#ff9a3da0'], [0.55, 0.42, 0.1, '#ffffff']],
    art: [['rays', 0.55, 0.42, 22, '#ffd9b00c'], ['stars', 260, '#ffffffc0'], ['scatter', 'spark', 14, 0.004, 0.012, ['#ffffff', '#ffd0a8'], 4]],
    accent: '#ff5f9e', mine: ['#ff8a6b', '#f04a92'], theirs: '#3c1548', bubble: 'soft', round: 'normal', font: 'grotesk', display: 'orbitron', effect: 'embers', tones: ['#ffd0a8', '#ff6fb0'] },
  { id: 'area51', name: 'Area 51', group: 'Space', sky: ['#04140f', '#0a2f25', '#05100c'], glows: [[0.7, 0.25, 0.3, '#5dffb050']],
    art: [['stars', 170, '#e4fff2a0', 0.7], ['floorGrid', 0.8, '#0a2a20', '#04120d', '#4dffa520'], ['rays', 0.7, 0.2, 40, '#5dffb007'], ['shape', 'saucer', 0.7, 0.2, 0.06, '#9db5ad', -0.1], ['shape', 'saucer', 0.3, 0.12, 0.022, '#6f877f', 0.15], ['row', 'cactus', 6, 0.97, 0.02, 0.05, '#03100b', 5]],
    accent: '#4de89a', mine: ['#62f0a8', '#2fcf86'], theirs: '#12372b', bubble: 'soft', round: 'soft', font: 'grotesk', effect: 'fireflies', tones: ['#c6ffe2', '#4de89a'] },

  // ---------- Cute ----------
  { id: 'strawberry', busy: true, name: 'Strawberry Milk', group: 'Cute', light: true, sky: ['#ffd9dd', '#ffeef0', '#fff8f3'], glows: [],
    art: [['scatter', 'strawberry', 34, 0.014, 0.026, ['#f4667a', '#f98b99'], 5], ['waves', 0.9, 0.016, '#ffffff', 4]],
    accent: '#c9304c', mine: ['#ff9dac', '#f87f93'], theirs: '#ffffff', bubble: 'puffy', round: 'soft', font: 'nunito', display: 'fredoka', effect: 'hearts', tones: ['#f4667a', '#ffffff'] },
  { id: 'matcha', busy: true, name: 'Matcha', group: 'Cute', light: true, sky: ['#d9e8c4', '#eaf2da', '#f8f6e8'], glows: [],
    art: [['scatter', 'cup', 16, 0.018, 0.028, ['#9dbb78', '#b7cf95'], 4], ['scatter', 'leaf', 24, 0.008, 0.016, ['#a9c686', '#c2d8a4'], 12], ['waves', 0.88, 0.02, '#c4d9a3', 3], ['waves', 0.94, 0.014, '#a9c480', 4, 2]],
    accent: '#4b7327', mine: ['#b4d387', '#98be66'], theirs: '#fffdf4', bubble: 'puffy', round: 'soft', font: 'nunito', display: 'fredoka', effect: 'leaves', tones: ['#8fb460', '#b9d492'] },
  { id: 'boba', busy: true, name: 'Boba Tea', group: 'Cute', light: true, sky: ['#f3dfc8', '#f9ecdc', '#ecd3bb'], glows: [],
    art: [['scatter', 'boba', 18, 0.02, 0.032, ['#d9a77c', '#e6b9a6', '#c9b48a'], 6], ['bokeh', 60, ['#4a2c2030', '#4a2c2048'], 8], ['waves', 0.93, 0.012, '#c99a72', 4]],
    accent: '#8a4b25', mine: ['#d9a577', '#c98e5d'], theirs: '#fffaf3', bubble: 'puffy', round: 'soft', font: 'nunito', display: 'fredoka', effect: 'bubbles', tones: ['#6b4230'] },
  { id: 'kitty', busy: true, name: 'Kitty Paws', group: 'Cute', light: true, sky: ['#e4dcf7', '#f3edfb', '#fdeef3'], glows: [],
    art: [['scatter', 'paw', 40, 0.012, 0.026, ['#cbbcec', '#f3c3d6', '#ffffff'], 7]],
    accent: '#7a4fb5', mine: ['#c9b3f2', '#b59ae8'], theirs: '#ffffff', bubble: 'puffy', round: 'soft', font: 'nunito', display: 'fredoka', effect: 'hearts', tones: ['#b59ae8', '#ffffff'] },
  { id: 'peach', name: 'Peach Fuzz', group: 'Cute', light: true, sky: ['#ffd2b8', '#ffe6d6', '#fff3e6'], glows: [[0.75, 0.3, 0.4, '#ffb59a90'], [0.2, 0.75, 0.4, '#ffe0a890']],
    art: [['orb', 0.75, 0.35, 0.1, '#ffc0a0'], ['bokeh', 26, ['#ffffff50', '#ffb79650'], 6], ['waves', 0.86, 0.03, '#ffcbae', 2], ['waves', 0.93, 0.02, '#ffb894', 3, 1]],
    accent: '#bd4a1e', mine: ['#ffb08c', '#fb956c'], theirs: '#ffffff', bubble: 'soft', round: 'soft', font: 'nunito', display: 'fredoka', effect: 'none' },
  { id: 'cottoncandy', name: 'Cotton Candy', group: 'Cute', light: true, sky: ['#bfe5ff', '#e6dcff', '#ffd3ec'], glows: [],
    art: [['clouds', '#ffc9e6b0', [[0.2, 0.25, 0.08], [0.8, 0.5, 0.09]]], ['clouds', '#bfe4ffb0', [[0.6, 0.18, 0.07], [0.3, 0.65, 0.08]]], ['clouds', '#ffffff', [[0.1, 1.02, 0.1], [0.5, 1.05, 0.12], [0.9, 1, 0.11]]], ['scatter', 'spark', 24, 0.004, 0.009, ['#ffffff'], 3]],
    accent: '#a8408f', mine: ['#ffb3dd', '#f598cd'], theirs: '#e3f4ff', bubble: 'puffy', round: 'soft', font: 'nunito', display: 'fredoka', effect: 'sparkles', tones: ['#ffffff', '#ff9bd2'] },
  { id: 'mermaid', name: 'Mermaid', group: 'Cute', sky: ['#0f5f78', '#2a4a8e', '#4b2f7d'], glows: [[0.3, 0.2, 0.5, '#4fe3d070'], [0.8, 0.8, 0.4, '#e07ad870']],
    art: [['scales', 26, ['#7df0e030', '#c9a4ff30', '#ffb3e230']], ['scatter', 'spark', 22, 0.003, 0.009, ['#ffffffc0', '#c9fff6c0'], 5]],
    accent: '#4fdccb', mine: ['#5fe6d2', '#57b6ea'], theirs: '#45387f', bubble: 'soft', round: 'soft', font: 'nunito', display: 'fredoka', effect: 'bubbles', tones: ['#d5fff8'] },
  { id: 'bumblebee', busy: true, name: 'Bumblebee', group: 'Cute', light: true, sky: ['#ffe58c', '#fff0b8', '#fff8de'], glows: [],
    art: [['honeycomb', 16, '#f2b92a48'], ['scatter', 'bee', 14, 0.014, 0.024, ['#ffc928'], 6], ['waves', 0.94, 0.012, '#f7bd2d', 4]],
    accent: '#7a5200', mine: ['#4a3717', '#33250d'], theirs: '#ffffff', bubble: 'puffy', round: 'soft', font: 'nunito', display: 'fredoka', effect: 'none' },

  // ---------- Cozy ----------
  { id: 'coffee', name: 'Coffee Shop', group: 'Cozy', sky: ['#2b1c14', '#46301f', '#1f130d'], glows: [[0.25, 0.2, 0.3, '#ffc27a60'], [0.75, 0.2, 0.3, '#ffc27a60']],
    art: [['scatter', 'cup', 14, 0.02, 0.032, ['#6a4a33', '#5a3d29'], 5, 0.1, 0.8], ['bokeh', 18, ['#ffcf8f18', '#ffcf8f28'], 4], ['checker', 0.9, 30, '#33221a', '#4b3424']],
    accent: '#d9a066', mine: ['#e3b27c', '#c98d51'], theirs: '#4d3626', bubble: 'soft', round: 'normal', font: 'lora', effect: 'none' },
  { id: 'library', busy: true, name: 'Old Library', group: 'Cozy', sky: ['#1d120c', '#2c1b11', '#150c07'], glows: [],
    art: [['shelves', '#4a2d18', ['#5b2320', '#233f36', '#2c3557', '#6a4a1f', '#472a42', '#3b3a2c'], 9]],
    accent: '#cfa14f', mine: ['#e2c488', '#c99f55'], theirs: '#3d281b', bubble: 'paper', round: 'sharp', font: 'lora', display: 'playfair', dim: 0.45, effect: 'fireflies', tones: ['#ffe9bd', '#d9a44c'] },
  { id: 'rainycity', busy: true, name: 'Rainy City', group: 'Cozy', sky: ['#1a2333', '#33435a', '#1a202c'], glows: [[0.5, 0.75, 0.5, '#ffb36a50']],
    art: [['skyline', 0.86, 0.55, '#202b3c', ['#ffd08a90', '#9fc3ff50'], 4], ['skyline', 1, 0.45, '#131a26', ['#ffc56e', '#ffdfa8', '#86b4ff90'], 11]],
    accent: '#f0b060', mine: ['#f5c27c', '#e09c48'], theirs: '#2f3c50', bubble: 'soft', round: 'normal', font: 'sans', effect: 'rain', tones: ['#c5d8f5'] },
  { id: 'pumpkinspice', name: 'Pumpkin Spice', group: 'Cozy', light: true, sky: ['#f6dcbc', '#fbeeda', '#f3cfa2'], glows: [],
    art: [['scatter', 'leaf', 34, 0.01, 0.022, ['#d9803a70', '#b8543070', '#e3ae4d80'], 4], ['scatter', 'cup', 8, 0.022, 0.03, ['#c9885680'], 11], ['waves', 0.92, 0.014, '#d98e4c', 3]],
    accent: '#a1480f', mine: ['#e99a56', '#d97f38'], theirs: '#fffaf1', bubble: 'soft', round: 'normal', font: 'lora', effect: 'leaves', tones: ['#d9702c', '#b5471f', '#e3ae4d'] },
  { id: 'diner', busy: true, name: 'Midnight Diner', group: 'Cozy', sky: ['#0c1226', '#1c1c3c', '#2a1430'], glows: [[0.3, 0.35, 0.35, '#ff4f6a60'], [0.75, 0.4, 0.35, '#35d6d060']],
    art: [['stars', 80, '#ffffff80', 0.4], ['skyline', 0.82, 0.3, '#10122a', ['#ffd08a90'], 6], ['checker', 0.82, 24, '#e9e4dc', '#b5283c']],
    accent: '#ff5f74', mine: ['#ff7f8a', '#e8475f'], theirs: '#222a52', bubble: 'glow', round: 'normal', font: 'sans', display: 'fredoka', glow: ['#ff6f82', '#45dcd6'], effect: 'none' },

  // ---------- Retro ----------
  { id: 'cyberpunk', busy: true, name: 'Cyberpunk', group: 'Retro', sky: ['#0a0716', '#24103a', '#0c0a1c'], glows: [[0.2, 0.6, 0.4, '#ff2fa060'], [0.85, 0.5, 0.4, '#18e0ff50']],
    art: [['skyline', 0.9, 0.7, '#1a1030', ['#ff3fa890', '#23e5ff90'], 8], ['skyline', 1, 0.5, '#0a0714', ['#f9f002', '#ff3fa8', '#23e5ff'], 15], ['lines', 120, '#00000030']],
    accent: '#f9ec1b', mine: ['#f9ec1b', '#f2d90a'], theirs: '#123a4c', bubble: 'cut', round: 'square', font: 'grotesk', display: 'orbitron', effect: 'rain', tones: ['#23e5ff', '#ff3fa8'] },
  { id: 'arcade', busy: true, name: 'Arcade', group: 'Retro', sky: ['#05030f', '#0c0724', '#05030f'], glows: [[0.5, 1, 0.5, '#3b2bff50']],
    art: [['stars', 120, '#ffffffa0'], ['scatter', 'invader', 24, 0.014, 0.018, ['#39ff6a80', '#ff3f7f80', '#3fd0ff80', '#ffe03f80'], 4, 0.05, 0.6], ['floorGrid', 0.82, '#160c4a', '#05030f', '#4f6bff80']],
    accent: '#3fd0ff', mine: ['#ff3f7f', '#ff3f7f'], theirs: '#120c38', bubble: 'glow', round: 'square', font: 'mono', display: 'pixel', glow: ['#ff4f8b', '#39ff6a'], effect: 'none' },
  { id: 'pixelquest', busy: true, name: 'Pixel Quest', group: 'Retro', light: true, sky: ['#7cc7ff', '#a9ddff', '#d6f0ff'], glows: [],
    art: [['pixelClouds', '#ffffff', 5], ['blocks', 0.8, ['#6abe45', '#9b6a3f', '#7f5430'], 7]],
    accent: '#2c6b1c', mine: ['#8fdc63', '#8fdc63'], theirs: '#ffffff', bubble: 'pixel', round: 'square', font: 'mono', display: 'pixel', effect: 'none' },
  { id: 'blueprint', busy: true, name: 'Blueprint', group: 'Retro', sky: ['#123f7c', '#164a8e', '#0f366c'], glows: [],
    art: [['grid', 60, '#ffffff14', '#ffffff2c'], ['plan', '#ffffff70']],
    accent: '#ffffff', mine: ['#eaf3ff', '#eaf3ff'], theirs: '#0d2f60', bubble: 'line', round: 'square', font: 'mono', effect: 'none' },
  { id: 'amber', name: 'Amber Terminal', group: 'Retro', sky: ['#0c0700', '#1a0f02', '#080400'], glows: [[0.5, 0.5, 0.6, '#ffa01a24']],
    art: [['lines', 150, '#ffb0000e'], ['circuit', '#ffab2e']],
    accent: '#ffb02e', mine: ['#ffb02e', '#ffb02e'], theirs: '#2a1a04', bubble: 'line', round: 'square', font: 'mono', effect: 'code', tones: ['#ffb02e', '#fff0cf'] },
  { id: 'desktop95', busy: true, name: 'Desktop 95', group: 'Retro', sky: ['#007a7a', '#007a7a', '#007a7a'], glows: [],
    art: [['windows95']],
    light: false, lightPanel: '#c6c6c6', accent: '#000080', mine: ['#000080', '#1d6fc4'], theirs: '#ffffff', bubble: 'bevel', round: 'square', font: 'sans', display: 'pixel', effect: 'none' },
  { id: 'newspaper', busy: true, name: 'Newspaper', group: 'Retro', light: true, sky: ['#f0ebdf', '#f5f1e7', '#ebe5d6'], glows: [],
    art: [['columns', '#3a36301c']],
    accent: '#26231e', mine: ['#2b2823', '#2b2823'], theirs: '#fffdf6', bubble: 'line', round: 'square', font: 'lora', display: 'playfair', effect: 'none' },
  { id: 'disco', busy: true, name: 'Disco', group: 'Retro', sky: ['#1b0a2e', '#4a1259', '#1c0930'], glows: [[0.2, 0.8, 0.35, '#ffb02e70'], [0.8, 0.75, 0.35, '#2ee0d070'], [0.5, 0.3, 0.4, '#ff4fc470']],
    art: [['rays', 0.5, 0.22, 18, '#ffffff0c'], ['discoBall', 0.5, 0.22, 0.085], ['bokeh', 44, ['#ffd36e40', '#ff7fd840', '#6ff2e840'], 7], ['checker', 0.88, 20, '#ff4fc450', '#2ee0d050']],
    accent: '#ff79d1', mine: ['#ffb84a', '#ff6fc0'], theirs: '#3c1a58', bubble: 'soft', round: 'soft', font: 'nunito', display: 'fredoka', effect: 'confetti', tones: ['#ffd36e', '#ff7fd8', '#6ff2e8'] },
  { id: 'chalkboard', name: 'Chalkboard', group: 'Retro', sky: ['#24382f', '#2b4238', '#213229'], glows: [[0.3, 0.4, 0.4, '#ffffff10'], [0.75, 0.7, 0.35, '#ffffff0e']],
    art: [['chalk', '#ffffff48']],
    accent: '#f5e08a', mine: ['#f6f2e4', '#f6f2e4'], theirs: '#1b2b24', bubble: 'chalk', round: 'normal', font: 'nunito', display: 'caveat', effect: 'none' },
  { id: 'noir', busy: true, name: 'Film Noir', group: 'Retro', sky: ['#0c0c0d', '#2c2c2e', '#0a0a0b'], glows: [[0.72, 0.3, 0.4, '#ffffff40']],
    art: [['orb', 0.72, 0.28, 0.06, '#e8e8e6', '#ffffff'], ['skyline', 0.95, 0.5, '#131314', ['#e8e8e680'], 5], ['lines', 26, '#00000060']],
    accent: '#d9d9d6', mine: ['#f0f0ed', '#c9c9c5'], theirs: '#2e2e30', bubble: 'sharp', round: 'sharp', font: 'lora', display: 'playfair', effect: 'rain', tones: ['#ffffff'] },
  { id: 'comic', busy: true, name: 'Comic Book', group: 'Retro', light: true, sky: ['#ffe14a', '#ffe97c', '#fff2ad'], glows: [],
    art: [['rays', 0.65, 0.45, 26, '#ffb72e60'], ['halftone', 60, '#f2483a50', 0.45, 1.1]],
    accent: '#c3221b', mine: ['#46b4ff', '#46b4ff'], theirs: '#ffffff', bubble: 'comic', round: 'sharp', font: 'nunito', display: 'fredoka', effect: 'none' },

  // ---------- Dark ----------
  { id: 'vampire', name: 'Vampire', group: 'Dark', sky: ['#0d0507', '#34070f', '#0a0305'], glows: [[0.7, 0.3, 0.4, '#c8102e60']],
    art: [['orb', 0.7, 0.28, 0.075, '#d8253c', '#c8102e'], ['shape', 'castle', 0.24, 0.72, 0.13, '#0a0305'], ['scatter', 'bat', 12, 0.01, 0.024, ['#0a0305'], 7, 0.08, 0.5], ['ridge', 0.86, 0.07, '#0a0305', 4, 0.8]],
    accent: '#e0263f', mine: ['#c4142f', '#8e0d22'], theirs: '#2b1217', bubble: 'sharp', round: 'sharp', font: 'lora', display: 'cinzel', effect: 'none' },
  { id: 'haunted', name: 'Haunted House', group: 'Dark', sky: ['#120f26', '#2f2650', '#14101f'], glows: [[0.3, 0.25, 0.35, '#d9d2ff50']],
    art: [['orb', 0.3, 0.24, 0.055, '#ece6ff', '#b8a8ff'], ['scatter', 'ghost', 8, 0.012, 0.024, ['#ffffff24', '#ffffff34'], 5, 0.3, 0.75], ['shape', 'house', 0.74, 0.73, 0.12, '#0d0a18'], ['ridge', 0.9, 0.05, '#0d0a18', 3], ['scatter', 'bat', 8, 0.01, 0.018, ['#0d0a18'], 9, 0.1, 0.4]],
    accent: '#a58bff', mine: ['#7c5ae0', '#6246c4'], theirs: '#2b2446', bubble: 'soft', round: 'normal', font: 'nunito', display: 'cinzel', effect: 'fireflies', tones: ['#e4dcff', '#a58bff'] },
  { id: 'witch', busy: true, name: "Witch's Brew", group: 'Dark', sky: ['#0f1410', '#1d2f1c', '#180f22'], glows: [[0.5, 1, 0.5, '#7dff3a60'], [0.2, 0.2, 0.4, '#8a3cc060']],
    art: [['crescent', 0.78, 0.22, 0.05, '#dfe8b8'], ['stars', 90, '#e8ffd080', 0.6], ['scatter', 'mushroom', 16, 0.014, 0.034, ['#6b3a9c', '#4f8a2c'], 6, 0.85, 1], ['bokeh', 30, ['#9dff5a22', '#b06bff20'], 4]],
    accent: '#9be04a', mine: ['#a8e85c', '#72bd2e'], theirs: '#33214a', bubble: 'soft', round: 'normal', font: 'lora', display: 'cinzel', effect: 'bubbles', tones: ['#b7ff7a'] },
  { id: 'keepgreen', busy: true, name: 'Keep Green', group: 'Dark', sky: ['#07090b', '#0e1a16', '#0b0c0f'], glows: [], art: [['keep']],
    accent: '#3fbf74', panel: '#111418', mine: ['#0f3826', '#0f3826'], theirs: '#1a1e25', bubble: 'plaque', round: 'sharp', font: 'sans', display: 'cinzel',
    ink: '#d8cdb4', effect: 'fireflies', tones: ['#c8ffd9', '#3fbf74'] },
  { id: 'blackout', name: 'Blackout', group: 'Dark', sky: ['#000000', '#000000', '#000000'], glows: [], art: [], flat: true, panel: '#000000',
    accent: '#e8e8e8', mine: ['#f2f2f2', '#f2f2f2'], theirs: '#1c1c1e', bubble: 'soft', round: 'normal', font: 'sans', effect: 'none' },
  { id: 'dragon', name: "Dragon's Lair", group: 'Dark', sky: ['#14100c', '#2e1f12', '#100b07'], glows: [[0.5, 0.95, 0.5, '#ffb02e70'], [0.8, 0.3, 0.3, '#2e8a5a50']],
    art: [['scales', 18, ['#d9a44c20', '#2e8a5a30']], ['shape', 'castle', 0.75, 0.78, 0.12, '#0e0906'], ['ridge', 0.88, 0.08, '#0e0906', 11, 1], ['scatter', 'spark', 40, 0.003, 0.008, ['#ffd45e', '#ffb02e'], 4, 0.9, 1]],
    accent: '#e3b04a', mine: ['#237a50', '#19613f'], theirs: '#3a2a18', bubble: 'sharp', round: 'sharp', font: 'lora', display: 'cinzel', effect: 'embers' },

  // ---------- Holidays ----------
  { id: 'christmas', name: 'Christmas', group: 'Holidays', sky: ['#0c2a20', '#154232', '#0a2119'], glows: [[0.5, 0.2, 0.6, '#ffd48a30']],
    art: [['lights', '#06150f', ['#ff5a4a', '#ffd45e', '#5ae07a', '#6ab8ff']], ['row', 'tree', 18, 0.95, 0.05, 0.11, '#0e3124', 5], ['waves', 0.93, 0.014, '#e9f3f2', 2, 1]],
    accent: '#e8453c', mine: ['#cf3430', '#ab2628'], theirs: '#1c4a38', bubble: 'soft', round: 'normal', font: 'lora', effect: 'snow' },
  { id: 'halloween', busy: true, name: 'Halloween', group: 'Holidays', sky: ['#160a22', '#4a1f3c', '#c25a1a'], glows: [[0.7, 0.35, 0.35, '#ffb04760']],
    art: [['orb', 0.7, 0.32, 0.08, '#ffcf7a', '#ff9a3a'], ['scatter', 'bat', 14, 0.012, 0.026, ['#160a22'], 6, 0.08, 0.55], ['ridge', 0.84, 0.06, '#1d0c22', 7], ['row', 'pumpkin', 12, 0.99, 0.02, 0.038, '#f07f1c', 4]],
    accent: '#ff8a24', mine: ['#ff9d3f', '#ee7414'], theirs: '#38204a', bubble: 'soft', round: 'normal', font: 'nunito', display: 'fredoka', effect: 'none' },
  { id: 'valentine', name: 'Valentine', group: 'Holidays', sky: ['#5c0f2a', '#8f1f44', '#4a0a22'], glows: [[0.5, 0.4, 0.5, '#ff7fa060']],
    art: [['scatter', 'heart', 40, 0.008, 0.028, ['#ff8fb02c', '#ffffff1c', '#ff4f7a38'], 5], ['shape', 'heart', 0.5, 0.42, 0.13, '#ff5f8a30']],
    accent: '#ff7d9e', mine: ['#ff9ab4', '#f76e92'], theirs: '#6e1d3b', bubble: 'soft', round: 'soft', font: 'lora', display: 'playfair', effect: 'hearts', tones: ['#ff7d9e', '#ffd9e3'] },
  { id: 'newyear', busy: true, name: "New Year's Eve", group: 'Holidays', sky: ['#070a1c', '#141a3c', '#0a0c1c'], glows: [[0.3, 0.3, 0.3, '#ffd06a50'], [0.72, 0.25, 0.3, '#ff6fa850']],
    art: [['firework', 0.3, 0.28, 0.12, '#ffd67a', 4], ['firework', 0.72, 0.22, 0.14, '#ff8fc0', 6], ['firework', 0.52, 0.42, 0.08, '#8fd8ff', 9], ['skyline', 1, 0.3, '#05070f', ['#ffd67a', '#ffffffa0'], 3]],
    accent: '#f0c75e', mine: ['#f7d986', '#ddae3f'], theirs: '#20274e', bubble: 'soft', round: 'normal', font: 'sans', display: 'playfair', effect: 'confetti', tones: ['#f0c75e', '#ffffff', '#ff8fc0'] },
  { id: 'springgarden', busy: true, name: 'Spring Garden', group: 'Holidays', light: true, sky: ['#cdeefa', '#e9f8ee', '#f6fbdc'], glows: [[0.8, 0.15, 0.35, '#fffbd8c0']],
    art: [['clouds', '#ffffffc8', [[0.3, 0.2, 0.06], [0.75, 0.28, 0.05]]], ['ridge', 0.78, 0.05, '#bfe3a2', 4], ['ridge', 0.86, 0.04, '#a0d184', 7], ['scatter', 'flower', 70, 0.009, 0.02, ['#ff9dbd', '#ffffff', '#c3a4f5', '#ffb36a'], 5, 0.85, 1.02]],
    accent: '#2f7a3c', mine: ['#8fd69a', '#6fc27e'], theirs: '#ffffff', bubble: 'soft', round: 'soft', font: 'nunito', display: 'fredoka', effect: 'petals', tones: ['#ff9dbd', '#ffffff', '#c3a4f5'] },
];

// ---------- color math ----------

const channels = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const toHex = rgb => `#${rgb.map(c => Math.round(c).toString(16).padStart(2, '0')).join('')}`;
export const mix = (a, b, amount) => { const other = channels(b); return toHex(channels(a).map((c, i) => c + (other[i] - c) * amount)); };
const alpha = (hex, amount) => `rgba(${channels(hex).join(', ')}, ${amount})`;
const brightness = hex => { const [r, g, b] = channels(hex).map(c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export function contrast(a, b) { const [low, high] = [brightness(a), brightness(b)].sort((x, y) => x - y); return (high + 0.05) / (low + 0.05); }
const worst = (ink, surfaces) => Math.min(...surfaces.map(surface => contrast(ink, surface)));

/** `color`, moved toward black or white only as far as it takes to read on every surface. */
function readable(color, surfaces, target = 4.5) {
  const toward = worst('#ffffff', surfaces) > worst('#000000', surfaces) ? '#ffffff' : '#000000';
  for (let step = 0; step < 1; step += 0.05) { const ink = mix(color, toward, step); if (worst(ink, surfaces) >= target) return ink; }
  return toward;
}
/** Text for a filled surface: a near-black or near-white with a hint of the surface's own color. */
const inkOn = surfaces => readable(mix(surfaces[0], worst('#ffffff', surfaces) > worst('#000000', surfaces) ? '#ffffff' : '#000000', 0.8), surfaces, 5.5);

// ---------- CSS ----------

const FONTS = {
  sans: 'var(--sans)', mono: 'var(--mono)', nunito: "'Nunito', var(--sans)", grotesk: "'Space Grotesk', var(--sans)", lora: "'Lora', 'Noto Color Emoji', serif",
  fredoka: "'Fredoka', var(--sans)", orbitron: "'Orbitron', var(--sans)", pixel: "'Pixelify Sans', var(--mono)", caveat: "'Caveat', var(--sans)", cinzel: "'Cinzel', var(--sans)", playfair: "'Playfair Display', var(--sans)",
};
// panel, item, field and avatar corners
const CORNERS = { soft: ['26px', '18px', '17px', '50%'], normal: ['16px', '11px', '16px', '50%'], sharp: ['8px', '5px', '8px', '50%'], square: ['2px', '0px', '2px', '2px'] };
// corners, border width, shadow, glow. `edge` picks the border color from a bubble's own color.
const darker = color => mix(color, '#000000', 0.35);
const BUBBLES = {
  soft: { corners: '18px', border: '0px', shadow: '0 2px 8px rgba(0, 0, 0, .16)' },
  leaf: { corners: '20px 4px 20px 4px', border: '0px', shadow: '0 2px 8px rgba(0, 0, 0, .2)' },
  puffy: { corners: '20px', border: '2px', shadow: '0 4px 10px rgba(60, 20, 40, .14)', edge: () => '#ffffff' },
  sharp: { corners: '5px', border: '0px', shadow: '0 2px 10px rgba(0, 0, 0, .3)' },
  cut: { corners: '0px 12px 0px 12px', border: '1px', shadow: '0 0 0 transparent', edge: color => mix(color, '#ffffff', 0.35) },
  paper: { corners: '3px', border: '1px', shadow: '0 2px 7px rgba(0, 0, 0, .45)', edge: darker },
  line: { corners: '0px', border: '1.5px', shadow: '0 0 0 transparent' },
  pixel: { corners: '0px', border: '2px', shadow: '4px 4px 0 rgba(0, 0, 0, .35)', edge: () => '#1d1d1d' },
  comic: { corners: '14px', border: '2px', shadow: '3px 3px 0 #15120c', edge: () => '#15120c' },
  bevel: { corners: '0px', border: '2px', shadow: 'inset -1px -1px 0 #00000060, inset 1px 1px 0 #ffffff70', edge: () => '#4a4a4a' },
  chalk: { corners: '14px 10px 16px 9px', border: '1.5px', shadow: '0 0 0 transparent', edge: () => '#f6f2e4' },
  plaque: { corners: '3px', border: '1px', shadow: '0 0 14px rgba(63, 191, 116, .18)', edge: () => '#3fbf74' },
  glow: { corners: '8px', border: '1.5px', shadow: '0 0 0 transparent', glow: '12px' },
};

/** Every token a theme sets, as { name: value }. */
export function paletteTokens(p) {
  const light = !!(p.light || p.lightPanel), far = light ? '#ffffff' : '#000000';
  const panel = p.panel ?? p.lightPanel ?? mix(p.sky[1], far, light ? 0.62 : 0.4);
  const glass = p.lightPanel ?? mix(panel, light ? '#ffffff' : p.accent, light ? 0.5 : 0.08);
  const ink = readable(p.ink ?? mix(p.accent, light ? '#000000' : '#ffffff', light ? 0.72 : 0.88), [panel, glass], 9);
  const muted = readable(mix(ink, panel, 0.28), [panel, glass], 5);
  const [panelRound, itemRound, fieldRound, avatarRound] = CORNERS[p.round];
  const bubble = BUBBLES[p.bubble];
  const avatar = [mix(p.mine[0], '#ffffff', 0.12), p.mine[1]];
  const tokens = {
    '--ring': p.accent, '--font': FONTS[p.font], '--display': FONTS[p.display ?? p.font],
    '--ink': ink, '--muted': muted, '--hairline': alpha(mix(p.accent, ink, 0.3), 0.3), '--tint': channels(mix(p.accent, ink, 0.2)).join(' '),
    '--panel': alpha(panel, p.lightPanel ? 1 : 0.88), '--glass': alpha(glass, p.lightPanel ? 1 : 0.86), '--menu': alpha(glass, 0.98),
    '--select': p.accent, '--select-ink': inkOn([p.accent]), '--link-ink': readable(p.accent, [panel, glass]),
    '--warn': readable(light ? '#8a4a00' : '#ffd796', [panel]), '--error': readable(light ? '#b3202c' : '#ff9d96', [panel]),
    '--avatar': `linear-gradient(${avatar.join(', ')})`, '--avatar-ink': inkOn(avatar),
    '--round-panel': panelRound, '--round-item': itemRound, '--round-field': fieldRound, '--round-avatar': avatarRound,
    '--msg-round': bubble.corners, '--msg-border': bubble.border, '--msg-shadow': bubble.shadow, '--msg-glow': bubble.glow ?? '0px',
  };
  for (const [side, fill, glow] of [['mine', p.mine, p.glow?.[0]], ['theirs', [p.theirs, p.theirs], p.glow?.[1]]]) {
    const surfaces = glow ? [mix(p.sky[0], '#000000', 0.4)] : fill;
    tokens[`--${side}`] = surfaces[1] && surfaces[0] !== surfaces[1] ? `linear-gradient(170deg, ${surfaces.join(', ')})` : surfaces[0];
    tokens[`--${side}-ink`] = glow ? readable(mix(glow, '#ffffff', 0.7), surfaces) : inkOn(surfaces);
    tokens[`--${side}-edge`] = glow ?? bubble.edge?.(fill[0]) ?? tokens[`--${side}-ink`];
  }
  return { light, panel, glass, tokens };
}

export const paletteCss = palettes => palettes.map(p => {
  const { light, tokens } = paletteTokens(p);
  return `[data-theme="${p.id}"] { color-scheme: ${light ? 'light' : 'dark'}; ${Object.entries(tokens).map(([name, value]) => `${name}: ${value};`).join(' ')} }`;
}).join('\n');
