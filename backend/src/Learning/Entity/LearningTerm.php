<?php

declare(strict_types=1);

namespace App\Learning\Entity;

use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[ORM\Table(name: 'learning_term')]
#[ORM\UniqueConstraint(name: 'learning_term_unique', columns: ['kind', 'text'])]
class LearningTerm
{
    #[ORM\Column]
    private bool $approved = false;

    public function __construct(
        #[ORM\Id]
        #[ORM\Column(length: 36)]
        private string $id,
        #[ORM\Column(length: 10)]
        private string $kind,
        #[ORM\Column(length: 120)]
        private string $text,
        #[ORM\Column]
        private \DateTimeImmutable $createdAt,
    ) {
    }

    public function id(): string
    {
        return $this->id;
    }

    public function setApproved(bool $approved): void
    {
        $this->approved = $approved;
    }

    /**
     * @return array{id: string, kind: string, text: string, devices: int, approved: bool, createdAt: string}
     */
    public function describe(int $devices): array
    {
        return [
            'id' => $this->id,
            'kind' => $this->kind,
            'text' => $this->text,
            'devices' => $devices,
            'approved' => $this->approved,
            'createdAt' => $this->createdAt->format(\DATE_ATOM),
        ];
    }
}
