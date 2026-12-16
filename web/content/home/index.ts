import {html as en} from './en';
import {html as ru} from './ru';
import {html as ar} from './ar';

export const homeHtml = {en, ru, ar} as const;
export type HomeLocale = keyof typeof homeHtml;
