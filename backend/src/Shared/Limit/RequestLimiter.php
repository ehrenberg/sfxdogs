<?php

declare(strict_types=1);

namespace App\Shared\Limit;

use App\Shared\Problem\ProblemException;
use Psr\Clock\ClockInterface;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;

final readonly class RequestLimiter
{
    public function __construct(private ClockInterface $clock)
    {
    }

    public function consume(RateLimiterFactoryInterface $factory, string $key, string $detail): void
    {
        $limit = $factory->create(hash('sha256', $key))->consume();

        if ($limit->isAccepted()) {
            return;
        }

        $seconds = max(1, $limit->getRetryAfter()->getTimestamp() - $this->clock->now()->getTimestamp());

        throw new ProblemException(Response::HTTP_TOO_MANY_REQUESTS, $detail, null, ['Retry-After' => (string) $seconds]);
    }

    public function clientKey(Request $request): string
    {
        return 'client:' . ($request->getClientIp() ?? 'unbekannt');
    }
}
