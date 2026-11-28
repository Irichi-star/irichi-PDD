# ПДД Rush

Тренажёр экзаменационных билетов ПДД категории A/B: 800 вопросов с картинками и
пояснениями, режим марафона, пробный экзамен, работа над ошибками, избранное,
XP-уровни, достижения и подробная статистика. Весь прогресс хранится локально в
браузере (`localStorage`), аккаунт не нужен.

**Онлайн-версия:** <https://irichi-star.github.io/irichi-PDD/>

## Возможности

- **Билеты** — 40 официальных билетов по 20 вопросов с мгновенной проверкой.
- **Темы** — 26 тем (знаки, разметка, обгон, перекрёстки и т.д.), тренировка по слабым местам.
- **Марафон 800** — все вопросы базы подряд, ошибки можно повторить отдельным кругом.
- **Экзамен** — 20 случайных вопросов, 20 минут, максимум 2 ошибки.
- **Блиц** — мини-игра «верю — не верю»: 45 секунд, три жизни, множитель за серию; ответы идут в общую статистику.
- **Ошибки и избранное** — очередь на повторение и личная подборка сложных вопросов.
- **Геймификация** — XP, уровни, серии дней, комбо, достижения, история заездов.

## Стек

React 18 + TypeScript + Vite, `react-router-dom` (HashRouter — сборка работает на
любом статическом хостинге, включая GitHub Pages), обычный CSS в `src/styles.css`.

## Команды

```bash
npm install
npm run dev        # локальная разработка (http://localhost:5173)
npm run typecheck  # проверка типов
npm run build      # типы + production-сборка в dist/
npm run preview    # предпросмотр собранного dist/
npm run scrape     # обновление базы вопросов (tools/scrape-drom.mjs)
```

## Структура

```
src/
  components/   Layout, QuizRunner, ExamRunner, BlitzRunner, QuestionCard ...
  data/         сгенерированные questions.json, themes.json и индексы
  lib/          store (localStorage), achievements, level, format, runs, blitz
  pages/        Home, Tickets, Ticket, Themes, Theme, Marathon, Exam, Blitz,
                Mistakes, Favorites, Stats, NotFound
  styles.css    дизайн-система и разметка страниц
tools/          скрипт сбора вопросов
```

## Деплой

Сборка использует `base: './'`, поэтому `dist/` можно положить на любой
статический хостинг. Для GitHub Pages в репозитории есть workflow
`.github/workflows/deploy.yml`: он собирает проект и публикует `dist/` при пуше в
`main`. Pages уже настроен на источник **GitHub Actions**, готовый сайт —
<https://irichi-star.github.io/irichi-PDD/>. Для нового форка достаточно включить
Pages в Settings → Pages → Source: GitHub Actions.

## Данные

Вопросы и пояснения собраны с drom.ru скриптом `tools/scrape-drom.mjs`. Это личный
образовательный проект, не связанный с ГИБДД.
