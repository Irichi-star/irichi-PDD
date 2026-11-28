/**
 * Скрапер официальных экзаменационных билетов ПДД категории «A»/«B»
 * с сайта Дром (https://www.drom.ru/pdd/).
 *
 * Что делает:
 *  1. Загружает 40 билетов из режима тренировки и достаёт JSON-состояние
 *     (вопросы, варианты ответов, признак верного ответа, пояснение).
 *  2. Скачивает картинки вопросов в public/images/questions/<id>.jpg.
 *  3. Разбирает страницы тем, чтобы получить привязку вопрос -> темы.
 *  4. Пишет src/data/questions.json, src/data/themes.json, src/data/meta.json.
 *
 * Запуск: npm run scrape
 * Скрипт идемпотентный: уже скачанные картинки повторно не загружаются.
 */
import { mkdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = path.join(ROOT, 'src', 'data');
const IMG_DIR = path.join(ROOT, 'public', 'images', 'questions');

const BASE = 'https://www.drom.ru';
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

const TICKETS = 40;
const STATE_RE = /<script type="application\/json" data-drom-module="pdd-exam">([\s\S]*?)<\/script>/;
const ENTITIES = {
  nbsp: ' ',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  laquo: '«',
  raquo: '»',
  mdash: '—',
  ndash: '–',
  hellip: '…',
  rsquo: '’',
  lsquo: '‘',
  ldquo: '“',
  rdquo: '”',
  deg: '°',
  times: '×',
  plusmn: '±',
  middot: '·',
  bull: '•',
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function decodeHtml(buffer) {
  const head = buffer.subarray(0, 2048).toString('latin1');
  if (/charset=["']?(utf-8|utf8)/i.test(head)) return buffer.toString('utf8');
  return new TextDecoder('windows-1251').decode(buffer);
}

function sanitize(input) {
  if (!input) return '';
  let text = String(input)
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\s*\/\s*(p|div|li|tr)\s*>/gi, '\n')
    .replace(/<\s*li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '');
  text = text
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)))
    .replace(/&([a-z]+);/gi, (match, name) => ENTITIES[name.toLowerCase()] ?? match)
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return text;
}

async function request(url, { as = 'text', attempt = 1 } = {}) {
  try {
    const res = await fetch(url, {
      headers: { 'user-agent': UA, 'accept-language': 'ru-RU,ru;q=0.9', referer: `${BASE}/pdd/` },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    const buffer = Buffer.from(await res.arrayBuffer());
    if (as === 'buffer') return { buffer, contentType: res.headers.get('content-type') || '' };
    return decodeHtml(buffer);
  } catch (error) {
    if (attempt >= 4) throw error;
    await sleep(500 * attempt);
    return request(url, { as, attempt: attempt + 1 });
  }
}

async function mapLimit(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await worker(items[index], index);
    }
  });
  await Promise.all(runners);
  return results;
}

function extractState(html) {
  const match = html.match(STATE_RE);
  if (!match) return null;
  try {
    return JSON.parse(match[1]).initialState ?? null;
  } catch {
    return null;
  }
}

const stats = {
  pages: 0,
  imagesDownloaded: 0,
  imagesSkipped: 0,
  failedImages: [],
};

function normalizeQuestion(raw, topics) {
  const answers = (raw.answers ?? [])
    .slice()
    .sort((a, b) => Number(a.positionNumber) - Number(b.positionNumber))
    .map((answer) => ({ text: sanitize(answer.text), correct: Boolean(answer.isCorrect) }));
  const correct = answers.findIndex((answer) => answer.correct);
  return {
    id: String(raw.id),
    ticket: Number(raw.ticketNum),
    num: Number(raw.num),
    text: sanitize(raw.text),
    answers: answers.map((answer) => answer.text),
    correct,
    explanation: sanitize(raw.commentTagged),
    topics,
    sourceImage: raw.image || '',
    image: '',
  };
}

async function scrapeTickets(topicKeys) {
  const order = Array.from({ length: TICKETS }, (_, index) => index + 1);
  const pages = await mapLimit(order, 4, async (ticket) => {
    const url = `${BASE}/pdd/bilet_${ticket}/training/`;
    const html = await request(url);
    const state = extractState(html);
    if (!state || !Array.isArray(state.questions) || state.questions.length === 0) {
      throw new Error(`Не удалось разобрать билет ${ticket} (${url})`);
    }
    stats.pages += 1;
    console.log(`  билет ${ticket}: ${state.questions.length} вопросов`);
    return state.questions.map((raw) => {
      const key = `${Number(raw.ticketNum)}:${Number(raw.num)}`;
      return normalizeQuestion(raw, topicKeys.get(key) ?? []);
    });
  });
  return pages.flat();
}

async function fileExists(file) {
  try {
    await stat(file);
    return true;
  } catch {
    return false;
  }
}

async function downloadImage(question) {
  if (!question.sourceImage) return '';
  await mkdir(IMG_DIR, { recursive: true });
  const guessed = path.extname(new URL(question.sourceImage).pathname).toLowerCase();
  const baseExt = /^\.(jpe?g|png|webp|gif)$/.test(guessed) ? guessed : '.jpg';
  const cached = path.join(IMG_DIR, `${question.id}${baseExt}`);
  if (await fileExists(cached)) {
    stats.imagesSkipped += 1;
    return `images/questions/${question.id}${baseExt}`;
  }
  try {
    const { buffer, contentType } = await request(question.sourceImage, { as: 'buffer' });
    let ext = baseExt;
    if (contentType.includes('png')) ext = '.png';
    else if (contentType.includes('webp')) ext = '.webp';
    else if (contentType.includes('gif')) ext = '.gif';
    else if (contentType.includes('jpeg') || contentType.includes('jpg')) ext = '.jpg';
    const file = path.join(IMG_DIR, `${question.id}${ext}`);
    await writeFile(file, buffer);
    stats.imagesDownloaded += 1;
    return `images/questions/${question.id}${ext}`;
  } catch (error) {
    stats.failedImages.push(`${question.id}: ${error.message}`);
    return '';
  }
}

