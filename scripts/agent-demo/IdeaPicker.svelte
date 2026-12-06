<script>
  let { session, form = session.ask } = $props();
</script>

<div data-demo-picker class="relative">
  <fieldset disabled={form.submitted} class="flex flex-col gap-2">
    <legend class="mb-2 text-sm font-semibold text-gray-900 dark:text-white">{form.prompt}</legend>
    {#each form.ideas as idea}
      <label class:cursor-pointer={!form.submitted} class="flex items-start gap-3 rounded-lg border border-gray-200 p-3 text-sm has-checked:border-primary-600 has-checked:bg-primary-50 dark:border-gray-600 dark:has-checked:bg-primary-900/30">
        <input type="checkbox" bind:checked={idea.selected} class="mt-1 h-4 w-4 shrink-0 accent-primary-700" />
        <span>
          <strong class="block text-gray-900 dark:text-white">{idea.label}</strong>
          <span class="text-gray-600 dark:text-gray-300">{idea.detail}</span>
        </span>
      </label>
    {/each}
    <button type="button" onclick={() => session.create()} disabled={!form.ideas.some(idea => idea.selected)}
      class="rounded-lg bg-primary-700 px-5 py-3 text-sm font-semibold text-white hover:bg-primary-800 disabled:opacity-50">
      {form.submit}
    </button>
  </fieldset>
  <span data-demo-cursor aria-hidden="true" hidden>
    <svg width="22" height="28" viewBox="0 0 22 28" fill="#111827" stroke="white" stroke-width="1.6" stroke-linejoin="round">
      <path d="M1 1 20 16l-8 .8 3.9 7.6-4.1 2-3.7-7.7L2 24Z" />
    </svg>
  </span>
</div>
