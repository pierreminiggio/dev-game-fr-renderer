// Minimal WAV reading and writing (16-bit PCM), enough for sound effects and for Piper's output.
export function encodeWav(samples, sampleRate) {
  const buffer = Buffer.alloc(44 + samples.length * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + samples.length * 2, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16); // fmt chunk size
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((v, i) => {
    const clipped = Math.max(-1, Math.min(1, v));
    buffer.writeInt16LE(Math.round(clipped < 0 ? clipped * 32768 : clipped * 32767), 44 + i * 2);
  });
  return buffer;
}

/** @returns {{sampleRate:number, channels:number, bitsPerSample:number, durationSeconds:number}} */
export function wavInfo(buffer) {
  if (buffer.length < 12 || buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error('Not a WAV file');
  }
  let format = null;
  let offset = 12;
  while (offset + 8 <= buffer.length) {
    const id = buffer.toString('ascii', offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    const body = offset + 8;
    if (id === 'fmt ') {
      format = { channels: buffer.readUInt16LE(body + 2), sampleRate: buffer.readUInt32LE(body + 4), bitsPerSample: buffer.readUInt16LE(body + 14) };
    } else if (id === 'data') {
      if (!format) throw new Error('WAV data before format');
      const bytes = Math.min(size, buffer.length - body); // streamed files may declare a size that is too large
      const durationSeconds = bytes / (format.sampleRate * format.channels * (format.bitsPerSample / 8));
      return { ...format, durationSeconds };
    }
    offset = body + size + (size % 2);
  }
  throw new Error('WAV has no data chunk');
}
