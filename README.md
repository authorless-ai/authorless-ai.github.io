# Bazam website

## Updating the homepage agent demo

**Copy and layout.** Edit the conversation, checkbox labels, and sample posts in the `agentDemo` section of `content/en/_index.md`. These edits and changes to the Hugo templates ship with a normal push to `master`. GitHub Pages reuses the existing demo bundle.

**Behaviour and styling.** Run `just upload-agent-demo` once when you’re ready to ship changes to the demo’s compiled JavaScript or CSS. Examples include changing how the checkboxes work, changing the scripted interaction, or updating the pop-over UI or theme used from the sibling `../authorless` checkout. You can preview any number of edits locally before uploading.

The command rebuilds the bundle, uploads changed assets to the `agent-demo-assets` GitHub release, and updates `scripts/agent-demo/assets.sha256`. Commit the updated checksum file with your demo changes. On deployment, Pages uses that file to fetch the matching JavaScript and CSS.
