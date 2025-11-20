export function encodeMessage(message: string): Buffer {
    const messageBuffer = Buffer.from(message, 'utf-8');
    const lengthBuffer = Buffer.alloc(4);
    lengthBuffer.writeUInt32BE(messageBuffer.length, 0);
    return Buffer.concat([lengthBuffer, messageBuffer]);
}

export function decodeMessage(buffer: Buffer): string {
    const length = buffer.readUInt32BE(0);
    return buffer.slice(4, 4 + length).toString('utf-8');
}

export function createAcknowledgment(messageId: number): Buffer {
    const ackMessage = `ACK:${messageId}`;
    return encodeMessage(ackMessage);
}

export function createErrorResponse(errorCode: number, message: string): Buffer {
    const errorMessage = `ERROR:${errorCode}:${message}`;
    return encodeMessage(errorMessage);
}