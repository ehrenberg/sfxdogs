<?php

declare(strict_types=1);

namespace App\Survey\Entity;

use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[ORM\Table(name: 'survey_answer')]
class SurveyAnswer
{
    public function __construct(
        #[ORM\Id]
        #[ORM\Column(length: 36)]
        private string $id,
        #[ORM\ManyToOne]
        #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
        private SurveyQuestion $question,
        #[ORM\Column]
        private int $optionIndex,
        #[ORM\Column]
        private \DateTimeImmutable $createdAt,
    ) {
    }
}
