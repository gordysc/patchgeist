// Topics in upstream notes vary by project. Tags use one shared vocabulary
// across the archive, with optional editorial overrides in each day file.
export const topics = [
  [
    'voice',
    'Voice',
    /\b(?:voice(?:s|over)?|dictat\w*|speech|microphones?|mics?|TTS|STT|read[ -]aloud|read text aloud|transcrib\w*|transcription\w*|narration|spoken|text[ -]to[ -]speech|live talk|talk (?:can|mode|conversation))\b/i,
  ],
  [
    'mobile',
    'Mobile',
    /\b(?:phones?|android|iphones?|ipads?|ios|mobile|touch(?:screen)?|tablets?|stylus|taps?|long press)\b/i,
  ],
  [
    'models',
    'Models',
    /\b(?:models?|llms?|GPT[-\d.]*|gemini|bedrock|sonnet|opus|llama|providers?|reasoning|inference)\b/i,
  ],
  [
    'agents',
    'Agents',
    /\b(?:agents?|sub-?agents?|swarm|delegat\w*|skills?|scheduled tasks?|automations?|workflows?|background tasks?)\b/i,
  ],
  [
    'editing',
    'Editing',
    /\b(?:editor|editing|undo|redo|select(?:ed|ions?)?|cursors?|clipboard|past(?:e|ing)|copy(?:ing)?|drag(?:ged|ging)?|vim|typing|autocomplete|text fields?)\b/i,
  ],
  [
    'git',
    'Git & review',
    /\b(?:git(?:hub|lab)?|pull requests?|prs?|diffs?|branches|branch|commits?|worktrees?|merge|staged|code review|repositories|repository|repos?)\b/i,
  ],
  [
    'accessibility',
    'Accessibility',
    /\b(?:accessibility|screen readers?|voiceover|high contrast|color blind|reduced motion|keyboard navigation|assistive|captions?)\b/i,
  ],
  [
    'desktop',
    'Desktop',
    /\b(?:macos|macs?|windows|linux|desktop|wayland|x11|taskbar|menu bar|system tray)\b/i,
  ],
  [
    'performance',
    'Performance',
    /\b(?:startup|performance|latency|memory|faster|responsive|gpu|cpu|battery|slow\w*|disk space|less data)\b/i,
  ],
  ['terminal', 'Terminal', /\b(?:tui|terminal\w*|cli|powershell|zsh|bash|shells?|command[ -]line)\b/i],
  ['search', 'Search', /\b(?:search\w*|filter\w*|look ?up|finds?|fuzzy matching)\b/i],
  [
    'files',
    'Files',
    /\b(?:files?|folders?|documents?|attachments?|uploads?|downloads?|directories|directory|pdfs?|epub|paths?)\b/i,
  ],
  [
    'chat',
    'Chat',
    /\b(?:chats?|sessions?|threads?|conversations?|replies|messages?|composer|chatting|prompts?|transcripts?)\b/i,
  ],
  [
    'media',
    'Media',
    /\b(?:audio|video|images?|photos?|screenshots?|media|camera|screen shar\w*|recordings?|playback|animation\w*)\b/i,
  ],
  ['mcp', 'MCP', /\bmcp\b|model context protocol/i],
  ['plugins', 'Plugins', /\b(?:plug-?ins?|extensions?|add-ons?)\b/i],
  [
    'privacy',
    'Privacy & access',
    /\b(?:permissions?|privacy|access control|secrets?|authentication|sign[ -]?in|log[ -]?in|sandbox\w*|passwords?|credentials?|approval\w*|policies)\b/i,
  ],
  [
    'shortcuts',
    'Shortcuts',
    /\b(?:keys?|keyboards?|shortcuts?|keybindings?|hotkeys?|cmd|ctrl|alt|shift|bindings?)\b/i,
  ],
  ['settings', 'Settings', /\b(?:settings?|config\w*|preferences?|options?|customiz\w*|themes?|fonts?)\b/i],
  ['cloud', 'Cloud', /\b(?:cloud|remote|ssh|sync\w*|offline|connected devices?)\b/i],
  [
    'interface',
    'Interface',
    /\b(?:interface|UI|dialogs?|pop-ups?|panels?|sidebar|title bar|toolbars?|icons?|menus?|buttons?|layouts?|scroll\w*|windows?|widgets?|tooltips?|grids?|navigation|screens?|zoom)\b/i,
  ],
  [
    'workspace',
    'Workspaces',
    /\b(?:workspaces?|projects?|teams?|members?|collabora\w*|invit\w*|environments?)\b/i,
  ],
  [
    'usage',
    'Usage & billing',
    /\b(?:plans?|quotas?|usage|subscriptions?|billing|charg(?:e|ed|ing)|credits?|rate limits?|pricing|spending|budgets?|costs?)\b/i,
  ],
  [
    'notifications',
    'Notifications',
    /\b(?:notifications?|alerts?|reminders?|badges?|notify|notifi(?:es|ed)|notices?|push messages?)\b/i,
  ],
  [
    'languages',
    'Languages',
    /\b(?:language(?! servers?)s?|translat\w*|locali[sz]ation|locale|right[ -]to[ -]left|english|german|japanese|french|spanish)\b/i,
  ],
  [
    'api',
    'API & SDK',
    /\b(?:apis?|sdks?|libraries|library|developers?|endpoints?|clients?|protocol|webhooks?)\b/i,
  ],
] as const;
export const labels: Record<string, string> = Object.fromEntries(topics.map(([id, label]) => [id, label]));
export const knownTag = (key: string) => Object.hasOwn(labels, key);
export function tagsFor(item: { text: string; tags?: string[] }): string[] {
  return item.tags ?? topics.filter(([, , pattern]) => pattern.test(item.text)).map(([id]) => id);
}
