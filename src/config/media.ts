export const mediaConfig = {
  product: {
    width: 800,
    height: 800,
    maxUploadSize: 5 * 1024 * 1024,
    maxGalleryImages: 4,
    quality: 85,
    allowedTypes: [
      "image/jpeg",
      "image/png",
      "image/webp",
    ],
  },
} as const;