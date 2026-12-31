// The YouTube texts of an episode. Order matters: the first lines are what search results and the folded description show.
import { chapterMarkers } from './episode.js';

export const DEFAULT_CTA = 'Abonnez-vous pour plus de tutoriels !';
const MAX_DESCRIPTION = 5000;
const MAX_TITLE = 100;
const MAX_HASHTAGS = 5; // YouTube ignores all of them beyond 15; a few precise ones are enough

const isText = (v) => typeof v === 'string' && v.trim() !== '';
const isList = (v) => Array.isArray(v) && v.length > 0 && v.every(isText);

export function seoErrors({ seo }) {
  const errors = [];
  if (!isText(seo?.summary)) errors.push('seo.summary is required');
  if (!isList(seo?.points)) errors.push('seo.points must list what the viewer learns');
  if (!isList(seo?.hashtags) || seo.hashtags.length > MAX_HASHTAGS || !seo.hashtags.every((h) => /^[\p{L}\p{N}_]+$/u.test(h))) {
    errors.push(`seo.hashtags must be 1 to ${MAX_HASHTAGS} single words, without #`);
  }
  return errors;
}

export function titleText({ title }) {
  if (title.length > MAX_TITLE || /[<>]/.test(title)) throw new Error(`The title must be at most ${MAX_TITLE} characters, without < or >`);
  return title;
}

export function descriptionText(episode, { cta = '' } = {}) {
  const errors = seoErrors(episode);
  if (errors.length) throw new Error(errors.join(', '));
  const { summary, points, hashtags } = episode.seo;
  const text = [
    cta.replace(/\s+/g, ' ').trim() || DEFAULT_CTA, '',
    summary, '',
    'Dans ce tutoriel, tu vas apprendre à :', ...points.map((p) => `✅ ${p}`), '',
    ...(episode.short ? [] : ['⏱️ Chapitres', chapterMarkers(episode), '']), // YouTube shows no chapters on a Short
    hashtags.map((h) => `#${h}`).join(' '),
  ].join('\n');
  if (/[<>]/.test(text)) throw new Error('A YouTube description cannot contain < or >');
  if (text.length > MAX_DESCRIPTION) throw new Error(`A YouTube description has at most ${MAX_DESCRIPTION} characters`);
  return text;
}
