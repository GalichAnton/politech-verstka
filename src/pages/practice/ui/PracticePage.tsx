import { Link } from 'react-router';

import { matryoshkaUrl } from '@shared/config/matryoshka';
import { PageIntro } from '@shared/ui/page-intro';

import styles from './PracticePage.module.css';

export function PracticePage() {
  return (
    <>
      <PageIntro
        title="Практикум"
        description="Здесь собраны учебные работы по курсу «Верстка и прототипирование сайтов». Они используют общий макет городского гида."
      />
      <p className={styles.description}>
        Первая работа — адаптивный сайт о Сосновом Боре. В его основе общий дизайн, собственный
        CSS-логотип, история города и фотографии. Вторая работа — рисунок гитары, созданный
        средствами CSS. Третья работа — интерактивная сцена с принцем и лягушкой на Flexbox. Каждое
        задание размещено на отдельной странице. Четвёртая работа — создание латинских фраз и их
        переводов средствами DOM: в таблице, абзацах и вложенном списке. В пятой работе нужно
        собрать лису, перетаскивая и поворачивая детали.
      </p>
      <ul>
        <li>
          <Link to="/practice/task-01">Задание 1. Верстка сайта</Link>
        </li>
        <li>
          <Link to="/practice/task-02">Задание 2. Рисунок CSS — вариант 5</Link>
        </li>
        <li>
          <Link to="/practice/task-03">Задание 3. Flexbox — вариант 1</Link>
        </li>
        <li>
          <Link to="/practice/task-04">Задание 4. JavaScript и DOM</Link>
        </li>
        <li>
          <Link to="/practice/task-05">Задание 5. Перетаскивание — Соберите лису</Link>
        </li>
      </ul>
      <h2>Курсовая работа</h2>
      <p>
        <a href={matryoshkaUrl}>Матрёшка — курсовая работа</a>
      </p>
      <p>
        <Link to="/">Вернуться к городскому гиду →</Link>
      </p>
    </>
  );
}
