import { attachOrbitalNotch, triggerHapticClick } from './effect.js';

const ASSETS = [
  { id: 1, title: 'Kinetic Twist Loop', author: 'Steve A Johnson', desc: '3D rendered abstract twisted loop on a vibrant blue gradient background with subtle caustic reflections.', url: 'https://images.pexels.com/photos/9999717/pexels-photo-9999717.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/9999717/pexels-photo-9999717.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #01' },
  { id: 2, title: 'Chromatic Spiral', author: 'Steve A Johnson', desc: 'Vibrant circular digital artwork featuring a spiral pattern with bold colors and abstract depth.', url: 'https://images.pexels.com/photos/9977653/pexels-photo-9977653.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/9977653/pexels-photo-9977653.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #02' },
  { id: 3, title: 'Neural Wave Synthesis', author: 'Google DeepMind', desc: 'Dynamic 3D render showcasing fluid motion in vivid colors, exemplifying modern spatial design.', url: 'https://images.pexels.com/photos/18069855/pexels-photo-18069855.png?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/18069855/pexels-photo-18069855.png?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #03' },
  { id: 4, title: 'Prism Crystal Monolith', author: 'Google DeepMind', desc: 'Intricate 3D rendering of futuristic glass structures and spirals reflecting light refractions.', url: 'https://images.pexels.com/photos/25630351/pexels-photo-25630351.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/25630351/pexels-photo-25630351.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #04' },
  { id: 5, title: 'Geometric Core Flow', author: 'Rostislav Uzunov', desc: 'Dynamic 3D rendering of geometric shapes with striking red light accents and obsidian textures.', url: 'https://images.pexels.com/photos/34769279/pexels-photo-34769279.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/34769279/pexels-photo-34769279.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #05' },
  { id: 6, title: 'Neon Infinity Torus', author: 'Steve A Johnson', desc: 'Digital artwork featuring a metallic infinity loop with a smooth, shiny reflective surface.', url: 'https://images.pexels.com/photos/9999715/pexels-photo-9999715.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/9999715/pexels-photo-9999715.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #06' },
  { id: 7, title: 'Floating Poly Hedron', author: 'Google DeepMind', desc: 'Colorful 3D geometric abstract composition with floating rectangles and circles.', url: 'https://images.pexels.com/photos/18069240/pexels-photo-18069240.png?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/18069240/pexels-photo-18069240.png?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #07' },
  { id: 8, title: 'Cyber Microchip City', author: 'Google DeepMind', desc: 'Vibrant isometric illustration of futuristic tech cityscape with AI spatial elements.', url: 'https://images.pexels.com/photos/17483850/pexels-photo-17483850.png?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/17483850/pexels-photo-17483850.png?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #08' },
  { id: 9, title: 'Teal Coral Polygons', author: 'Steve A Johnson', desc: 'Vibrant 3D abstract geometric pattern with teal and coral polygons.', url: 'https://images.pexels.com/photos/9977649/pexels-photo-9977649.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/9977649/pexels-photo-9977649.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #09' },
  { id: 10, title: 'Luminescent Hallway', author: 'Yusuf P', desc: 'Modern abstract corridor featuring glowing crimson and indigo geometric portals.', url: 'https://images.pexels.com/photos/12089403/pexels-photo-12089403.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/12089403/pexels-photo-12089403.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #10' },
  { id: 11, title: 'Ethereal Collaboration', author: 'Google DeepMind', desc: 'Flowing organic AI forms exploring human-algorithmic harmony in digital space.', url: 'https://images.pexels.com/photos/18069860/pexels-photo-18069860.png?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/18069860/pexels-photo-18069860.png?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #11' },
  { id: 12, title: 'Prismatic Ribbon Array', author: 'Steve A Johnson', desc: 'Vivid geometric abstract art with shimmering gradients evoking continuous velocity.', url: 'https://images.pexels.com/photos/9965283/pexels-photo-9965283.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', thumb: 'https://images.pexels.com/photos/9965283/pexels-photo-9965283.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280', tag: 'Asset #12' },
];

