import {sectionTypes} from './sections';
import {sectionTypesV24} from './sections-v24';
import {sectionTypesV25} from './sections-v25';
import {sectionTypesV26} from './sections-v26';

/** Every pageSection variant: 19 from v2.3, 25 from v2.4, 5 from v2.5, 3 from v2.6. */
export const allSectionTypes = [...sectionTypes, ...sectionTypesV24, ...sectionTypesV25, ...sectionTypesV26];

export const allSectionTypeNames = allSectionTypes.map((type) => type.name);

export function sectionTypeOptions() {
  return allSectionTypes.map((type) => ({title: (type.title as string) ?? type.name, value: type.name}));
}
