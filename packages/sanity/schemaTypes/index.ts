import { calendarFeed } from "./documents/calendarFeed";
import { eventCategory } from "./documents/eventCategory";
import { page } from "./documents/page";
import { post } from "./documents/post";
import { navItem, navItemChild } from "./objects/navItem";
import { localeSlug } from "./objects/localeSlug";
import { portableText } from "./objects/portableText";
import { role } from "./documents/role";
import { section } from "./documents/section";
import { siteSettings } from "./documents/siteSettings";
import { seo } from "./objects/seo";
import { simpleText } from "./objects/simpleText";
import { footerLinkGroup } from "./objects/footerLinkGroup";
import {
  accordion,
  buttonGroup,
  buttonLink,
  calendarBlock,
  contentLink,
  cta,
  mediaBlock,
  newsList,
  eventsList,
  todayBlock,
  table,
  textBox,
  textBoxes,
  youtubeVideo,
} from "./objects/portableTextBlocks";

export const schemaTypes = [
  calendarFeed,
  eventCategory,
  page,
  post,
  portableText,
  navItem,
  navItemChild,
  footerLinkGroup,
  contentLink,
  buttonLink,
  cta,
  accordion,
  mediaBlock,
  newsList,
  buttonGroup,
  todayBlock,
  calendarBlock,
  eventsList,
  table,
  textBox,
  textBoxes,
  youtubeVideo,
  localeSlug,
  role,
  section,
  siteSettings,
  seo,
  simpleText,
];
