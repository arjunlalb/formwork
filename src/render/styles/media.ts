import { LIGHT } from './theme';

/** Responsive layout and print (print forces the light palette and hides chrome). */
export const mediaCss = `@media(max-width:820px){.wrap{grid-template-columns:1fr}nav{display:none}}
@media print{:root,:root[data-theme=dark],:root:not([data-theme=light]){${LIGHT}}nav,.theme{display:none}.wrap{display:block}}`;
