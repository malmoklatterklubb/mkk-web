export type HomePageDocument = Record<string, unknown> & {
  _id: string;
  _updatedAt: string;
};

export type HomePageSource = {
  _id: string;
  _updatedAt: string;
  homePage?: HomePageDocument | null;
  legacyHomePage?: HomePageDocument | null;
};

export function selectHomePage(source: HomePageSource | null | undefined) {
  return source?.homePage ?? source?.legacyHomePage;
}
