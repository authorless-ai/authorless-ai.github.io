// Play a local conversation through the app's pop-over.
import { mount, tick } from 'svelte';
import App from '@authorless/agent-box/App.svelte';

const story = JSON.parse(document.getElementById('demo-script').textContent);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let timer;
let autoplay;
let picked = [];
let followReply = true;

const box = $state({
  config: { title: story.page_title },
  open: false, busy: false, draft: '', messages: [], suggestions: [],
  sources: [], sourceTabs: [], status: '', question: null, ask: null,
  canSend: false,
  persist() {},
  toggle() {
    if (!this.messages.length) return play();
    this.open = !this.open;
    if (this.open) configureComposer();
  },
  newChat: play,
  stop() {
    clearTimeout(timer);
    this.busy = false;
    this.suggestions = [story.replay];
  },
  removeSource(key) {
    this.sources = this.sources.filter(source => source.key !== key);
  },
  send(choice) {
    if (choice === story.replay) return play();
    const channel = story.channels.find(item => item.name === choice);
    if (channel) {
      followReply = true;
      this.messages.push({ kind: 'user', text: channel.request });
      showDrafts(channel);
    }
  },
  create() {
    if (!this.ask) return;
    picked = this.ask.ideas.flatMap((idea, i) => idea.selected ? [i] : []);
    if (!picked.length) return;
    this.ask.submitted = true;
    this.ask = null;
    this.busy = true;
    this.status = story.writing;
    followReply = true;
    revealLatestReply();
    schedule(800, () => {
      this.busy = false;
      showDrafts(story.channels[0]);
      this.suggestions = [...story.channels.map(channel => channel.name), story.replay];
    });
  },
});

function schedule(ms, action) {
  clearTimeout(timer);
  timer = setTimeout(action, reducedMotion.matches ? 0 : ms);
}

async function offerIdeas() {
  box.busy = false;
  box.ask = {
    kind: 'idea-picker', submitted: false, prompt: story.choose_ideas, submit: story.write_these,
    ideas: story.suggestions.map(idea => ({ ...idea, selected: false })),
  };
  box.messages.push(box.ask);
  await tick();
  const picker = document.querySelector('[data-demo-picker]');
  if (!picker) return;
  const pane = picker.closest('[aria-live]').parentElement;
  // The pop-over follows the bottom of new messages. Start this turn at the
  // question, with a little of the preceding exchange visible above it.
  const question = picker.querySelector('legend').getBoundingClientRect();
  pane.scrollBy({ top: question.top - pane.getBoundingClientRect().top - 40, behavior: 'instant' });
  if (autoplay) schedule(2600, () => demonstrateSelection(0));
}

function demonstrateSelection(index) {
  const picker = document.querySelector('[data-demo-picker]');
  if (!picker || !autoplay) return;
  const choices = [...picker.querySelectorAll('input[type="checkbox"]')].slice(0, 2);
  const target = choices[index] ?? picker.querySelector('button');
  const cursor = picker.querySelector('[data-demo-cursor]');
  const bounds = picker.getBoundingClientRect();
  const rect = target.getBoundingClientRect();
  const x = rect.left - bounds.left + rect.width / 2;
  const y = rect.top - bounds.top + rect.height / 2;

  // Move only the conversation's scrollbar, even when the iframe is partly visible.
  const pane = picker.closest('[aria-live]').parentElement;
  const viewport = pane.getBoundingClientRect();
  const row = (target.closest('label') ?? target).getBoundingClientRect();
  const distance = row.top < viewport.top ? row.top - viewport.top - 8
    : Math.max(0, row.bottom - viewport.bottom + 8);
  pane.scrollBy({ top: distance, behavior: 'smooth' });

  if (cursor.hidden) {
    cursor.style.transform = `translate(${x + 54}px, ${y + 28}px)`;
    cursor.hidden = false;
    cursor.getBoundingClientRect(); // Establish the starting position for the first glide.
  }
  cursor.classList.remove('clicking');
  cursor.style.transform = `translate(${x}px, ${y}px)`;
  schedule(750, () => {
    cursor.classList.add('clicking');
    target.click();
    if (index < choices.length) schedule(750, () => demonstrateSelection(index + 1));
  });
}

function showDrafts(channel) {
  const posts = picked.map((index, i) =>
    '**' + channel.format.replace('{n}', String(i + 1)) + '**\n\n' + channel.drafts[index]);
  const heading = story.result.replace('{channel}', channel.name);
  box.messages.push({ kind: 'agent', text: [heading, ...posts].join('\n\n') });
  revealLatestReply();
}

async function revealLatestReply() {
  await tick();
  const history = document.querySelector('#agent-box-root [aria-live="polite"]');
  if (!history?.lastElementChild || !followReply) return;
  const pane = history.parentElement;
  const top = history.lastElementChild.getBoundingClientRect().top - pane.getBoundingClientRect().top - 12;
  pane.scrollBy({ top, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
}

async function configureComposer() {
  await tick();
  const input = document.getElementById('agent-box-prompt');
  if (input) {
    input.readOnly = true;
    input.placeholder = story.placeholder;
  }
}

function play() {
  clearTimeout(timer);
  autoplay = !reducedMotion.matches;
  picked = [];
  Object.assign(box, { open: true, busy: true, question: null, ask: null,
    messages: [{ kind: 'agent', text: story.opening }],
    suggestions: [], sources: [], status: story.uploading });
  configureComposer();
  schedule(1000, () => {
    box.sources = [{ key: 1, title: story.source, kind: story.source_kind, status: 'ready', saved: true }];
    box.messages.push({ kind: 'user', text: story.attachment_message, sources: [story.source] });
    box.status = story.reading;
    schedule(850, offerIdeas);
  });
}

mount(App, { target: document.getElementById('agent-box-root'), props: { box } });

// A visitor can take over before the next scripted tick or submission.
function takeOver() {
  autoplay = false;
  followReply = false;
  if (box.ask) clearTimeout(timer);
  const cursor = document.querySelector('[data-demo-cursor]');
  if (cursor) cursor.hidden = true;
}
document.addEventListener('pointerdown', takeOver, true);
document.addEventListener('keydown', takeOver, true);
document.addEventListener('wheel', takeOver, { passive: true });
reducedMotion.addEventListener('change', event => { if (event.matches) takeOver(); });

const onScreen = new IntersectionObserver(entries => {
  if (entries.some(entry => entry.isIntersecting)) {
    onScreen.disconnect();
    if (!box.open) play();
  }
}, { threshold: 0.25 });
onScreen.observe(document.body);
