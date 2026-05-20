// --- State Variables ---
let names = [];
let isSpinning = false;
let currentRotation = 0;

// --- Audio & Spin Physics Variables ---
let audioCtx = null;
let lastAngle = 0;
let accumulatedRotation = 0;
let lastSegmentCrossed = 0;

// --- DOM Element References ---
const nameInput = document.getElementById('nameInput');
const addButton = document.getElementById('addButton');
const participantCount = document.getElementById('participantCount');
const participantList = document.getElementById('participantList');
const emptyListMessage = document.getElementById('emptyListMessage');
const wheelWrapper = document.getElementById('wheelWrapper');
const wheelSvg = document.getElementById('wheelSvg');
const emptyWheelOverlay = document.getElementById('emptyWheelOverlay');
const spinButton = document.getElementById('spinButton');
const winnerBox = document.getElementById('winnerBox');
const winnerName = document.getElementById('winnerName');
const resetButton = document.getElementById('resetButton');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  loadNames();
  renderList();
  renderWheel();
  
  // Initialize Lucide icons
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }

  // Event Listeners
  addButton.addEventListener('click', addNameFromInput);
  nameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      addNameFromInput();
    }
  });
  
  spinButton.addEventListener('click', spinWheel);
  resetButton.addEventListener('click', resetWinnerState);
});

// --- Local Storage Management ---
function loadNames() {
  try {
    const saved = localStorage.getItem('roleta_names');
    if (saved) {
      names = JSON.parse(saved);
    }
  } catch (err) {
    console.error('Erro ao carregar nomes do localStorage:', err);
    names = [];
  }
}

function saveNames() {
  try {
    localStorage.setItem('roleta_names', JSON.stringify(names));
  } catch (err) {
    console.error('Erro ao salvar nomes no localStorage:', err);
  }
}

// --- Name Management ---
function addNameFromInput() {
  if (isSpinning) return;
  
  const value = nameInput.value.trim();
  if (!value) return;

  // Split by comma to support single and bulk inputs
  const parts = value.split(',')
    .map(n => n.trim())
    .filter(n => n.length > 0);

  let addedAny = false;
  parts.forEach(name => {
    // Case-insensitive check to avoid duplicate confusion, but store the name with original casing
    const exists = names.some(existingName => existingName.toLowerCase() === name.toLowerCase());
    if (!exists) {
      names.push(name);
      addedAny = true;
    }
  });

  if (addedAny) {
    saveNames();
    renderList();
    renderWheel();
    
    // Hide winner box if we add names, as it changes the participant list state
    resetWinnerState();
  }
  
  nameInput.value = '';
  nameInput.focus();
}

function removeName(index, itemElement) {
  if (isSpinning) return;

  // Trigger fade out animation in CSS
  if (itemElement) {
    itemElement.classList.add('removing');
    // Wait for the transition before removing from state and updating UI
    setTimeout(() => {
      names.splice(index, 1);
      saveNames();
      renderList();
      renderWheel();
      resetWinnerState();
    }, 250);
  } else {
    names.splice(index, 1);
    saveNames();
    renderList();
    renderWheel();
    resetWinnerState();
  }
}

// --- List Rendering ---
function renderList() {
  participantCount.textContent = names.length;
  
  // Clear old items (except the empty list message)
  const items = participantList.querySelectorAll('.participant-item');
  items.forEach(el => el.remove());
  
  if (names.length === 0) {
    emptyListMessage.style.display = 'block';
    spinButton.disabled = true;
  } else {
    emptyListMessage.style.display = 'none';
    spinButton.disabled = isSpinning; // keep disabled if currently spinning
    
    names.forEach((name, index) => {
      const div = document.createElement('div');
      div.className = 'participant-item';
      div.innerHTML = `
        <span class="participant-name">${name}</span>
        <button class="btn-remove" data-index="${index}" title="Remover">
          <i data-lucide="trash-2"></i>
        </button>
      `;
      participantList.appendChild(div);
    });
    
    if (typeof lucide !== 'undefined') {
      lucide.createIcons();
    }
    
    // Attach remove listeners
    participantList.querySelectorAll('.btn-remove').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const index = parseInt(btn.getAttribute('data-index'));
        removeName(index, btn.closest('.participant-item'));
      });
    });
  }
}

