import { createRoot } from 'react-dom/client';

import { MatryoshkaPage } from '../ui/MatryoshkaPage';

const container = document.getElementById('game');
if (!container) throw new Error('Не найден контейнер игры.');

createRoot(container).render(
  <MatryoshkaPage
    intro={null}
    welcomeArt={<img src="images/matryoshka.svg" width="180" height="270" alt="" />}
  />,
);
