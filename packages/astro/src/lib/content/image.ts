import { createImageUrlBuilder, isImageWithAsset, type SanityImageLike } from "@sanity/image-url";
import { sanityClient } from "sanity:client";

const imageBuilder = createImageUrlBuilder(sanityClient);

export function sanityImageUrl(value: unknown, width: number) {
  const image = value as SanityImageLike | null | undefined;
  if (!isImageWithAsset(image)) return undefined;

  return imageBuilder.image(image).width(width).auto("format").url();
}

export function sanityImageAlt(value: unknown) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;

  const image = value as Record<string, unknown>;
  return typeof image.alt === "string" ? image.alt : undefined;
}