// --- Wheel SVG Rendering ---
function renderWheel() {
  // Clear the SVG
  wheelSvg.innerHTML = '';
  
  if (names.length === 0) {
    emptyWheelOverlay.style.display = 'flex';
    // Append default grey circle
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', '100');
    circle.setAttribute('cy', '100');
    circle.setAttribute('r', '100');
    circle.setAttribute('fill', '#e5e7eb');
    wheelSvg.appendChild(circle);
    return;
  }
  
  emptyWheelOverlay.style.display = 'none';
  
  // Create defs element for linear gradients
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  wheelSvg.appendChild(defs);
  
  const getWheelColors = (index) => {
    const colors = [
      ['#8b5cf6', '#a78bfa'], // Purple
      ['#ec4899', '#f472b6'], // Pink
      ['#f59e0b', '#fbbf24'], // Amber
      ['#10b981', '#34d399'], // Emerald
      ['#3b82f6', '#60a5fa'], // Blue
      ['#ef4444', '#f87171'], // Red
    ];
    return colors[index % colors.length];
  };
  
  if (names.length === 1) {
    // Just 1 name: draw a full circle
    const [color1, color2] = getWheelColors(0);
    
    // Create LinearGradient
    const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
    gradient.setAttribute('id', 'gradient-0');
    gradient.setAttribute('x1', '0%');
    gradient.setAttribute('y1', '0%');
    gradient.setAttribute('x2', '100%');
    gradient.setAttribute('y2', '100%');
    
    const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    stop1.setAttribute('offset', '0%');
    stop1.setAttribute('stop-color', color1);
    
    const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    stop2.setAttribute('offset', '100%');
    stop2.setAttribute('stop-color', color2);
    
    gradient.appendChild(stop1);
    gradient.appendChild(stop2);
    defs.appendChild(gradient);
    
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', '100');
    circle.setAttribute('cy', '100');
    circle.setAttribute('r', '100');
    circle.setAttribute('fill', 'url(#gradient-0)');
    circle.setAttribute('stroke', 'white');
    circle.setAttribute('stroke-width', '2');
    wheelSvg.appendChild(circle);
    
    // Draw text in the middle
    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('x', '100');
    text.setAttribute('y', '100');
    text.setAttribute('fill', 'white');
    text.setAttribute('font-size', '12');
    text.setAttribute('font-weight', 'bold');
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('dominant-baseline', 'middle');
    
    const name = names[0];
    text.textContent = name.length > 20 ? name.substring(0, 17) + '...' : name;
    wheelSvg.appendChild(text);
  } else {
    // Multiple names: draw slices
    const segmentAngle = 360 / names.length;
    
    names.forEach((name, index) => {
      const [color1, color2] = getWheelColors(index);
      
      // Create Gradient definition
      const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
      gradient.setAttribute('id', `gradient-${index}`);
      gradient.setAttribute('x1', '0%');
      gradient.setAttribute('y1', '0%');
      gradient.setAttribute('x2', '100%');
      gradient.setAttribute('y2', '100%');
      
      const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
      stop1.setAttribute('offset', '0%');
      stop1.setAttribute('stop-color', color1);
      
      const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
      stop2.setAttribute('offset', '100%');
      stop2.setAttribute('stop-color', color2);
      
      gradient.appendChild(stop1);
      gradient.appendChild(stop2);
      defs.appendChild(gradient);
      
      // Calculate coordinates for slice
      const startAngle = index * segmentAngle - 90;
      const endAngle = startAngle + segmentAngle;
      
      const startRad = (startAngle * Math.PI) / 180;
      const endRad = (endAngle * Math.PI) / 180;
      
      const x1 = 100 + 100 * Math.cos(startRad);
      const y1 = 100 + 100 * Math.sin(startRad);
      const x2 = 100 + 100 * Math.cos(endRad);
      const y2 = 100 + 100 * Math.sin(endRad);
      
      const largeArc = segmentAngle > 180 ? 1 : 0;
      const pathData = `M 100 100 L ${x1.toFixed(4)} ${y1.toFixed(4)} A 100 100 0 ${largeArc} 1 ${x2.toFixed(4)} ${y2.toFixed(4)} Z`;
      
      // Create path element
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', pathData);
      path.setAttribute('fill', `url(#gradient-${index})`);
      path.setAttribute('stroke', 'white');
      path.setAttribute('stroke-width', '2');
      wheelSvg.appendChild(path);
      
      // Calculate text position
      const textAngle = startAngle + segmentAngle / 2;
      const textRad = (textAngle * Math.PI) / 180;
      const textRadius = 70; // Position text at 70% of radius
      const textX = 100 + textRadius * Math.cos(textRad);
      const textY = 100 + textRadius * Math.sin(textRad);
      
      // Create text element
      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('x', textX.toFixed(4));
      text.setAttribute('y', textY.toFixed(4));
      text.setAttribute('fill', 'white');
      text.setAttribute('font-size', names.length > 15 ? '7' : (names.length > 10 ? '8' : '10'));
      text.setAttribute('font-weight', 'bold');
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('dominant-baseline', 'middle');
      text.setAttribute('transform', `rotate(${(textAngle + 90).toFixed(4)}, ${textX.toFixed(4)}, ${textY.toFixed(4)})`);
      
      // Truncate name if it's too long
      const maxLen = names.length > 15 ? 8 : (names.length > 10 ? 10 : 12);
      text.textContent = name.length > maxLen ? name.substring(0, maxLen - 2) + '..' : name;
      wheelSvg.appendChild(text);
    });
  }
  
  // Add white center button hub
  const hubCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  hubCircle.setAttribute('cx', '100');
  hubCircle.setAttribute('cy', '100');
  hubCircle.setAttribute('r', '15');
  hubCircle.setAttribute('fill', 'white');
  hubCircle.setAttribute('stroke', '#8b5cf6');
  hubCircle.setAttribute('stroke-width', '3');
  wheelSvg.appendChild(hubCircle);
}

