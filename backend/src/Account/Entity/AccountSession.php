<?php

declare(strict_types=1);

namespace App\Account\Entity;

use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[ORM\Table(name: 'account_session')]
class AccountSession
{
    public function __construct(
        #[ORM\Id]
        #[ORM\Column(length: 36)]
        private string $id,
        #[ORM\ManyToOne]
        #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
        private Account $account,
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

    public function account(): Account
    {
        return $this->account;
    }

    public function isValid(\DateTimeImmutable $now): bool
    {
        return $this->expiresAt > $now;
    }
}
