import { Link } from 'react-router';

import { PageIntro } from '@shared/ui/page-intro';

import { MatryoshkaPage as Game } from './ui/MatryoshkaPage';

import './ui/selection.css';
import './ui/matryoshka.css';
import './ui/shell.css';

export function MatryoshkaPage() {
  return (
    <Game
      intro={
        <>
          <Link to="/practice">Все учебные работы</Link>
          <PageIntro
            title="Матрёшка"
            description="Находи похожих, сравнивай размеры и собирай матрёшек одну в другую."
          />
        </>
      }
    />
  );
}
