<?php

declare(strict_types=1);

namespace App\Feedback\Entity;

use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[ORM\Table(name: 'feedback')]
#[ORM\Index(name: 'feedback_created', columns: ['created_at'])]
class Feedback
{
    public const array KINDS = ['idea', 'bug', 'praise'];

    public function __construct(
        #[ORM\Id]
        #[ORM\Column(length: 36)]
        private string $id,
        #[ORM\Column(length: 10)]
        private string $kind,
        #[ORM\Column(type: Types::TEXT)]
        private string $message,
        #[ORM\Column(length: 20)]
        private string $appVersion,
        #[ORM\Column(length: 254, nullable: true)]
        private ?string $contact,
        #[ORM\Column]
        private \DateTimeImmutable $createdAt,
    ) {
    }

    /**
     * @return array{id: string, kind: string, message: string, appVersion: string, contact: ?string, createdAt: string}
     */
    public function describe(): array
    {
        return [
            'id' => $this->id,
            'kind' => $this->kind,
            'message' => $this->message,
            'appVersion' => $this->appVersion,
            'contact' => $this->contact,
            'createdAt' => $this->createdAt->format(\DATE_ATOM),
        ];
    }
}
