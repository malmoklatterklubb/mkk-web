import { homePage } from "./documents/homePage";
import { calendarFeed } from "./documents/calendarFeed";
import { page } from "./documents/page";
import { post } from "./documents/post";
import { navItem, navItemChild } from "./objects/navItem";
import { localeSlug } from "./objects/localeSlug";
import { portableText } from "./objects/portableText";
import { person } from "./documents/person";
import { role } from "./documents/role";
import { section } from "./documents/section";
import { siteSettings } from "./documents/siteSettings";
import { seo } from "./objects/seo";
import { footerLinkGroup } from "./objects/footerLinkGroup";
import {
  buttonGroup,
  buttonLink,
  calendarBlock,
  contentLink,
  cta,
  mediaBlock,
  newsList,
  todayBlock,
  table,
} from "./objects/portableTextBlocks";

export const schemaTypes = [
  homePage,
  calendarFeed,
  page,
  post,
  portableText,
  navItem,
  navItemChild,
  footerLinkGroup,
  contentLink,
  buttonLink,
  cta,
  mediaBlock,
  newsList,
  buttonGroup,
  todayBlock,
  calendarBlock,
  table,
  localeSlug,
  person,
  role,
  section,
  siteSettings,
  seo,
];
