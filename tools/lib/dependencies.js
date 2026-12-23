const DependencyResolver = require('dependency-resolver');

/**
 * Reorders languages, moving dependencies above the languages
 * that depend on them.
 *
 * @param {array<Language>} languages list of languages to be reordered
 * @returns {array<Language>} ordered list of languages
 */
const reorderDependencies = (languages) => {
  const resolver = new DependencyResolver();
  for (const lang of languages) {
    resolver.add(lang.name);
    for (const required of lang.requires) {
      resolver.setDependency(lang.name, required);
    }
  }
  return resolver.sort().map((name) =>
    languages.find((l) => l.name === name)
  );
};

/**
 * Filters languages by group (common, etc)
 *
 * Groups are currently defined inside each language file with `Category`
 *
 * @param {array<Language>} languages full list of languages
 * @returns {array<Language>} filtered list
 */
const languagesByGroup = (languages, groupIdentifier) => {
  const groupName = groupIdentifier.replace(":", "");
  return languages.filter((el) => el.categories.includes(groupName));
};
// :common is a group identifier, "common" is the group name
const isGroup = (id) => id[0] === ":";


/**
 * Filters languages by a list of languages or categories
 *
 * This also resolves any requires and dependency ordering issues.
 * The returned list can be registered sequentially and should "just work".
 * If multiple languages have the same name, the last one wins.
 * This gives priority to third-party packages so they can override built-in languages.
 *
 * @param {array<Lanuage>} allLanguages - full list of languages
 * @param {array<name|group_name>} includes - which languages or groups to include
 *   example: ":common elixir ruby"
 * @returns {array<Language>} filtered list if languages
 */
const filter = (allLanguages, includes) => {
  const byName = new Map(allLanguages.map(language => [language.name, language]));
  if (!includes || includes.length === 0) { return reorderDependencies([...byName.values()]); }
  const selected = new Map();
  const groupOrder = [...allLanguages].reverse();
  for (const item of includes) {
    if (isGroup(item)) {
      // Select category members by name, then use the overriding grammar.
      for (const language of languagesByGroup(groupOrder, item)) {
        selected.set(language.name, byName.get(language.name));
      }
    } else {
      const languageName = item;
      const found = byName.get(languageName);
      if (found) { selected.set(languageName, found); } else {
        console.error(`[ERROR] Language '${languageName}' could not be found.`);
        process.exit(1);
      }
    }
  }

  // resolve requires
  for (const lang of selected.values()) {
    lang.requires.forEach(needed => {
      if (!selected.has(needed)) {
        console.info(`[INFO] Adding ${needed}... ${lang.name} requires ${needed}.`);
        selected.set(needed, byName.get(needed));
      }
    });
  }

  // make sure our dependencies are in the correct order
  return reorderDependencies([...selected.values()]);
};

module.exports = { reorderDependencies, filter };
