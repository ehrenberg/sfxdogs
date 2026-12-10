<?php

declare(strict_types=1);

namespace App\Account\Entity;

use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[ORM\Table(name: 'login_challenge')]
#[ORM\Index(name: 'login_challenge_email', columns: ['email', 'expires_at'])]
class LoginChallenge
{
    public const int MAX_ATTEMPTS = 5;

    #[ORM\Column(nullable: true)]
    private ?\DateTimeImmutable $usedAt = null;

    #[ORM\Column]
    private int $attempts = 0;

    public function __construct(
        #[ORM\Id]
        #[ORM\Column(length: 36)]
        private string $id,
        #[ORM\Column(length: 254)]
        private string $email,
        #[ORM\Column(length: 64)]
        private string $codeHash,
        #[ORM\Column(length: 64, unique: true)]
        private string $tokenHash,
        #[ORM\Column]
        private \DateTimeImmutable $expiresAt,
    ) {
    }

    public function id(): string
    {
        return $this->id;
    }

    public function email(): string
    {
        return $this->email;
    }

    public function isOpen(\DateTimeImmutable $now): bool
    {
        return !$this->usedAt instanceof \DateTimeImmutable && $this->expiresAt > $now && $this->attempts < self::MAX_ATTEMPTS;
    }

    public function matchesCode(string $codeHash): bool
    {
        ++$this->attempts;

        return hash_equals($this->codeHash, $codeHash);
    }

    public function use(\DateTimeImmutable $now): void
    {
        $this->usedAt = $now;
    }
}
