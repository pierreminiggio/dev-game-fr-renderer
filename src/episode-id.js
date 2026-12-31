// The episode id typed by hand (workflow form, command line), cleaned of the usual slips.
export function episodeId(typed) {
  const id = String(typed)
    .replace(/[\u200b-\u200d\ufeff]/g, '') // invisible characters that come with copy and paste
    .replace(/[\u2010-\u2015\u2212]/g, '-') // look-alike dashes
    .trim().toLowerCase().replace(/^episodes-shorts\//, 'shorts-').replace(/^episodes\//, '').replace(/\.json$/, '');
  if (!/^[a-z0-9-]+$/.test(id)) {
    throw new Error(`Invalid episode id ${JSON.stringify(typed)}: expected a file name of episodes/ without ".json", like "10-dictionnaires"`);
  }
  return id;
}
