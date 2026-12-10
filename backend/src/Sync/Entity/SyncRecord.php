<?php

declare(strict_types=1);

namespace App\Sync\Entity;

use App\Account\Entity\Account;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[ORM\Table(name: 'sync_record')]
#[ORM\Index(name: 'sync_record_rev', columns: ['account_id', 'rev'])]
class SyncRecord
{
    public function __construct(
        #[ORM\Id]
        #[ORM\ManyToOne]
        #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
        private Account $account,
        #[ORM\Id]
        #[ORM\Column(length: 40)]
        private string $tableName,
        #[ORM\Id]
        #[ORM\Column(length: 36)]
        private string $recordId,
        #[ORM\Column]
        private int $rev,
        #[ORM\Column(length: 24)]
        private string $updatedAt,
        #[ORM\Column(length: 36)]
        private string $deviceId,
        #[ORM\Column]
        private bool $deleted,
        #[ORM\Column(type: Types::TEXT, length: 16777215)]
        private string $payload,
    ) {
    }

    public function isOlderThan(string $updatedAt, string $deviceId): bool
    {
        return [$this->updatedAt, $this->deviceId] < [$updatedAt, $deviceId];
    }

    public function isSameVersion(string $updatedAt, string $deviceId): bool
    {
        return $this->updatedAt === $updatedAt && $this->deviceId === $deviceId;
    }

    public function replace(int $rev, string $updatedAt, string $deviceId, bool $deleted, string $payload): void
    {
        $this->rev = $rev;
        $this->updatedAt = $updatedAt;
        $this->deviceId = $deviceId;
        $this->deleted = $deleted;
        $this->payload = $payload;
    }

    public function rev(): int
    {
        return $this->rev;
    }

    /**
     * @return array{table: string, id: string, rev: int, updatedAt: string, deviceId: string, deleted: bool, payload: string}
     */
    public function describe(): array
    {
        return [
            'table' => $this->tableName,
            'id' => $this->recordId,
            'rev' => $this->rev,
            'updatedAt' => $this->updatedAt,
            'deviceId' => $this->deviceId,
            'deleted' => $this->deleted,
            'payload' => $this->payload,
        ];
    }
}
