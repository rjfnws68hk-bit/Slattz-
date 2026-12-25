export async function fileToPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 480 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not read that photo");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.72, 0.6, 0.48]) {
    const photo = canvas.toDataURL("image/jpeg", quality);
    if (photo.length <= 120_000) return photo;
  }
  throw new Error("Photo is too large. Try a smaller picture.");
}

export function photoSrc(photo: string | undefined): string {
  return photo && photo.length > 0 ? photo : "/avatars/teen-viewer.svg";
}
