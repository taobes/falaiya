import {sectionTypes} from './sections';
import {sectionTypesV24} from './sections-v24';

/** Every pageSection variant: 19 from v2.3 plus 25 from v2.4. */
export const allSectionTypes = [...sectionTypes, ...sectionTypesV24];

export const allSectionTypeNames = allSectionTypes.map((type) => type.name);

export function sectionTypeOptions() {
  return allSectionTypes.map((type) => ({title: (type.title as string) ?? type.name, value: type.name}));
}