// --- Wheel Spinning Logic ---
function spinWheel() {
  if (names.length === 0 || isSpinning) return;
  
  isSpinning = true;
  setInteractionDisabled(true);
  resetWinnerState();
  
  // Initialize and unlock audio context
  initAudio();
  
  // Pick random winner
  const winnerIndex = Math.floor(Math.random() * names.length);
  const segmentAngle = 360 / names.length;
  
  // Pointer is at the top center (-90deg/270deg in SVG space)
  // We calculate target rotation angle to align the winning segment center to top center (0 deg rotation offset)
  const targetAngle = 360 - (winnerIndex * segmentAngle + segmentAngle / 2);
  
  const spins = 5;
  const extraRotation = spins * 360;
  const rotationDelta = extraRotation + targetAngle;
  
  const startAngle = currentRotation;
  const targetTotalAngle = startAngle + rotationDelta;
  
  // Temporarily disable CSS transition so JS updates are immediate and smooth
  wheelWrapper.style.transition = 'none';
  
  // Setup audio tick loop tracking
  lastAngle = startAngle;
  accumulatedRotation = 0;
  lastSegmentCrossed = 0;
  
  const duration = 7500; // 7.5 seconds for maximum dramatic impact
  const startTime = performance.now();
  
  // S is the segment angle represented as a fraction of the total rotation delta
  const S = names.length > 1 ? segmentAngle / rotationDelta : 0;
  
  function getEase(u) {
    // Phase 1: Wind-up (first 10% of time)
    if (u < 0.1) {
      const p = u / 0.1;
      // Dips slightly backward (up to 1.5% of segment size or rotation delta)
      return -0.015 * Math.sin(p * Math.PI);
    } 
    // Phase 2: Fast spin & deceleration (10% to 60% of time)
    else if (u < 0.6) {
      const p = (u - 0.1) / (0.6 - 0.1);
      // We aim to decelerate to the start of the crawl zone (0.85 segments before the target center)
      const target = 1.0 - 0.85 * S;
      const easeOut = 1 - Math.pow(1 - p, 4); 
      return target * easeOut;
    }
    // Phase 3: The Crawl - Pretending to stop on the previous name (60% to 90% of time, ~2.25 seconds)
    else if (u < 0.9) {
      const p = (u - 0.6) / (0.9 - 0.6);
      const startVal = 1.0 - 0.85 * S;
      const endVal = 1.0 - 0.35 * S;
      
      // Steady slow crawl across the peg (peg is at 1.0 - 0.5 * S, which is crossed during this phase)
      const val = startVal + (endVal - startVal) * p;
      
      // Simulated micro-vibrations as the peg rubs against the clapper
      const vibration = 0.05 * S * Math.sin(p * Math.PI * 4) * p * (1 - p);
      return val + vibration;
    }
    // Phase 4: Final Settle - Drop into the winning segment (90% to 100% of time)
    else {
      const p = (u - 0.9) / (1.0 - 0.9);
      const startVal = 1.0 - 0.35 * S;
      const endVal = 1.0;
      
      // Smooth ease out to settle exactly in the center of the winning segment
      const easeOut = 1 - Math.pow(1 - p, 2);
      return startVal + (endVal - startVal) * easeOut;
    }
  }
  
  function step(currentTime) {
    const elapsed = currentTime - startTime;
    const u = Math.min(elapsed / duration, 1);
    
    // Calculate current progress using our custom easing profile
    const progress = getEase(u);
    const angle = startAngle + rotationDelta * progress;
    
    // Apply rotation
    wheelWrapper.style.transform = `rotate(${angle}deg)`;
    
    // Track audio ticks
    let diff = angle - lastAngle;
    accumulatedRotation += Math.abs(diff);
    lastAngle = angle;
    
    if (names.length > 0) {
      const segAngle = 360 / names.length;
      const currentSegmentCrossed = Math.floor(accumulatedRotation / segAngle);
      if (currentSegmentCrossed > lastSegmentCrossed) {
        playTickSound();
        lastSegmentCrossed = currentSegmentCrossed;
      }
    }
    
    if (u < 1) {
      requestAnimationFrame(step);
    } else {
      // Animation finished!
      currentRotation = targetTotalAngle;
      
      // Make sure the wheel finishes exactly at the correct angle
      wheelWrapper.style.transform = `rotate(${currentRotation}deg)`;
      
      // Play success chime
      playWinnerSound();
      
      // Show winner
      const winner = names[winnerIndex];
      winnerName.textContent = winner;
      winnerBox.classList.remove('hidden');
      
      // Confetti!
      if (typeof confetti !== 'undefined') {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });
      }
      
      // Remove winner from drawing pool
      names.splice(winnerIndex, 1);
      saveNames();
      
      // Reset state and re-enable UI
      isSpinning = false;
      
      // Update the left participants panel list
      renderList();
      
      // Note: We do NOT call renderWheel() here to keep the visual representation of the wheel stable,
      // so the pointer remains pointing to the winning segment.
      
      setInteractionDisabled(false);
    }
  }
  
  requestAnimationFrame(step);
}

