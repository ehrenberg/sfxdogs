<?php

declare(strict_types=1);

namespace App\Survey\Entity;

use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[ORM\Table(name: 'survey_question')]
class SurveyQuestion
{
    #[ORM\Column]
    private bool $active = false;

    /**
     * @param list<string> $options
     */
    public function __construct(
        #[ORM\Id]
        #[ORM\Column(length: 36)]
        private string $id,
        #[ORM\Column(length: 200)]
        private string $text,
        #[ORM\Column]
        private array $options,
        #[ORM\Column]
        private \DateTimeImmutable $createdAt,
    ) {
    }

    public function id(): string
    {
        return $this->id;
    }

    public function isActive(): bool
    {
        return $this->active;
    }

    public function setActive(bool $active): void
    {
        $this->active = $active;
    }

    public function hasOption(int $index): bool
    {
        return \array_key_exists($index, $this->options);
    }

    /**
     * @return array{id: string, text: string, options: list<string>}
     */
    public function describe(): array
    {
        return ['id' => $this->id, 'text' => $this->text, 'options' => $this->options];
    }

    /**
     * @param array<int, int> $counts
     *
     * @return array{id: string, text: string, options: list<string>, active: bool, createdAt: string, counts: list<int>}
     */
    public function describeWithCounts(array $counts): array
    {
        return [
            ...$this->describe(),
            'active' => $this->active,
            'createdAt' => $this->createdAt->format(\DATE_ATOM),
            'counts' => array_map(static fn (int $index): int => $counts[$index] ?? 0, array_keys($this->options)),
        ];
    }
}
