// Play a local conversation through the app's pop-over.
import { mount, tick } from 'svelte';
import App from '@authorless/agent-box/App.svelte';

const story = JSON.parse(document.getElementById('demo-script').textContent);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let timer;
let autoplay;
let picked = [];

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

function offerIdeas() {
  box.busy = false;
  box.ask = {
    kind: 'idea-picker', submitted: false, prompt: story.choose_ideas, submit: story.write_these,
    ideas: story.suggestions.map(idea => ({ ...idea, selected: false })),
  };
  box.messages.push(box.ask);
  if (autoplay) demonstrateSelection(0);
}

function demonstrateSelection(index) {
  schedule(1400, () => {
    if (index === Math.min(2, box.ask.ideas.length)) {
      box.create();
      return;
    }
    box.ask.ideas[index].selected = true;
    demonstrateSelection(index + 1);
  });
}

function showDrafts(channel) {
  const posts = picked.map((index, i) =>
    '**' + channel.format.replace('{n}', String(i + 1)) + '**\n\n' + channel.drafts[index]);
  const heading = story.result.replace('{channel}', channel.name);
  box.messages.push({ kind: 'agent', text: [heading, ...posts].join('\n\n') });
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
  if (box.ask) clearTimeout(timer);
}
document.addEventListener('pointerdown', takeOver, true);
document.addEventListener('keydown', takeOver, true);

const onScreen = new IntersectionObserver(entries => {
  if (entries.some(entry => entry.isIntersecting)) {
    onScreen.disconnect();
    if (!box.open) play();
  }
}, { threshold: 0.25 });
onScreen.observe(document.body);
