import type { StructureBuilder, StructureResolver } from "sanity/structure";
import {
  CogIcon,
  CalendarIcon,
  DocumentIcon,
  DocumentTextIcon,
  TagIcon,
  UsersIcon,
} from "@sanity/icons";

function singleton(S: StructureBuilder, type: "siteSettings", title: string) {
  return S.listItem()
    .title(title)
    .icon(CogIcon)
    .child(S.document().schemaType(type).documentId(type).title(title));
}

export const structure: StructureResolver = (S) =>
  S.list()
    .title("Malmö Klätterklubb")
    .items([
      S.documentTypeListItem("page").title("Pages").icon(DocumentIcon),
      S.documentTypeListItem("post").title("News").icon(DocumentTextIcon),
      S.documentTypeListItem("calendarFeed").title("Calendar Feeds").icon(CalendarIcon),
      S.documentTypeListItem("eventCategory").title("Event Categories").icon(TagIcon),
      S.divider(),
      S.documentTypeListItem("person").title("People").icon(UsersIcon),
      S.documentTypeListItem("section").title("Committees").icon(UsersIcon),
      S.documentTypeListItem("role").title("Roles").icon(TagIcon),
      S.divider(),
      singleton(S, "siteSettings", "Site Settings"),
    ]);
