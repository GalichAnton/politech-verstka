const boardWidth = 760;
const boardHeight = 440;
const pieceRadius = 78;
const snapDistance = 32;

// dx and dy are the offsets of each piece's center from the fox's body.
const layout = [
  { id: 'tail', dx: 106, dy: -23 },
  { id: 'hind', dx: 46, dy: 43 },
  { id: 'front', dx: -47, dy: 39 },
  { id: 'body', dx: 0, dy: 0 },
  { id: 'head', dx: -72, dy: -43 },
];

const startColumns = 3;
const startRows = 2;
const startAngles = [90, 180, 270];

const keyboardMoves = {
  ArrowUp: [0, -10],
  ArrowDown: [0, 10],
  ArrowLeft: [-10, 0],
  ArrowRight: [10, 0],
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(value, max));
}

function randomPositionInCell(cell, width, height) {
  const inset = pieceRadius + 8;
  return {
    x: (cell % startColumns) * width + inset + Math.random() * (width - 2 * inset),
    y: Math.floor(cell / startColumns) * height + inset + Math.random() * (height - 2 * inset),
  };
}

export function initializeFoxPuzzle(root) {
  const board = root.querySelector('.fox-puzzle-board');
  const rotateButton = root.querySelector('[data-rotate]');
  const resetButton = root.querySelector('[data-reset]');
  const status = root.querySelector('[data-status]');
  const pieces = layout.map((part, layer) => ({
    ...part,
    layer,
    element: board.querySelector(`[data-piece="${part.id}"]`),
  }));
  const controller = new AbortController();
  const options = { signal: controller.signal };
  let groups;
  let selected;
  let drag;

  function renderPositions(group) {
    for (const piece of group.members) {
      const x = group.x + piece.dx;
      const y = group.y + piece.dy;
      piece.element.style.left = `${(x / boardWidth) * 100}%`;
      piece.element.style.top = `${(y / boardHeight) * 100}%`;
      piece.element.style.setProperty('--piece-angle', `${piece.angle}deg`);
    }
  }

  function renderControls() {
    const finished = groups.length === 1;
    board.classList.toggle('fox-puzzle-board-complete', finished);
    const message = finished
      ? 'Лиса собрана!'
      : `Соединения: ${pieces.length - groups.length} из ${pieces.length - 1}`;
    if (status.textContent !== message) status.textContent = message;

    rotateButton.setAttribute(
      'aria-disabled',
      String(!selected || selected.group.members.length > 1),
    );
    groups.forEach((group, order) => {
      for (const piece of group.members) {
        piece.element.style.zIndex = String(1 + order * pieces.length + piece.layer);
        piece.element.setAttribute('aria-pressed', String(piece === selected));
      }
    });
  }

  function select(piece) {
    selected = piece;
    groups = groups.filter((group) => group !== piece.group);
    groups.push(piece.group);
    renderControls();
  }

  function move(group, x, y) {
    const offsetsX = group.members.map((piece) => piece.dx);
    const offsetsY = group.members.map((piece) => piece.dy);
    group.x = clamp(
      x,
      pieceRadius - Math.min(...offsetsX),
      boardWidth - pieceRadius - Math.max(...offsetsX),
    );
    group.y = clamp(
      y,
      pieceRadius - Math.min(...offsetsY),
      boardHeight - pieceRadius - Math.max(...offsetsY),
    );
    renderPositions(group);
  }

  function snap(group) {
    if (group.members.some((piece) => piece.angle !== 0)) return;

    // Two groups fit when the same body origin can describe both placements.
    let closest;
    let closestDistance = snapDistance;
    for (const other of groups) {
      if (other === group || other.members.some((piece) => piece.angle !== 0)) continue;
      const distance = Math.hypot(group.x - other.x, group.y - other.y);
      if (distance <= closestDistance) {
        closest = other;
        closestDistance = distance;
      }
    }
    if (!closest) return;

    for (const piece of closest.members) {
      piece.group = group;
      group.members.push(piece);
    }
    groups = groups.filter((other) => other !== closest);
    move(group, closest.x, closest.y);
    renderControls();
  }

  function rotate() {
    if (drag || !selected || selected.group.members.length > 1) return;
    selected.angle = (selected.angle + 90) % 360;
    renderPositions(selected.group);
    snap(selected.group);
  }

  function boardPoint(event) {
    const rect = board.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * boardWidth,
      y: ((event.clientY - rect.top) / rect.height) * boardHeight,
    };
  }

  function startDrag(event, piece) {
    if (drag || event.button !== 0 || !event.isPrimary) return;
    piece.element.focus({ preventScroll: true });
    select(piece);
    const { x, y } = boardPoint(event);
    drag = {
      id: event.pointerId,
      group: piece.group,
      element: piece.element,
      offsetX: x - piece.group.x,
      offsetY: y - piece.group.y,
    };
    piece.element.setPointerCapture(event.pointerId);
    board.classList.add('fox-puzzle-board-dragging');
  }

  function moveDrag(event) {
    if (event.pointerId !== drag?.id) return;
    const { x, y } = boardPoint(event);
    move(drag.group, x - drag.offsetX, y - drag.offsetY);
  }

  function stopDrag() {
    if (!drag) return;
    const { id, element } = drag;
    drag = null;
    board.classList.remove('fox-puzzle-board-dragging');
    if (element.hasPointerCapture(id)) element.releasePointerCapture(id);
  }

  function endDrag(event) {
    if (event.pointerId !== drag?.id) return;
    const { group } = drag;
    if (event.type === 'pointerup') moveDrag(event);
    stopDrag();
    if (event.type === 'pointerup') snap(group);
  }

  function handleKey(event, piece) {
    if (drag) return;
    if (event.code === 'KeyR' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      if (!event.repeat) rotate();
      return;
    }

    const direction = keyboardMoves[event.key];
    if (!direction) return;
    event.preventDefault();
    const [dx, dy] = direction;
    const group = piece.group;
    move(group, group.x + dx, group.y + dy);
    snap(group);
  }

  function reset() {
    stopDrag();
    selected = null;
    // Start in separate cells so all pieces remain visible and easy to grab.
    const cells = Array.from({ length: startColumns * startRows }, (_, index) => index);
    groups = pieces.map((piece) => {
      const [cell] = cells.splice(Math.floor(Math.random() * cells.length), 1);
      const { x, y } = randomPositionInCell(
        cell,
        boardWidth / startColumns,
        boardHeight / startRows,
      );
      piece.angle = startAngles[Math.floor(Math.random() * startAngles.length)];
      piece.group = { x: x - piece.dx, y: y - piece.dy, members: [piece] };
      renderPositions(piece.group);
      return piece.group;
    });
    renderControls();
  }

  for (const piece of pieces) {
    piece.element.addEventListener('focus', () => select(piece), options);
    piece.element.addEventListener('click', () => select(piece), options);
    piece.element.addEventListener('pointerdown', (event) => startDrag(event, piece), options);
    piece.element.addEventListener('keydown', (event) => handleKey(event, piece), options);
  }
  board.addEventListener('pointermove', moveDrag, options);
  board.addEventListener('pointerup', endDrag, options);
  board.addEventListener('pointercancel', endDrag, options);
  board.addEventListener('lostpointercapture', endDrag, options);
  rotateButton.addEventListener('click', rotate, options);
  resetButton.addEventListener('click', reset, options);
  reset();

  return () => {
    controller.abort();
    stopDrag();
  };
}
