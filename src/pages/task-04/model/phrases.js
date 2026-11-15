/* global document, window */
'use strict';

// Два массива связаны индексом: перевод phrases[i] хранится в translations[i].
const phrases = [
  'Consuetudo est altera natura',
  'Nota bene',
  'Nulla calamitas sola',
  'Per aspera ad astra',
];
const translations = [
  'Привычка - вторая натура',
  'Заметьте хорошо!',
  'Беда не приходит одна',
  'Через тернии к звёздам',
];

function createElement(tag, text) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  return element;
}

function createTableRow(index) {
  const row = createElement('tr');
  const latin = createElement('td', phrases[index]);
  latin.lang = 'la';
  row.append(latin, createElement('td', translations[index]));
  return row;
}

function createParagraph(index, number) {
  const paragraph = createElement('p');
  paragraph.id = `phrase-${number}`;
  const latin = createElement('em', phrases[index]);
  latin.lang = 'la';
  paragraph.append(
    createElement('u', `n=${number}`),
    document.createTextNode(' · '),
    latin,
    document.createTextNode(' — '),
    createElement('span', translations[index]),
  );
  return paragraph;
}

function createListItem(index) {
  const item = createElement('li');
  const latin = createElement('span', phrases[index]);
  latin.lang = 'la';
  const translationList = createElement('ul');
  translationList.append(createElement('li', translations[index]));
  item.append(latin, translationList);
  return item;
}

const examples = {
  table: { target: 'phrases-table', render: createTableRow },
  paragraph: { target: 'rand', render: createParagraph },
  list: { target: 'phrases-list', render: createListItem },
};

export function initializeTaskFour(root) {
  const controller = new AbortController();
  root.querySelectorAll('[data-example]').forEach((section) => {
    const example = examples[section.dataset.example];
    const target = root.querySelector(`#${example.target}`);
    const counter = section.querySelector('output');
    const emptyState = section.querySelector('.empty-state');
    let remaining = phrases.map((_, index) => index);
    target.replaceChildren();
    emptyState.hidden = false;
    counter.textContent = 'Добавлено 0 из 4';

    section.querySelector('[data-action="create"]').addEventListener(
      'click',
      () => {
        if (remaining.length === 0) {
          window.alert('Фразы закончились');
          return;
        }

        // Удаляем выбранный индекс из пула: до сброса он больше не выпадет.
        const randomPosition = Math.floor(Math.random() * remaining.length);
        const [index] = remaining.splice(randomPosition, 1);
        const number = target.children.length;
        const row = example.render(index, number);
        const clickNumber = number + 1;
        row.classList.add(clickNumber % 2 === 0 ? 'class1' : 'class2');
        target.append(row);
        emptyState.hidden = true;
        counter.textContent = `Добавлено ${clickNumber} из ${phrases.length}`;
      },
      { signal: controller.signal },
    );

    section.querySelector('[data-action="repaint"]').addEventListener(
      'click',
      () => {
        // Считаем строки с единицы; заголовок таблицы не входит в счёт.
        Array.from(target.children).forEach((row, index) => {
          if ((index + 1) % 2 === 0) row.classList.add('is-bold');
        });
      },
      { signal: controller.signal },
    );

    section.querySelector('[data-action="reset"]').addEventListener(
      'click',
      () => {
        target.replaceChildren();
        remaining = phrases.map((_, index) => index);
        emptyState.hidden = false;
        counter.textContent = `Добавлено 0 из ${phrases.length}`;
      },
      { signal: controller.signal },
    );
  });
  return () => controller.abort();
}
