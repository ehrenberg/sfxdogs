<?php

declare(strict_types=1);

namespace App\Account;

use Symfony\Component\DependencyInjection\Attribute\Autowire;

final readonly class LoginSecrets
{
    private const int CODE_DIGITS = 6;
    private const int TOKEN_BYTES = 32;

    public function __construct(
        #[Autowire(env: 'APP_SECRET')]
        private string $secret,
    ) {
    }

    public function newCode(): string
    {
        return str_pad((string) random_int(0, 10 ** self::CODE_DIGITS - 1), self::CODE_DIGITS, '0', \STR_PAD_LEFT);
    }

    public function newToken(): string
    {
        return bin2hex(random_bytes(self::TOKEN_BYTES));
    }

    public function hashCode(string $challengeId, string $code): string
    {
        return hash_hmac('sha256', $challengeId . ':' . $code, $this->secret);
    }

    public function hashToken(string $token): string
    {
        return hash('sha256', $token);
    }
}
