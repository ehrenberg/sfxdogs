<?php

declare(strict_types=1);

namespace App\Learning\Entity;

use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[ORM\Table(name: 'learning_sighting')]
#[ORM\UniqueConstraint(name: 'learning_sighting_unique', columns: ['term_id', 'contributor'])]
#[ORM\Index(name: 'learning_sighting_contributor', columns: ['contributor'])]
class LearningSighting
{
    public function __construct(
        #[ORM\Id]
        #[ORM\Column(length: 36)]
        private string $id,
        #[ORM\ManyToOne]
        #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
        private LearningTerm $term,
        #[ORM\Column(length: 64)]
        private string $contributor,
        #[ORM\Column]
        private \DateTimeImmutable $seenAt,
    ) {
    }
}
