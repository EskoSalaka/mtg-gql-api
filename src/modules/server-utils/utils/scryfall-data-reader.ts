import { createReadStream } from 'fs';
import { createInterface } from 'readline';
import { pipeline, Readable } from 'stream';
import { createGunzip } from 'zlib';

/**
 * Reads Scryfall data from a local file, yielding one item at a time so large files never have
 * to fit in memory at once. The format is chosen by the file extension:
 * - `.jsonl`: JSON Lines, one object per line (the format of Scryfall's bulk data files)
 * - `.json`: a JSON array, or a Scryfall list object (`{ "object": "list", "data": [...] }`)
 *   as returned by API endpoints such as /sets. This is parsed whole, so use it for small files.
 *
 * Either can be gzipped, with `.gz` appended to the extension (e.g. `default-cards.jsonl.gz`).
 * The file is only opened once iteration starts.
 */
export async function* readScryfallFileItems(path: string): AsyncGenerator<any, void, undefined> {
  // Check the format before opening the file, so an unsupported file never leaves a stream open.
  const format = getFormat(path, path);
  yield* parseStream(createReadStream(path), path, format);
}

/**
 * Reads Scryfall data from a stream, such as a download, yielding one item at a time. `name` is
 * the file name or URL the data came from: its extension picks the format, as described for
 * readScryfallFileItems. Scryfall's bulk data URLs end in `.jsonl.gz`.
 */
export async function* readScryfallStream(
  input: Readable,
  name: string,
): AsyncGenerator<any, void, undefined> {
  const path = /^https?:\/\//.test(name) ? new URL(name).pathname : name;
  let format: Format;
  try {
    format = getFormat(path, name);
  } catch (error) {
    input.destroy();
    throw error;
  }
  yield* parseStream(input, name, format);
}

/** Reads a whole Scryfall data file into an array. See readScryfallFileItems for the formats. */
export async function readScryfallFile(path: string): Promise<any[]> {
  const items = [];
  for await (const item of readScryfallFileItems(path)) {
    items.push(item);
  }
  return items;
}

interface Format {
  gzipped: boolean;
  parse: (stream: Readable, source: string) => AsyncGenerator<any, void, undefined>;
}

/** Picks the format from a file name or URL path, see readScryfallFileItems. */
function getFormat(path: string, source: string): Format {
  const gzipped = path.endsWith('.gz');
  const name = gzipped ? path.slice(0, -'.gz'.length) : path;
  const parse = name.endsWith('.jsonl')
    ? parseJsonLines
    : name.endsWith('.json')
      ? parseJson
      : null;

  if (!parse) {
    throw new Error(
      `Unsupported file type: ${source}. Expected .json or .jsonl, optionally followed by .gz.`,
    );
  }
  return { gzipped, parse };
}

/** Unzips the stream if needed and parses it, closing it once done or if iteration stops early. */
async function* parseStream(
  input: Readable,
  source: string,
  { gzipped, parse }: Format,
): AsyncGenerator<any, void, undefined> {
  // pipeline (unlike .pipe) passes input errors, such as ENOENT or a dropped connection, on to the
  // gunzip stream, so they reject the parse below instead of crashing the process. The parse
  // reports them, hence the no-op callback.
  const stream: Readable = gzipped ? pipeline(input, createGunzip(), () => {}) : input;
  try {
    yield* parse(stream, source);
  } finally {
    // When the consumer stops early, e.g. on invalid data, this closes the file or connection
    // instead of leaving it open. After a full read it does nothing.
    stream.destroy();
    input.destroy();
  }
}

/** Groups items into arrays of up to `size` items. */
export async function* inBatches<T>(
  items: AsyncIterable<T> | Iterable<T>,
  size: number,
): AsyncGenerator<T[], void, undefined> {
  let batch: T[] = [];
  for await (const item of items) {
    batch.push(item);
    if (batch.length >= size) {
      yield batch;
      batch = [];
    }
  }
  if (batch.length > 0) {
    yield batch;
  }
}

/** Parses a JSON Lines stream, yielding one item per non-blank line. */
export async function* parseJsonLines(
  stream: Readable,
  source: string,
): AsyncGenerator<any, void, undefined> {
  let lineNumber = 0;

  for await (const line of createInterface({ input: stream, crlfDelay: Infinity })) {
    lineNumber++;
    if (!line.trim()) {
      continue;
    }
    let item;
    try {
      item = JSON.parse(line);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(`Invalid JSON on line ${lineNumber} of ${source}: ${reason}`);
    }
    yield item;
  }
}

/** Parses a JSON stream holding an array or a Scryfall list object, yielding its items. */
export async function* parseJson(
  stream: Readable,
  source: string,
): AsyncGenerator<any, void, undefined> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(chunk);
  }

  const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (Array.isArray(parsed)) {
    yield* parsed;
  } else if (Array.isArray(parsed?.data)) {
    yield* parsed.data;
  } else {
    throw new Error(
      `${source} is neither a JSON array nor a Scryfall list object with a data array.`,
    );
  }
}
