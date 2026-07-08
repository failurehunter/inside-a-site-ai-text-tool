export class RateLimitError extends Error {
  constructor(
    public providerName: string,
    public retryAfter: number = 30,
  ) {
    super(`Rate limited by ${providerName}`);
    this.name = 'RateLimitError';
  }
}
