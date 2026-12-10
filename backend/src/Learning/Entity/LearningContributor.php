<?php

declare(strict_types=1);

namespace App\Learning\Entity;

use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[ORM\Table(name: 'learning_contributor')]
class LearningContributor
{
    #[ORM\Column]
    private int $entries = 0;

    #[ORM\Column]
    private int $walks = 0;

    #[ORM\Column]
    private int $dogs = 0;

    #[ORM\Column(length: 40)]
    private string $appVersion = '';

    public function __construct(
        #[ORM\Id]
        #[ORM\Column(length: 64)]
        private string $contributor,
        #[ORM\Column]
        private \DateTimeImmutable $updatedAt
    ) {
    }

    public function update(int $entries, int $walks, int $dogs, string $appVersion, \DateTimeImmutable $now): void
    {
        $this->entries = $entries;
        $this->walks = $walks;
        $this->dogs = $dogs;
        $this->appVersion = $appVersion;
        $this->updatedAt = $now;
    }
}
