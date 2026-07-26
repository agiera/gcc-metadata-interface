import { describe, expect, it } from 'vitest';
import { decode as decodeLegacyUbjson } from '@shelacek/ubjson';
import {
  controllerMetadataEqual,
  decodeControllerMetadata,
  encodeControllerMetadata,
} from './ubjsonEncoder';

const controllerMetadata = {
  nametag: 'HC',
  name: 'Player',
  slippi: 'HC#001',
  smashgg: 'user-123',
  parrygg: 'parry-456',
  firmware: '1.2.3',
};

describe('controller metadata UBJSON', () => {
  it('round trips metadata through the custom encoder and jsonjoy decoder', () => {
    const encoded = encodeControllerMetadata(controllerMetadata);

    expect(decodeControllerMetadata(encoded)).toEqual(controllerMetadata);
  });

  it('is compatible with the legacy @shelacek/ubjson decoder', () => {
    const encoded = encodeControllerMetadata(controllerMetadata);
    const buffer = encoded.buffer.slice(
      encoded.byteOffset,
      encoded.byteOffset + encoded.byteLength,
    ) as ArrayBuffer;

    expect(decodeLegacyUbjson(buffer)).toEqual(controllerMetadata);
  });

  it('uses unsigned byte lengths and implicit string keys', () => {
    const encoded = encodeControllerMetadata({ nametag: 'HC' });

    expect(Array.from(encoded)).toEqual([
      0x7b,
      0x55, 0x07, 0x6e, 0x61, 0x6d, 0x65, 0x74, 0x61, 0x67,
      0x53, 0x55, 0x02, 0x48, 0x43,
      0x7d,
    ]);
  });
});

describe('controller metadata comparison', () => {
  it('ignores object key insertion order', () => {
    const reordered = Object.fromEntries(Object.entries(controllerMetadata).reverse());

    expect(controllerMetadataEqual(controllerMetadata, reordered)).toBe(true);
  });

  it('detects missing, extra, and changed fields', () => {
    expect(controllerMetadataEqual(controllerMetadata, { ...controllerMetadata, name: 'Changed' })).toBe(false);
    expect(controllerMetadataEqual(controllerMetadata, { ...controllerMetadata, extra: 'value' })).toBe(false);

    const { firmware: _firmware, ...missingFirmware } = controllerMetadata;
    expect(controllerMetadataEqual(controllerMetadata, missingFirmware)).toBe(false);
  });
});