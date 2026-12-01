export const ticketAvailabilityLabelKeys = [
  "many",
  "placeLeft",
  "placesLeft",
  "saleEnded",
  "soldOut",
] as const;

export type TicketAvailabilityLabelKey = (typeof ticketAvailabilityLabelKeys)[number];

export type TicketAvailabilityLabelLocale = "sv" | "en";

export type TicketAvailabilityLabels = Record<TicketAvailabilityLabelKey, string>;

export const TICKET_AVAILABILITY_LABEL_DEFAULTS: Record<
  TicketAvailabilityLabelLocale,
  TicketAvailabilityLabels
> = {
  sv: {
    many: "Många platser kvar",
    placeLeft: "plats kvar",
    placesLeft: "platser kvar",
    saleEnded: "Försäljningen har avslutats",
    soldOut: "Fullbokat",
  },
  en: {
    many: "Many places left",
    placeLeft: "place left",
    placesLeft: "places left",
    saleEnded: "Sales have ended",
    soldOut: "Sold out",
  },
};
