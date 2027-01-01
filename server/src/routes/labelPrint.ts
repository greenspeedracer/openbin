import { Router } from 'express';
import { asyncHandler } from '../lib/asyncHandler.js';
import { config } from '../lib/config.js';
import { HttpError, NotFoundError, ValidationError } from '../lib/httpErrors.js';
import { authenticate } from '../middleware/auth.js';

const DATA_URL_PREFIX = 'data:image/png;base64,';

const router = Router();
router.use(authenticate);

router.post('/', asyncHandler(async (req, res) => {
  if (!config.labelPrintUrl) throw new NotFoundError('Label printing is not configured');
  const image: unknown = req.body?.image;
  if (typeof image !== 'string' || !image.startsWith(DATA_URL_PREFIX)) {
    throw new ValidationError('image must be a PNG data URL');
  }

  let status: number;
  let message: string;
  try {
    const response = await fetch(config.labelPrintUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'image/png' },
      body: new Uint8Array(Buffer.from(image.slice(DATA_URL_PREFIX.length), 'base64')),
      signal: AbortSignal.timeout(30000),
    });
    status = response.status;
    message = (await response.text()).trim();
  } catch {
    throw new HttpError(502, 'LABEL_PRINT_FAILED', 'Could not reach the print service');
  }
  if (status !== 200) throw new HttpError(502, 'LABEL_PRINT_FAILED', message);
  res.json({ message });
}));

export default router;
