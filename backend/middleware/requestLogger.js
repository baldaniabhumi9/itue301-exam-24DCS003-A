export function requestLogger(req, res, next) {
  const startedAt = process.hrtime.bigint();

  res.on('finish', () => {
    const responseTimeMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    const path = req.originalUrl.split('?')[0];
    console.log(`[${req.method}] [${path}] [${res.statusCode}] [${responseTimeMs.toFixed(2)} ms]`);
  });

  next();
}