async function scrapeThemes() {
  const index = await request(`${BASE}/pdd/themes/`);
  const themes = [];
  const anchorRe =
    /<a[^>]*class="b-link"[^>]*href="https:\/\/www\.drom\.ru\/pdd\/themes\/([a-z_]+)\/"[^>]*>\s*([^<]+?)\s*<\/a>/g;
  for (const match of index.matchAll(anchorRe)) {
    const slug = match[1];
    if (themes.some((theme) => theme.slug === slug)) continue;
    const label = match[2].replace(/\s+/g, ' ').trim();
    const parsed = label.match(/^(.*?)\s*\((\d+)\s*вопрос/);
    themes.push({
      slug,
      title: parsed ? parsed[1] : label,
      declaredCount: parsed ? Number(parsed[2]) : 0,
    });
  }

  const topicKeys = new Map();
  for (const theme of themes) {
    const html = await request(`${BASE}/pdd/themes/${theme.slug}/`);
    const keys = new Set();
    for (const match of html.matchAll(
      /href="(?:https:\/\/www\.drom\.ru)?\/pdd\/bilet_(\d+)\/vopros_(\d+)\/"/g,
    )) {
      const key = `${Number(match[1])}:${Number(match[2])}`;
      keys.add(key);
      if (!topicKeys.has(key)) topicKeys.set(key, []);
      const list = topicKeys.get(key);
      if (!list.includes(theme.slug)) list.push(theme.slug);
    }
    theme.keys = keys;
    console.log(`  тема ${theme.slug}: ${keys.size} вопросов`);
    await sleep(120);
  }
  return { themes, topicKeys };
}

async function main() {
  const startedAt = Date.now();
  await mkdir(DATA_DIR, { recursive: true });
  await mkdir(IMG_DIR, { recursive: true });

  console.log('Шаг 1/3: темы');
  const { themes, topicKeys } = await scrapeThemes();
  if (themes.length === 0) throw new Error('Не удалось получить список тем');

  console.log('Шаг 2/3: билеты');
  const questions = await scrapeTickets(topicKeys);
  questions.sort((a, b) => a.ticket - b.ticket || a.num - b.num);

  const seen = new Set();
  for (const question of questions) {
    if (seen.has(question.id)) throw new Error(`Дубликат вопроса: ${question.id}`);
    seen.add(question.id);
  }

  console.log('Шаг 3/3: картинки');
  const withImage = questions.filter((question) => question.sourceImage);
  await mapLimit(withImage, 6, async (question) => {
    question.image = await downloadImage(question);
  });

  const keyToId = new Map(questions.map((question) => [`${question.ticket}:${question.num}`, question.id]));
  const themesOut = themes
    .map((theme) => {
      const ids = [...theme.keys].map((key) => keyToId.get(key)).filter(Boolean);
      const lost = theme.keys.size - ids.length;
      if (lost > 0) console.warn(`  ! тема ${theme.slug}: ${lost} вопросов не найдены в билетах`);
      return {
        slug: theme.slug,
        title: theme.title,
        declaredCount: theme.declaredCount,
        questions: ids,
      };
    })
    .filter((theme) => theme.questions.length > 0);

  const problems = [];
  for (const question of questions) {
    if (question.correct < 0) problems.push(`вопрос ${question.id}: не найден верный ответ`);
    if (question.answers.length < 2) problems.push(`вопрос ${question.id}: меньше двух вариантов`);
    if (!question.text) problems.push(`вопрос ${question.id}: пустой текст`);
  }
  if (problems.length > 0) {
    console.error('Критические проблемы:\n' + problems.slice(0, 20).join('\n'));
    throw new Error(`Данные неполные: ${problems.length} проблем`);
  }

  const questionsOut = questions.map(({ sourceImage, ...question }) => question);
  await writeFile(path.join(DATA_DIR, 'questions.json'), JSON.stringify(questionsOut), 'utf8');
  await writeFile(path.join(DATA_DIR, 'themes.json'), JSON.stringify(themesOut), 'utf8');
  await writeFile(
    path.join(DATA_DIR, 'meta.json'),
    JSON.stringify(
      {
        source: `${BASE}/pdd/`,
        sourceNote:
          'Экзаменационные билеты категории «A»/«B» (40 билетов × 20 вопросов) с сайта Дром. ' +
          'Вопросы и пояснения принадлежат первоисточнику и используются в личных образовательных целях.',
        category: 'AB',
        tickets: TICKETS,
        questions: questionsOut.length,
        questionsWithImage: questionsOut.filter((question) => question.image).length,
        themes: themesOut.length,
        scrapedAt: new Date().toISOString(),
      },
      null,
      2,
    ),
    'utf8',
  );

  const missingExplanation = questionsOut.filter((question) => !question.explanation).length;
  console.log(
    JSON.stringify(
      {
        tickets: stats.pages,
        questions: questionsOut.length,
        imagesDownloaded: stats.imagesDownloaded,
        imagesSkipped: stats.imagesSkipped,
        failedImages: stats.failedImages.length,
        themes: themesOut.length,
        missingExplanation,
        seconds: Math.round((Date.now() - startedAt) / 1000),
      },
      null,
      2,
    ),
  );
  if (stats.failedImages.length > 0) {
    console.warn('Не скачались картинки:\n' + stats.failedImages.slice(0, 10).join('\n'));
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});


