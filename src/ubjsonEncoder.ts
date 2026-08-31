/**
 * UBJSON encoder/decoder for controller metadata
 * 
 * Uses simple, standard UBJSON format that is widely compatible:
 *   { U<len><key> S U<len><val> ... }
 * 
 * Where:
 *   0x7b/0x7d = object delimiters
 *   0x53 = S marker (string)
 *   0x55 = U marker (uint8 length follows)
 *   <1-byte-len> = string length in bytes
 */

import { UbjsonDecoder } from '@jsonjoy.com/json-pack/lib/ubjson';

/**
 * Encodes object to standard UBJSON format
 * @param obj Object to encode (all values should be strings; non-strings converted to strings)
 * @returns Encoded UBJSON bytes
 */
export function encodeControllerMetadata(obj: Record<string, any>): Uint8Array {
  const buf: number[] = [];
  
  // Start object
  buf.push(0x7b); // {
  
  // Sort keys for deterministic output
  const keys = Object.keys(obj).sort();
  
  for (const key of keys) {
    const value = String(obj[key]); // Coerce to string
    
    // Encode key
    const keyBytes = new TextEncoder().encode(key);
    if (keyBytes.length > 255) {
      throw new Error(`UBJSON key too long: "${key}" (${keyBytes.length} bytes, max 255)`);
    }
    buf.push(0x55); // U marker (uint8 length)
    buf.push(keyBytes.length);
    buf.push(...keyBytes);
    
    // Encode value
    const valBytes = new TextEncoder().encode(value);
    if (valBytes.length > 255) {
      throw new Error(`UBJSON value too long for key "${key}": "${value}" (${valBytes.length} bytes, max 255)`);
    }
    buf.push(0x53); // S marker
    buf.push(0x55); // U marker (uint8 length)
    buf.push(valBytes.length);
    buf.push(...valBytes);
  }
  
  // End object
  buf.push(0x7d); // }
  
  return new Uint8Array(buf);
}

/**
 * Decodes UBJSON bytes to controller metadata object
 * Uses jsonjoy's maintained UbjsonDecoder for robust, standards-compliant decoding
 * @param data UBJSON encoded bytes
 * @returns Decoded object
 */
export function decodeControllerMetadata(data: Uint8Array): Record<string, string> {
  const decoder = new UbjsonDecoder();
  const result = decoder.decode(data);
  // UbjsonDecoder returns undefined (rather than throwing) for empty/blank input.
  if (result === null || typeof result !== 'object') {
    throw new Error(`decodeControllerMetadata: decoder returned ${JSON.stringify(result)} for ${data.length}-byte input`);
  }
  return result as Record<string, string>;
}

export function controllerMetadataEqual(
  left: Record<string, unknown> | null | undefined,
  right: Record<string, unknown> | null | undefined,
): boolean {
  if (left === right) return true;
  if (left == null || right == null) return false;

  const leftKeys = Object.keys(left).sort();
  const rightKeys = Object.keys(right).sort();
  return leftKeys.length === rightKeys.length
    && leftKeys.every((key, index) => key === rightKeys[index] && left[key] === right[key]);
}
