import {defineField, defineType} from 'sanity';
import {sectionTypes} from './sections';

/**
 * Generic section wrapper kept alongside the concrete block types so the
 * schema set matches the 10-type map in the v2.3 spec. Pages use the concrete
 * block types directly in `sections`.
 */
export const pageSection = defineType({
  name: 'pageSection',
  title: 'Page section (generic wrapper)',
  type: 'object',
  fields: [
    defineField({
      name: 'sectionType',
      title: 'Section type',
      type: 'string',
      options: {list: sectionTypes.map((type) => ({title: type.title ?? type.name, value: type.name}))},
    }),
    defineField({name: 'enabled', title: 'Enabled', type: 'boolean', initialValue: true}),
    defineField({name: 'referenceId', title: 'Reference ID', type: 'string'}),
  ],
});
