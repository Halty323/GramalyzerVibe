/**
 * Cleans what a model sends back before anyone sees it: thinking that some models (Qwen, DeepSeek) write into the
 * answer, Markdown that Telegram would show as stars and hashes, a "Here's your post:" preface, and quotes around the
 * whole text. Same as tidy() in Gramalyzer Studio (desktop/src/prompts.rs); keep the two in step. Safe on a half-streamed
 * answer: an unfinished thinking block hides what follows until it closes.
 */
export function tidy(answer: string): string {
  let s = answer.replace(/<think>[\s\S]*?<\/think>/g, '');
  const open = s.indexOf('<think>');
  if (open >= 0) s = s.slice(0, open);
  // "Sure! Here's the rewritten post:" and the like; "Here are 3 things we fixed:" is a post and stays.
  const lines = s.trimStart().split('\n');
  const first = lines[0].trim().toLowerCase();
  if (lines.length > 1 && /^(here|sure|okay|ok,|certainly|of course)/.test(first) && first.includes('here') && /post|caption|draft|version|rewrite|translation|text/.test(first) && first.endsWith(':') && Array.from(first).length <= 80) s = lines.slice(1).join('\n');
  s = s
    .replace(/\*\*(?=\S)([^*\n]+?)\*\*/g, '$1')
    .replace(/__(?=\S)([^_\n]+?)__/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/g, '$1 $2');
  s = s.trim();
  const quotes: [string, string][] = [['"', '"'], ['“', '”'], ['«', '»']];
  for (const [l, r] of quotes) {
    const inner = s.slice(l.length, -r.length);
    if (s.length > 2 && s.startsWith(l) && s.endsWith(r) && !inner.includes(l) && !inner.includes(r)) {s = inner.trim(); break;}
  }
  return s;
}
