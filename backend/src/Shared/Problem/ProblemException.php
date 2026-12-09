<?php

declare(strict_types=1);

namespace App\Shared\Problem;

use Symfony\Component\HttpKernel\Exception\HttpException;

final class ProblemException extends HttpException
{
    /**
     * @param array<string, string> $headers
     */
    public function __construct(int $statusCode, string $detail, ?\Throwable $previous = null, array $headers = [])
    {
        parent::__construct($statusCode, $detail, $previous, $headers);
    }

    public function detail(): string
    {
        return $this->getMessage();
    }
}
