import {defineField, defineType} from 'sanity';
import {LANGUAGES, validateLocalizedValue} from '../lib/validation';

function localizedFields(type: 'string' | 'text') {
  return LANGUAGES.map(({id, title}) =>
    defineField({
      name: id,
      title: `${title} (${id})`,
      type,
      rows: type === 'text' ? 3 : undefined,
    }),
  );
}

export const localizedString = defineType({
  name: 'localizedString',
  title: 'Localized string / 本地化字符串',
  type: 'object',
  fields: localizedFields('string'),
  options: {collapsible: true, collapsed: false},
});

export const localizedText = defineType({
  name: 'localizedText',
  title: 'Localized text / 本地化文本',
  type: 'object',
  fields: localizedFields('text'),
  options: {collapsible: true, collapsed: false},
});

export const localizedStringRequired = defineType({
  name: 'localizedStringRequired',
  title: 'Localized string (all languages required)',
  type: 'object',
  fields: localizedFields('string'),
  validation: (rule) => rule.custom((value) => validateLocalizedValue(value, true)),
  options: {collapsible: true, collapsed: false},
});

export const localizedTextRequired = defineType({
  name: 'localizedTextRequired',
  title: 'Localized text (all languages required)',
  type: 'object',
  fields: localizedFields('text'),
  validation: (rule) => rule.custom((value) => validateLocalizedValue(value, true)),
  options: {collapsible: true, collapsed: false},
});
