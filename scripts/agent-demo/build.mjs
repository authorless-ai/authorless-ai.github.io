// Refresh the shipped pop-over after an app UI change, using the Authorless checkout's build tools.
// Run: node scripts/agent-demo/build.mjs [path-to-authorless]
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, symlinkSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(process.argv[2] || path.join(here, '../../../authorless'));
const frontend = path.join(app, 'js');
const output = path.resolve(here, '../../themes/my-saas/assets/agent-demo');
const modules = path.join(frontend, 'node_modules');
const { build } = await import(pathToFileURL(path.join(modules, 'vite/dist/node/index.js')));
const { svelte } = await import(pathToFileURL(path.join(modules, '@sveltejs/vite-plugin-svelte/src/index.js')));
const work = mkdtempSync(path.join(tmpdir(), 'bazam-popover-'));
try {
  symlinkSync(modules, path.join(work, 'node_modules'));
  const entry = path.join(work, 'entry.svelte.js');
  writeFileSync(entry, readFileSync(path.join(here, 'entry.svelte.js')));
  const picker = path.join(work, 'IdeaPicker.svelte');
  writeFileSync(picker, readFileSync(path.join(here, 'IdeaPicker.svelte')));
  // The app renders active forms below its history. The demo keeps its picker
  // in the message loop so submitting it doesn't unmount the checkboxes.
  const agentView = path.join(frontend, 'svelte/agent-box/App.svelte');
  const historyPicker = {
    markup({ filename, content }) {
      if (filename !== agentView) return;
      const userBranch = "{#if message.kind === 'user'}";
      if (!content.includes(userBranch)) throw new Error('Agent message template changed');
      return { code: content.replace(userBranch, [
        "{#if message.kind === 'idea-picker'}",
        '  <AskForm session={box} form={message} />',
        "{:else if message.kind === 'user'}",
      ].join('\n')) };
    },
  };
  const result = await build({
    root:work, configFile:false, plugins:[svelte({ preprocess: historyPicker })],
    resolve:{ alias:{
      '@authorless':path.join(frontend, 'svelte'),
      '../create/components/AskForm.svelte':picker,
    }, dedupe:['svelte'] },
    build:{write:false, rollupOptions:{input:entry,output:{format:'iife'}}},
  });
  writeFileSync(path.join(output, 'popover.js'), result.output.find(asset => asset.type === 'chunk').code);
  const theme = path.join(app, 'theme/static_src');
  const appCss = readFileSync(path.join(theme, 'src/styles.css'), 'utf8');
  const themeTokens = appCss.match(/@theme\s*\{[^}]+\}/)[0];
  const cssModules = path.join(theme, 'node_modules');
  const css = [
    '@import "' + cssModules + '/tailwindcss/index.css" source(none);',
    '@plugin "' + cssModules + '/flowbite-typography";',
    '@custom-variant dark (&:is(.dark *));', themeTokens,
    '@source "' + frontend + '/svelte/agent-box/App.svelte";',
    '@source "' + frontend + '/svelte/create/components/SourceControls.svelte";',
    '@source "' + picker + '";',
  ].join('\n');
  const input = path.join(work, 'input.css');
  writeFileSync(input, css);
  execFileSync(path.join(cssModules, '.bin/tailwindcss'), ['-i',input,'-o',path.join(output,'popover.css'),'--minify'], {cwd:work,stdio:'inherit'});
} finally {
  rmSync(work, {recursive:true,force:true});
}
