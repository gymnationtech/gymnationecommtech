import { Request, Response } from 'express';

export interface LiveSyncPayload {
  scope: 'store' | 'admin' | 'all';
  entity: string;
  method: string;
  ts: number;
}

export interface NewOrderEventPayload {
  orderId: string;
  orderNumber: string;
  customerName: string;
  totalPaise: number;
  paymentMethod: string;
  ts: number;
}

const sseClients = new Set<Response>();

export const registerSseClient = (req: Request, res: Response): void => {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, ts: Date.now() })}\n\n`);
  sseClients.add(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(heartbeat);
      sseClients.delete(res);
    }
  }, 25_000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
  });
};

export const broadcastLiveEvent = (payload: LiveSyncPayload): void => {
  if (sseClients.size === 0) return;
  const serialized = `event: sync\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(serialized);
    } catch {
      sseClients.delete(client);
    }
  }
};

export const broadcastNewOrderEvent = (payload: NewOrderEventPayload): void => {
  if (sseClients.size === 0) return;
  const serialized = `event: new-order\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(serialized);
    } catch {
      sseClients.delete(client);
    }
  }
};
