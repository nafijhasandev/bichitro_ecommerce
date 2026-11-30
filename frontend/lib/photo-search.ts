import { load, type MobileNet } from "@tensorflow-models/mobilenet";
import * as tf from "@tensorflow/tfjs-core";
import "@tensorflow/tfjs-backend-cpu";
import "@tensorflow/tfjs-backend-webgl";
import { fetchJson, type Product } from "./api";

const MODEL_URL = "https://storage.googleapis.com/tfjs-models/savedmodel/mobilenet_v2_1.0_224/model.json";
const INPUT_SIZE = 224;
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const referenceCache = new Map<string, Promise<Float32Array>>();
let modelPromise: Promise<MobileNet> | undefined;

function loadModel() {
  modelPromise ??= (async () => {
    const webgl = await tf.setBackend("webgl").catch(() => false);
    if (!webgl) await tf.setBackend("cpu");
    return load({
      version: 2,
      modelUrl: tf.io.http(MODEL_URL, {
        requestInit: { signal: AbortSignal.timeout(45_000) },
      }),
      inputRange: [0, 1],
    });
  })().catch((error) => {
    modelPromise = undefined;
    throw error;
  });
  return modelPromise;
}

async function decodePhoto(blob: Blob) {
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode().catch(() => {
      throw new Error("This photo could not be opened. Try another JPG, PNG, or WebP.");
    });
    const { naturalWidth: width, naturalHeight: height } = image;
    if (!width || !height || width * height > 40_000_000) {
      throw new Error("Please use an image under 40 megapixels.");
    }
    const imageCanvas = document.createElement("canvas");
    imageCanvas.width = INPUT_SIZE;
    imageCanvas.height = INPUT_SIZE;
    const context = imageCanvas.getContext("2d");
    if (!context) throw new Error("This browser cannot open images for search.");
    const scale = INPUT_SIZE / Math.max(width, height);
    const size = { width: width * scale, height: height * scale };
    context.fillStyle = "#e9e7e3";
    context.fillRect(0, 0, INPUT_SIZE, INPUT_SIZE);
    context.drawImage(image, (INPUT_SIZE - size.width) / 2, (INPUT_SIZE - size.height) / 2, size.width, size.height);
    return imageCanvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function embed(model: MobileNet, canvas: HTMLCanvasElement) {
  const tensor = model.infer(canvas, true);
  try {
    const values = await tensor.data();
    const magnitude = Math.hypot(...values) || 1;
    return Float32Array.from(values, (value) => value / magnitude);
  } finally {
    tensor.dispose();
  }
}

function getReference(model: MobileNet, imageUrl: string) {
  const cached = referenceCache.get(imageUrl);
  if (cached) return cached;
  const pending = (async () => {
    const url = new URL(imageUrl, window.location.origin);
    if (url.hostname === "images.unsplash.com") url.searchParams.set("w", "320");
    const response = await fetch(url, {
      mode: "cors",
      credentials: "omit",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error("A catalog photo could not be loaded.");
    return embed(model, await decodePhoto(await response.blob()));
  })().catch((error) => {
    referenceCache.delete(imageUrl);
    throw error;
  });
  if (referenceCache.size >= 120) {
    const oldest = referenceCache.keys().next().value;
    if (oldest) referenceCache.delete(oldest);
  }
  referenceCache.set(imageUrl, pending);
  return pending;
}

export async function findPhotoMatches(file: File, signal: AbortSignal, onProgress: (message: string) => void) {
  if (!(allowedTypes.has(file.type) || (!file.type && /\.(jpe?g|png|webp)$/i.test(file.name)))) {
    throw new Error("Choose a JPG, PNG, or WebP photo.");
  }
  if (file.size > 10 * 1024 * 1024) throw new Error("Choose a photo under 10 MB.");

  const photo = await decodePhoto(file);
  signal.throwIfAborted();
  onProgress("Preparing image search…");
  const [model, products] = await Promise.all([
    loadModel().catch(() => { throw new Error("Image search could not start. Please try again."); }),
    fetchJson<Product[]>("/products", { signal }),
  ]);
  signal.throwIfAborted();
  if (products.length === 0) return [];
  const query = await embed(model, photo);

  onProgress("Comparing your photo with the catalog…");
  const ranked: { id: number; score: number }[] = [];
  for (let start = 0; start < products.length; start += 4) {
    signal.throwIfAborted();
    const batch = await Promise.allSettled(products.slice(start, start + 4).map(async (product) => {
      const reference = await getReference(model, product.image_url);
      const score = query.reduce((total, value, index) => total + value * reference[index], 0);
      return { id: product.id, score };
    }));
    for (const result of batch) {
      if (result.status === "fulfilled") ranked.push(result.value);
    }
  }
  signal.throwIfAborted();
  if (!ranked.length) throw new Error("Catalog photos are unavailable for image search. Try a text search.");
  ranked.sort((a, b) => b.score - a.score);
  const cutoff = Math.max(0.4, ranked[0].score - 0.18);
  return ranked.filter(({ score }) => score >= cutoff).map(({ id }) => id);
}