function resetWinnerState() {
  winnerBox.classList.add('hidden');
  winnerName.textContent = '';
  // Redraw the wheel to reflect the active names list (excluding the drawn winner)
  renderWheel();
}

function setInteractionDisabled(disabled) {
  nameInput.disabled = disabled;
  addButton.disabled = disabled;
  spinButton.disabled = disabled || names.length === 0;
  spinButton.textContent = disabled ? 'Sorteando...' : 'Girar Roleta!';
  
  // Toggle remove button pointer events and style
  const removeButtons = participantList.querySelectorAll('.btn-remove');
  removeButtons.forEach(btn => {
    btn.disabled = disabled;
    if (disabled) {
      btn.style.opacity = '0.5';
      btn.style.pointerEvents = 'none';
    } else {
      btn.style.opacity = '1';
      btn.style.pointerEvents = 'auto';
    }
  });
}

// --- Audio & Animation Tracking Helpers (Web Audio API) ---
function initAudio() {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  } catch (e) {
    console.error('Falha ao inicializar o AudioContext:', e);
  }
}

function playTickSound() {
  try {
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'sine';
    // Short, high-quality woodblock-like click
    osc.frequency.setValueAtTime(600, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(150, audioCtx.currentTime + 0.04);
    
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.04);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.04);
  } catch (e) {
    console.error('Erro ao reproduzir som de clique:', e);
  }
}

function playWinnerSound() {
  try {
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    
    const now = audioCtx.currentTime;
    
    // Sequence of notes for a celebratory major chord (C4 - E4 - G4 - C5)
    const notes = [261.63, 329.63, 392.00, 523.25];
    notes.forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      
      gain.gain.setValueAtTime(0.12, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.35);
      
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.35);
    });
  } catch (e) {
    console.error('Erro ao reproduzir som de vitória:', e);
  }
}

function getRotationDegrees(element) {
  const style = window.getComputedStyle(element);
  const transform = style.transform || style.webkitTransform || style.mozTransform;
  if (!transform || transform === 'none') return 0;
  
  const values = transform.split('(')[1].split(')')[0].split(',');
  const a = parseFloat(values[0]);
  const b = parseFloat(values[1]);
  
  let angle = Math.atan2(b, a) * (180 / Math.PI);
  if (angle < 0) {
    angle += 360;
  }
  return angle;
}

// Note: Unified animation tick loop is now inside spinWheel() using high-efficiency step functions.
