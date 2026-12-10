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
        #[ORM\Column(length: 120, options: ['default' => ''])]
        private string $label,
        #[ORM\Column]
        private \DateTimeImmutable $createdAt,
    ) {
    }

    public function id(): string
    {
        return $this->id;
    }

    public function isApproved(): bool
    {
        return $this->approved;
    }

    /**
     * @return array{kind: string, text: string}
     */
    public function suggestion(): array
    {
        return ['kind' => $this->kind, 'text' => $this->label];
    }

    public function setLabel(string $label): void
    {
        $this->label = $label;
    }

    public function setApproved(bool $approved): void
    {
        $this->approved = $approved;
    }

    /**
     * @return array{id: string, kind: string, text: string, label: string, devices: int, approved: bool, createdAt: string}
     */
    public function describe(int $devices): array
    {
        return [
            'id' => $this->id,
            'kind' => $this->kind,
            'text' => $this->text,
            'label' => $this->label,
            'devices' => $devices,
            'approved' => $this->approved,
            'createdAt' => $this->createdAt->format(\DATE_ATOM),
        ];
    }
}