const liquidNotch = document.getElementById('liquidNotch');
const notchContent = document.getElementById('notchContent');
const notchCount = document.getElementById('notchCount');
const backdropDismiss = document.getElementById('backdropDismiss');
const arcRailSvg = document.getElementById('arcRailSvg');
const arcPathGuide = document.getElementById('arcPathGuide');
const carouselGestureLayer = document.getElementById('carouselGestureLayer');
const previewModal = document.getElementById('previewModal');
const modalAssetImg = document.getElementById('modalAssetImg');
const modalAssetTag = document.getElementById('modalAssetTag');
const modalAssetDate = document.getElementById('modalAssetDate');
const modalAssetTitle = document.getElementById('modalAssetTitle');
const modalAssetDesc = document.getElementById('modalAssetDesc');
const modalAssetAuthor = document.getElementById('modalAssetAuthor');
const modalPrevBtn = document.getElementById('modalPrevBtn');
const modalNextBtn = document.getElementById('modalNextBtn');
const closePreviewBtn = document.getElementById('closePreviewBtn');

const fallbackBg = (idx) => {
  const hues = [215, 255, 195, 285, 345, 175, 235, 265, 165, 325, 205, 295];
  const h = hues[idx % hues.length];
  return `linear-gradient(135deg, hsl(${h} 85% 58%), hsl(${(h + 45) % 360} 78% 42%))`;
};

const itemElements = ASSETS.map((asset, idx) => {
  const el = document.createElement('div');
  el.className = 'carousel-item';
  el.style.background = fallbackBg(idx);

  const img = document.createElement('img');
  img.src = asset.thumb;
  img.alt = asset.title;
  img.loading = 'eager';
  img.draggable = false;
  img.referrerPolicy = 'no-referrer';
  img.addEventListener('error', () => {
    img.style.display = 'none';
  });

  const badge = document.createElement('div');
  badge.className = 'item-badge';
  badge.textContent = `#${idx + 1}`;

  el.appendChild(img);
  el.appendChild(badge);
  carouselGestureLayer.appendChild(el);
  return el;
});

let activePreviewIndex = 0;
let controller = null;

function openPreview(index) {
  activePreviewIndex = index;
  controller?.lockTo(index, false);
  const asset = ASSETS[index];
  if (!asset) return;

  modalAssetImg.style.display = 'block';
  modalAssetImg.src = asset.url;
  modalAssetImg.parentElement.style.background = fallbackBg(index);
  modalAssetImg.onerror = () => {
    modalAssetImg.style.display = 'none';
  };
  modalAssetTag.textContent = asset.tag;
  modalAssetDate.textContent = `${asset.id} of ${ASSETS.length}`;
  modalAssetTitle.textContent = asset.title;
  modalAssetDesc.textContent = asset.desc;
  modalAssetAuthor.textContent = `Art: ${asset.author}`;

  previewModal.classList.add('active');
  triggerHapticClick(1);
}

function closePreview() {
  previewModal.classList.remove('active');
  triggerHapticClick(1);
}

controller = attachOrbitalNotch({
  notchEl: liquidNotch,
  notchContentEl: notchContent,
  notchCountEl: notchCount,
  backdropEl: backdropDismiss,
  arcSvgEl: arcRailSvg,
  arcPathEl: arcPathGuide,
  gestureLayerEl: carouselGestureLayer,
  itemEls: itemElements,
  onActivateCenter: openPreview,
  isModalOpen: () => previewModal.classList.contains('active'),
});

closePreviewBtn?.addEventListener('click', closePreview);
modalNextBtn?.addEventListener('click', () => openPreview((activePreviewIndex + 1) % ASSETS.length));
modalPrevBtn?.addEventListener('click', () => openPreview((activePreviewIndex - 1 + ASSETS.length) % ASSETS.length));

previewModal?.addEventListener('click', (e) => {
  if (e.target === previewModal) closePreview();
});

const onModalKeyDown = (e) => {
  if (!previewModal.classList.contains('active')) return;
  if (e.key === 'Escape') closePreview();
  else if (e.key === 'ArrowRight') openPreview((activePreviewIndex + 1) % ASSETS.length);
  else if (e.key === 'ArrowLeft') openPreview((activePreviewIndex - 1 + ASSETS.length) % ASSETS.length);
};

window.addEventListener('keydown', onModalKeyDown);
window.addEventListener('beforeunload', () => {
  window.removeEventListener('keydown', onModalKeyDown);
  controller?.destroy();
});
