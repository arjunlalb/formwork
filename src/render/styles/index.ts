import { themeCss } from './theme';
import { themeToggleCss } from './theme-toggle';
import { baseCss } from './base';
import { layoutCss } from './layout';
import { typographyCss } from './typography';
import { cardsCss } from './cards';
import { inlineCss } from './inline';
import { codeCss } from './code';
import { tablesCss } from './tables';
import { graphCss } from './graph';
import { bannersCss } from './banners';
import { scenarioCss } from './scenario';
import { sourceCss } from './source';
import { guaranteesCss } from './guarantees';
import { textCss } from './text';
import { mediaCss } from './media';

/**
 * The page stylesheet: independent modules concatenated in cascade order (tokens first, print last).
 * Add a component's styles as a new module and list it here.
 */
export const CSS =
  '\n' +
  [
    themeCss,
    themeToggleCss,
    baseCss,
    layoutCss,
    typographyCss,
    cardsCss,
    inlineCss,
    codeCss,
    tablesCss,
    graphCss,
    bannersCss,
    scenarioCss,
    sourceCss,
    guaranteesCss,
    textCss,
    mediaCss,
  ].join('\n') +
  '\n';
