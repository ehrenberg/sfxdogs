<?php

declare(strict_types=1);

namespace App\Account\Entity;

use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[ORM\Table(name: 'account')]
class Account
{
    #[ORM\Column(type: Types::TEXT, nullable: true)]
    private ?string $keyBundle = null;

    #[ORM\Column]
    private int $syncRev = 0;

    public function __construct(
        #[ORM\Id]
        #[ORM\Column(length: 36)]
        private string $id,
        #[ORM\Column(length: 254, unique: true)]
        private string $email,
        #[ORM\Column]
        private \DateTimeImmutable $createdAt,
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

    public function createdAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function keyBundle(): ?string
    {
        return $this->keyBundle;
    }

    public function storeKeyBundle(string $keyBundle): void
    {
        $this->keyBundle = $keyBundle;
    }

    public function syncRev(): int
    {
        return $this->syncRev;
    }

    public function nextSyncRev(): int
    {
        return ++$this->syncRev;
    }
}
