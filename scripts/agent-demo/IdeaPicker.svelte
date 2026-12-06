<script>
  let { session, form = session.ask } = $props();
</script>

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
