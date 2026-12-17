import {defineField, defineType} from 'sanity';
import {sectionTypeOptions} from './section-registry';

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
      options: {list: sectionTypeOptions()},
    }),
    defineField({name: 'enabled', title: 'Enabled', type: 'boolean', initialValue: true}),
    defineField({name: 'referenceId', title: 'Reference ID', type: 'string'}),
  ],
});
